import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import {
  auth,
  db,
  generateSafeId,
  handleFirestoreError,
  isMainAdminEmail,
  OperationType,
} from './firebase';
import { adminFirestoreRequest, listAdminCollection } from './adminApi';
import type {
  AbaProgram,
  AbaSession,
  Anamnesis,
  Appointment,
  AuditLog,
  Evaluation,
  Evolution,
  FinancialEntry,
  FoodKey,
  Intervention,
  LibraryItem,
  MissionLog,
  Patient,
  PetFeedLog,
  PetSpecies,
  SaluvePet,
  SaluvePetWorldPayload,
  Screening,
  OwnershipMetadata,
  UserProfile,
} from '../types/saluve';

function isMainAdmin(): boolean {
  return isMainAdminEmail(auth.currentUser?.email);
}

async function linkedOwnership(ownerUid: string, patientId: string): Promise<OwnershipMetadata & { ownerId: string }> {
  const patient = await getDoc(doc(db, 'patients', patientId));
  if (!patient.exists()) throw new Error('O paciente vinculado não existe ou não está acessível.');
  const record = patient.data();
  return {
    ownerId: record.ownerId,
    createdBy: ownerUid,
    assignedProfessionalIds: Array.isArray(record.assignedProfessionalIds)
      ? record.assignedProfessionalIds
      : [],
    ...(typeof record.clinicId === 'string' ? { clinicId: record.clinicId } : {}),
    ...(typeof record.institutionId === 'string' ? { institutionId: record.institutionId } : {}),
  };
}

function scopeQuery(colName: string, ownerUid: string, maxRows = 200) {
  const colRef = collection(db, colName);
  return query(colRef, where('ownerId', '==', ownerUid), limit(maxRows));
}

export async function listScopedCollection<T>(
  colName: string,
  ownerUid: string,
  isAdmin: boolean,
  maxRows = 200,
  accessiblePatientIds: string[] = []
): Promise<(T & { id: string })[]> {
  try {
    if (isAdmin) return (await listAdminCollection<T>(colName)).slice(0, maxRows);
    const colRef = collection(db, colName);
    const queries = [getDocs(scopeQuery(colName, ownerUid, maxRows))];
    if (colName === 'patients') {
      queries.push(getDocs(query(
        colRef,
        where('assignedProfessionalIds', 'array-contains', ownerUid),
        limit(maxRows)
      )));
    } else {
      for (let index = 0; index < accessiblePatientIds.length; index += 30) {
        const ids = accessiblePatientIds.slice(index, index + 30);
        if (ids.length) {
          queries.push(getDocs(query(colRef, where('patientId', 'in', ids), limit(maxRows))));
        }
      }
    }
    const snapshots = await Promise.all(queries);
    const documents = new Map<string, T & { id: string }>();
    for (const snapshot of snapshots) {
      for (const item of snapshot.docs) {
        documents.set(item.id, { id: item.id, ...(item.data() as T) });
      }
    }
    return [...documents.values()].slice(0, maxRows);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, colName);
  }
}

export async function logAdminAction(
  actor: { uid: string; email: string },
  action: string,
  targetType: string,
  targetId: string,
  details = ''
) {
  if (isMainAdmin()) {
    await adminFirestoreRequest({
      operation: 'audit',
      collection: 'audit_logs',
      data: { action, targetType, targetId, details },
      patientId: targetType === 'patients' && targetId !== 'global_portfolio' ? targetId : undefined,
      reason: details || action,
    });
    return;
  }
  const id = generateSafeId('audit');
  try {
    await setDoc(doc(db, 'audit_logs', id), {
      actorUid: actor.uid,
      actorEmail: actor.email.toLowerCase(),
      action: action.slice(0, 80),
      targetType: targetType.slice(0, 60),
      targetId: targetId.slice(0, 128),
      details: details.slice(0, 500),
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    console.warn('Audit log write skipped:', err);
  }
}

export async function listAllUsers(): Promise<UserProfile[]> {
  try {
    if (isMainAdmin()) return listAdminCollection<UserProfile>('users');
    const snap = await getDocs(query(collection(db, 'users'), limit(200)));
    return snap.docs.map((d) => d.data() as UserProfile);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'users');
  }
}

export async function listAuditLogs(): Promise<AuditLog[]> {
  try {
    if (isMainAdmin()) {
      const logs = await listAdminCollection<Omit<AuditLog, 'id'>>('audit_logs');
      return logs.sort((a, b) => (b.createdAt?.toMillis() || 0) - (a.createdAt?.toMillis() || 0));
    }
    const snap = await getDocs(query(collection(db, 'audit_logs'), limit(150)));
    return snap.docs
      .map((d) => ({ id: d.id, ...(d.data() as Omit<AuditLog, 'id'>) }))
      .sort((a, b) => (b.createdAt?.toMillis() || 0) - (a.createdAt?.toMillis() || 0));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'audit_logs');
  }
}

export async function updateUserApprovalStatus(
  targetUid: string,
  status: UserProfile['status'],
  actor: { uid: string; email: string },
  notes = ''
) {
  if (isMainAdmin()) {
    await adminFirestoreRequest({
      operation: 'update',
      collection: 'users',
      id: targetUid,
      data: {
        status,
        ...(status === 'approved' ? { approvedAt: new Date().toISOString() } : {}),
        notes: notes.slice(0, 500),
        updatedAt: new Date().toISOString(),
      },
      reason: notes || `Alteração de status para ${status}`,
    });
    return;
  }
  try {
    await updateDoc(doc(db, 'users', targetUid), {
      status,
      ...(status === 'approved' ? { approvedAt: serverTimestamp() } : {}),
      notes: notes.slice(0, 500),
      updatedAt: serverTimestamp(),
    });
    await logAdminAction(
      actor,
      `STATUS_${status.toUpperCase()}`,
      'users',
      targetUid,
      notes || `Status atualizado para ${status}`
    );
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `users/${targetUid}`);
  }
}

export async function savePatient(
  ownerUid: string,
  data: Omit<Patient, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>,
  existingId?: string
): Promise<string> {
  const id = existingId || generateSafeId('pat');
  const payload = {
    ...(data.clinicId ? { clinicId: data.clinicId } : {}),
    ...(data.institutionId ? { institutionId: data.institutionId } : {}),
    name: data.name.trim().slice(0, 140),
    birthDate: data.birthDate.trim().slice(0, 20),
    guardianName: (data.guardianName || '').trim().slice(0, 140),
    guardianPhone: (data.guardianPhone || '').trim().slice(0, 40),
    guardianEmail: (data.guardianEmail || '').trim().slice(0, 160),
    secondaryContact: (data.secondaryContact || '').trim().slice(0, 180),
    address: (data.address || '').trim().slice(0, 240),
    school: (data.school || '').trim().slice(0, 140),
    schoolStage: (data.schoolStage || '').trim().slice(0, 80),
    teacherName: (data.teacherName || '').trim().slice(0, 120),
    shift: (data.shift || '').trim().slice(0, 40),
    medicalTeam: (data.medicalTeam || '').trim().slice(0, 240),
    allergiesCare: (data.allergiesCare || '').trim().slice(0, 400),
    status: data.status,
      createdBy: data.createdBy || ownerUid,
      convertedAt: data.convertedAt || '',
    notes: (data.notes || '').trim().slice(0, 2000),
  };
  try {
    if (isMainAdmin()) {
      await adminFirestoreRequest({
        operation: existingId ? 'update' : 'create',
        collection: 'patients',
        id,
        patientId: id,
        data: { ...payload, patientId: id, updatedAt: new Date().toISOString() },
        reason: existingId ? 'Atualização do cadastro do paciente' : 'Criação de cadastro de paciente',
      });
      return id;
    }
    if (existingId) {
      await updateDoc(doc(db, 'patients', id), { ...payload, updatedAt: serverTimestamp() });
    } else {
      await setDoc(doc(db, 'patients', id), {
        ownerId: ownerUid,
        patientId: id,
        ...payload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    return id;
  } catch (err) {
    handleFirestoreError(err, existingId ? OperationType.UPDATE : OperationType.CREATE, `patients/${id}`);
  }
}

export async function deleteRecord(colName: string, id: string) {
  if (isMainAdmin()) {
    await adminFirestoreRequest({
      operation: 'delete',
      collection: colName,
      id,
      reason: `Remoção administrativa do registro ${colName}/${id}`,
    });
    return;
  }
  try {
    await deleteDoc(doc(db, colName, id));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `${colName}/${id}`);
  }
}

export async function saveAnamnesis(
  ownerUid: string,
  data: Omit<Anamnesis, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>,
  existingId?: string
): Promise<string> {
  const id = existingId || generateSafeId('anam');
  const fields = {
    status: data.status,
    currentStage: Math.min(Math.max(Number(data.currentStage) || 1, 1), 16),
    completedStagesCount: Math.min(Math.max(Number(data.completedStagesCount) || 0, 0), 16),
    stages: data.stages,
    informantType: (data.informantType || '').slice(0, 80),
    summary: (data.summary || '').slice(0, 4000),
  };
  try {
    if (isMainAdmin()) {
      await adminFirestoreRequest({
        operation: existingId ? 'update' : 'create',
        collection: 'anamneses',
        id,
        patientId: data.patientId,
        data: {
          ...(existingId ? {} : { ownerId: ownerUid, patientId: data.patientId, version: data.version || 'structured-v2', createdAt: new Date().toISOString() }),
          ...fields,
          updatedAt: new Date().toISOString(),
        },
        reason: 'Atualização administrativa de anamnese',
      });
      return id;
    }
    if (existingId) {
      await updateDoc(doc(db, 'anamneses', id), { ...fields, updatedAt: serverTimestamp() });
    } else {
      await setDoc(doc(db, 'anamneses', id), {
        ...await linkedOwnership(ownerUid, data.patientId),
        patientId: data.patientId,
        version: data.version || 'structured-v2',
        ...fields,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    return id;
  } catch (err) {
    handleFirestoreError(err, existingId ? OperationType.UPDATE : OperationType.CREATE, `anamneses/${id}`);
  }
}

export async function saveEvaluation(
  ownerUid: string,
  data: Omit<Evaluation, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>,
  existingId?: string
): Promise<string> {
  const id = existingId || generateSafeId('eval');
  const fields = {
    title: data.title.trim().slice(0, 160),
    area: data.area.trim().slice(0, 100),
    instrument: (data.instrument || '').trim().slice(0, 160),
    performanceLevel: (data.performanceLevel || '').trim().slice(0, 80),
    hypotheses: (data.hypotheses || '').trim().slice(0, 2000),
    status: data.status,
    date: data.date.slice(0, 20),
    summary: (data.summary || '').slice(0, 3000),
    observations: (data.observations || '').slice(0, 3000),
  };
  try {
    if (isMainAdmin()) {
      await adminFirestoreRequest({
        operation: existingId ? 'update' : 'create',
        collection: 'evaluations',
        id,
        patientId: data.patientId,
        data: {
          ...(existingId ? {} : { ownerId: ownerUid, patientId: data.patientId, createdAt: new Date().toISOString() }),
          ...fields,
          updatedAt: new Date().toISOString(),
        },
        reason: 'Atualização administrativa de avaliação clínica',
      });
      return id;
    }
    if (existingId) {
      await updateDoc(doc(db, 'evaluations', id), { ...fields, updatedAt: serverTimestamp() });
    } else {
      await setDoc(doc(db, 'evaluations', id), {
        ...await linkedOwnership(ownerUid, data.patientId),
        patientId: data.patientId,
        ...fields,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    return id;
  } catch (err) {
    handleFirestoreError(err, existingId ? OperationType.UPDATE : OperationType.CREATE, `evaluations/${id}`);
  }
}

export async function saveIntervention(
  ownerUid: string,
  data: Omit<Intervention, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>,
  existingId?: string
): Promise<string> {
  const id = existingId || generateSafeId('int');
  const fields = {
    title: data.title.trim().slice(0, 160),
    domain: data.domain.trim().slice(0, 100),
    objective: data.objective.trim().slice(0, 2000),
    strategies: (data.strategies || '').trim().slice(0, 2000),
    targetDate: (data.targetDate || '').trim().slice(0, 20),
    weeklyFrequency: (data.weeklyFrequency || '').trim().slice(0, 60),
    reviewCriteria: (data.reviewCriteria || '').trim().slice(0, 400),
    progress: Math.min(Math.max(Number(data.progress) || 0, 0), 100),
    status: data.status,
    linkedMissionIds: (data.linkedMissionIds || []).slice(0, 20),
  };
  try {
    if (isMainAdmin()) {
      await adminFirestoreRequest({
        operation: existingId ? 'update' : 'create',
        collection: 'interventions',
        id,
        patientId: data.patientId,
        data: {
          ...(existingId ? {} : { ownerId: ownerUid, patientId: data.patientId, createdAt: new Date().toISOString() }),
          ...fields,
          updatedAt: new Date().toISOString(),
        },
        reason: 'Atualização administrativa de intervenção',
      });
      return id;
    }
    if (existingId) {
      await updateDoc(doc(db, 'interventions', id), { ...fields, updatedAt: serverTimestamp() });
    } else {
      await setDoc(doc(db, 'interventions', id), {
        ...await linkedOwnership(ownerUid, data.patientId),
        patientId: data.patientId,
        ...fields,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    return id;
  } catch (err) {
    handleFirestoreError(err, existingId ? OperationType.UPDATE : OperationType.CREATE, `interventions/${id}`);
  }
}

export async function saveAbaProgram(
  ownerUid: string,
  data: Omit<AbaProgram, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>,
  existingId?: string
): Promise<string> {
  const id = existingId || generateSafeId('aba');
  const trialsCount = Math.max(0, Math.round(Number(data.trialsCount) || 0));
  const independentCount = Math.min(trialsCount, Math.max(0, Math.round(Number(data.independentCount) || 0)));
  const fields = {
    programName: data.programName.trim().slice(0, 160),
    domain: data.domain.trim().slice(0, 100),
    targetBehavior: (data.targetBehavior || '').slice(0, 1500),
    promptLevel: data.promptLevel.slice(0, 60),
    criterionPercent: Math.min(100, Math.max(0, Number(data.criterionPercent) || 80)),
    trialsCount,
    independentCount,
    status: data.status,
    notes: (data.notes || '').slice(0, 2000),
  };
  try {
    if (isMainAdmin()) {
      await adminFirestoreRequest({
        operation: existingId ? 'update' : 'create',
        collection: 'aba_programs',
        id,
        patientId: data.patientId,
        data: {
          ...(existingId ? {} : { ownerId: ownerUid, patientId: data.patientId, createdAt: new Date().toISOString() }),
          ...fields,
          updatedAt: new Date().toISOString(),
        },
        reason: 'Atualização administrativa de programa ABA',
      });
      return id;
    }
    if (existingId) {
      await updateDoc(doc(db, 'aba_programs', id), { ...fields, updatedAt: serverTimestamp() });
    } else {
      await setDoc(doc(db, 'aba_programs', id), {
        ...await linkedOwnership(ownerUid, data.patientId),
        patientId: data.patientId,
        ...fields,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    return id;
  } catch (err) {
    handleFirestoreError(err, existingId ? OperationType.UPDATE : OperationType.CREATE, `aba_programs/${id}`);
  }
}

export async function saveAbaSession(
  ownerUid: string,
  program: AbaProgram,
  session: Omit<AbaSession, 'id' | 'ownerId' | 'patientId' | 'programId' | 'programName' | 'createdAt'>
): Promise<string> {
  const id = generateSafeId('abas');
  const independentCount = Math.max(0, Math.round(Number(session.independentCount) || 0));
  const promptedCount = Math.max(0, Math.round(Number(session.promptedCount) || 0));
  const errorCount = Math.max(0, Math.round(Number(session.errorCount) || 0));
  const noResponseCount = Math.max(0, Math.round(Number(session.noResponseCount) || 0));
  const trialsTotal = Math.max(
    independentCount + promptedCount + errorCount + noResponseCount,
    Math.round(Number(session.trialsTotal) || 0)
  );
  try {
    if (isMainAdmin()) {
      await adminFirestoreRequest({
        operation: 'create',
        collection: 'aba_sessions',
        id,
        patientId: program.patientId,
        data: {
          ownerId: ownerUid,
          patientId: program.patientId,
          programId: program.id,
          programName: program.programName,
          ...session,
          trialsTotal,
          independentCount,
          promptedCount,
          errorCount,
          noResponseCount,
          createdAt: new Date().toISOString(),
        },
        reason: 'Criação administrativa de sessão ABA',
      });
      const newTrials = program.trialsCount + trialsTotal;
      const newIndep = program.independentCount + independentCount;
      const pct = newTrials > 0 ? Math.round((newIndep / newTrials) * 100) : 0;
      await adminFirestoreRequest({
        operation: 'update',
        collection: 'aba_programs',
        id: program.id,
        patientId: program.patientId,
        data: {
          trialsCount: newTrials,
          independentCount: newIndep,
          promptLevel: session.dominantPromptLevel.slice(0, 60),
          status: newTrials >= 10 && pct >= program.criterionPercent ? 'mastered' : program.status,
          updatedAt: new Date().toISOString(),
        },
        reason: 'Atualização administrativa do programa ABA',
      });
      return id;
    }
    await setDoc(doc(db, 'aba_sessions', id), {
      ...await linkedOwnership(ownerUid, program.patientId),
      patientId: program.patientId,
      programId: program.id,
      programName: program.programName.slice(0, 160),
      date: session.date.slice(0, 20),
      durationSec: Math.min(28800, Math.max(0, Math.round(Number(session.durationSec) || 0))),
      frequencyCount: Math.min(10000, Math.max(0, Math.round(Number(session.frequencyCount) || 0))),
      trialsTotal,
      independentCount,
      promptedCount,
      errorCount,
      noResponseCount,
      dominantPromptLevel: session.dominantPromptLevel.slice(0, 60),
      abcAntecedent: (session.abcAntecedent || '').slice(0, 400),
      abcBehavior: (session.abcBehavior || '').slice(0, 400),
      abcConsequence: (session.abcConsequence || '').slice(0, 400),
      notes: (session.notes || '').slice(0, 1500),
      createdAt: serverTimestamp(),
    });

    const newTrials = program.trialsCount + trialsTotal;
    const newIndep = program.independentCount + independentCount;
    const pct = newTrials > 0 ? Math.round((newIndep / newTrials) * 100) : 0;
    await updateDoc(doc(db, 'aba_programs', program.id), {
      trialsCount: newTrials,
      independentCount: newIndep,
      promptLevel: session.dominantPromptLevel.slice(0, 60),
      status: newTrials >= 10 && pct >= program.criterionPercent ? 'mastered' : program.status,
      updatedAt: serverTimestamp(),
    });

    return id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `aba_sessions/${id}`);
  }
}

export async function createOrUpdatePet(
  ownerUid: string,
  patientId: string,
  species: PetSpecies,
  name: string,
  accessory = 'none',
  decoration = 'meadow'
): Promise<void> {
  const ref = doc(db, 'pets', patientId);
  const cleanAccessory = accessory.split('|m:')[0].trim().slice(0, 40) || 'none';
  try {
    if (isMainAdmin()) {
      await adminFirestoreRequest({
        operation: 'create',
        collection: 'pets',
        id: patientId,
        patientId,
        reason: 'Criação administrativa do perfil Saluve Play do paciente',
        data: {
          ownerId: ownerUid,
          patientId,
          name: name.trim().slice(0, 60) || 'Amigo Saluve',
          species,
          accessory: cleanAccessory,
          decoration: decoration.trim().slice(0, 40) || 'meadow',
          stage: 1,
          xp: 0,
          feedsCount: 0,
          missionsCompleted: 0,
          inventory: { apple: 1, banana: 1, strawberry: 0, carrot: 0, melon: 0, seed: 1 },
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        },
      });
      return;
    }
    await setDoc(ref, {
      ...await linkedOwnership(ownerUid, patientId),
      patientId,
      name: name.trim().slice(0, 60) || 'Amigo Saluve',
      species,
      accessory: cleanAccessory,
      decoration: decoration.trim().slice(0, 40) || 'meadow',
      stage: 1,
      xp: 0,
      feedsCount: 0,
      missionsCompleted: 0,
      inventory: {
        apple: 1,
        banana: 1,
        strawberry: 0,
        carrot: 0,
        melon: 0,
        seed: 1,
      },
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `pets/${patientId}`);
  }
}

export async function updatePetState(
  patientId: string,
  updates: Partial<Pick<SaluvePet, 'name' | 'species' | 'accessory' | 'decoration' | 'stage' | 'xp' | 'feedsCount' | 'missionsCompleted' | 'inventory' | 'careStats'>>
): Promise<void> {
  const sanitized: Record<string, unknown> = {};
  if (typeof updates.name === 'string') {
    sanitized.name = updates.name.trim().slice(0, 60) || 'Amigo Saluve';
  }
  if (typeof updates.species === 'string') {
    const validSpecies = new Set(['fox', 'turtle', 'bird', 'capybara', 'hedgehog', 'rabbit']);
    const rawSp = String(updates.species);
    sanitized.species = rawSp === 'bunny' ? 'rabbit' : validSpecies.has(rawSp) ? rawSp : 'fox';
  }
  if (typeof updates.accessory === 'string') {
    sanitized.accessory = updates.accessory.split('|m:')[0].trim().slice(0, 40) || 'none';
  }
  if (typeof updates.decoration === 'string') {
    sanitized.decoration = updates.decoration.trim().slice(0, 40) || 'meadow';
  }
  if (typeof updates.stage === 'number' && Number.isFinite(updates.stage)) {
    sanitized.stage = Math.max(1, Math.min(5, Math.round(updates.stage)));
  }
  if (typeof updates.xp === 'number' && Number.isFinite(updates.xp)) {
    sanitized.xp = Math.max(0, Math.min(1000000, Math.round(updates.xp)));
  }
  if (typeof updates.feedsCount === 'number' && Number.isFinite(updates.feedsCount)) {
    sanitized.feedsCount = Math.max(0, Math.min(100000, Math.round(updates.feedsCount)));
  }
  if (typeof updates.missionsCompleted === 'number' && Number.isFinite(updates.missionsCompleted)) {
    sanitized.missionsCompleted = Math.max(0, Math.min(100000, Math.round(updates.missionsCompleted)));
  }
  if (updates.inventory !== undefined) {
    sanitized.inventory = sanitizeInventoryMap(updates.inventory);
  }
  if (updates.careStats && typeof updates.careStats === 'object') {
    const cs = updates.careStats;
    const clamp100 = (n: unknown) => {
      const v = Number(n);
      return Number.isFinite(v) ? Math.max(0, Math.min(100, Math.round(v))) : 75;
    };
    sanitized.careStats = {
      feeding: clamp100(cs.feeding),
      hygiene: clamp100(cs.hygiene),
      rest: clamp100(cs.rest),
      fun: clamp100(cs.fun),
    };
  }
  try {
    if (isMainAdmin()) {
      await adminFirestoreRequest({
        operation: 'update',
        collection: 'pets',
        id: patientId,
        patientId,
        data: { ...sanitized, updatedAt: new Date().toISOString() },
        reason: 'Atualização administrativa do perfil Saluve Play do paciente',
      });
      return;
    }
    await updateDoc(doc(db, 'pets', patientId), { ...sanitized, updatedAt: serverTimestamp() });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `pets/${patientId}`);
  }
}

export const ALLOWED_PET_UPDATE_KEYS = [
  'name',
  'species',
  'accessory',
  'decoration',
  'stage',
  'xp',
  'feedsCount',
  'missionsCompleted',
  'inventory',
  'careStats',
  'worldVersion',
  'needs',
  'mood',
  'currentRoom',
  'coins',
  'xpBonus',
  'poopPresent',
  'poopSpot',
  'condition',
  'conditionRecovery',
  'lightOn',
  'pillowPlaced',
  'blanketOn',
  'isSleeping',
  'soapCoverage',
  'rinseCoverage',
  'outfit',
  'roomTheme',
  'discoveredForest',
  'voiceReplyEnabled',
  'soundVolume',
  'soundMuted',
  'reducedMotion',
  'ownedShopIds',
  'unlockedAchievements',
  'coinLedger',
  'careCount',
  'bathCount',
  'feedCount',
  'playCount',
  'shopPurchases',
  'minigameStats',
  'adaptiveDifficulty',
  'therapistSettings',
  'shortHistory',
  'minigameProgress',
  'lastTickAt',
  'lastInteractionAt',
  'lastMealAt',
  'mealsSinceToilet',
] as const;

const ALLOWED_PET_UPDATE_KEY_SET = new Set<string>(ALLOWED_PET_UPDATE_KEYS);
const REQUIRED_PET_DOC_KEYS = [
  'ownerId',
  'patientId',
  'name',
  'species',
  'accessory',
  'decoration',
  'stage',
  'xp',
  'feedsCount',
  'missionsCompleted',
  'inventory',
  'createdAt',
  'updatedAt',
] as const;

export const FIRESTORE_TARGET_LABEL = `${(db.app.options.projectId || 'unknown').toString()}/${
  (db as unknown as { _databaseId?: { database?: string } })._databaseId?.database ||
  'ai-studio-00310001-4a99-4660-ba34-a302c66dfd24'
}`;

function extractFirebaseErrorCode(err: unknown): string {
  if (err && typeof err === 'object' && 'code' in err && typeof (err as { code?: unknown }).code === 'string') {
    return (err as { code: string }).code;
  }
  const msg = err instanceof Error ? err.message : String(err);
  if (/permission-denied|PERMISSION_DENIED|insufficient permissions/i.test(msg)) return 'permission-denied';
  if (/not-found|NOT_FOUND/i.test(msg)) return 'not-found';
  if (/invalid-argument|INVALID_ARGUMENT/i.test(msg)) return 'invalid-argument';
  if (/offline|unavailable|network|failed to fetch|ERR_INTERNET/i.test(msg)) return 'unavailable';
  return 'unknown';
}

function sanitizeUpdatePayload(raw: Record<string, unknown>): Record<string, unknown> {
  const clean: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(raw)) {
    if (v === undefined) continue;
    if (!ALLOWED_PET_UPDATE_KEY_SET.has(k)) continue;
    clean[k] = v;
  }
  return clean;
}

export interface PetDocFetchResult {
  exists: boolean;
  data: SaluvePet | null;
  errorCode: string | null;
  errorMessage: string | null;
}

export async function getPetDocResult(patientId: string): Promise<PetDocFetchResult> {
  try {
    if (isMainAdmin()) {
      const data = await adminFirestoreRequest<SaluvePet>({
        operation: 'get',
        collection: 'pets',
        id: patientId,
        patientId,
        reason: 'Consulta administrativa do perfil Saluve Play do paciente',
      });
      return { exists: Boolean(data), data: data || null, errorCode: null, errorMessage: null };
    }
    const snap = await getDoc(doc(db, 'pets', patientId));
    if (!snap.exists()) return { exists: false, data: null, errorCode: null, errorMessage: null };
    return { exists: true, data: snap.data() as SaluvePet, errorCode: null, errorMessage: null };
  } catch (err) {
    const code = extractFirebaseErrorCode(err);
    const msg = err instanceof Error ? err.message : String(err);
    return { exists: false, data: null, errorCode: code, errorMessage: msg };
  }
}

export async function getPetByPatientId(patientId: string): Promise<SaluvePet | null> {
  const res = await getPetDocResult(patientId);
  return res.data;
}

function sanitizeInventoryMap(raw: unknown): Record<FoodKey, number> {
  const out: Record<string, number> = {};
  if (!raw || typeof raw !== 'object') return out as Record<FoodKey, number>;
  const allowedFood = new Set(['apple', 'banana', 'strawberry', 'carrot', 'melon', 'seed']);
  const entries = Object.entries(raw as Record<string, unknown>);
  for (const [k, v] of entries) {
    const key = k.trim().slice(0, 40);
    if (!key) continue;
    if (!allowedFood.has(key) && Object.keys(out).length >= 12) continue;
    if (Object.keys(out).length >= 12) break;
    const n = Number(v);
    out[key] = Number.isFinite(n) ? Math.max(0, Math.min(100000, Math.round(n))) : 0;
  }
  return out as Record<FoodKey, number>;
}

function isFirestoreTimestampLike(v: unknown): boolean {
  if (!v || typeof v !== 'object') return false;
  const obj = v as { seconds?: unknown; toMillis?: unknown; toDate?: unknown };
  return typeof obj.toMillis === 'function' || typeof obj.toDate === 'function' || typeof obj.seconds === 'number';
}

function hasInvalidNumberDeep(val: unknown): boolean {
  if (typeof val === 'number') return !Number.isFinite(val);
  if (!val || typeof val !== 'object') return false;
  if (Array.isArray(val)) return val.some(hasInvalidNumberDeep);
  return Object.values(val as Record<string, unknown>).some(hasInvalidNumberDeep);
}

export interface PetWorldSyncDiagnostic {
  existingKeysCount: number;
  missingRequired: string[];
  extraDisallowed: string[];
  speciesValue: string | null;
  nameLen: number;
  accessoryLen: number;
  decorationLen: number;
  stageVal: number | null;
  xpVal: number | null;
  feedsVal: number | null;
  missionsVal: number | null;
  inventoryKeysCount: number;
  inventoryAllNums: boolean;
  createdAtIsTs: boolean;
  updatedAtIsTs: boolean;
  existingWorldVersion: unknown;
  sentMood: string;
  sentRoom: string;
  sentCondition: string | null;
  sentVolume: number;
  sentLedgerLen: number;
  sentHistoryLen: number;
  sentShopLen: number;
  sentAchLen: number;
  sentForestLen: number;
  sentStatsKeys: number;
  hasInvalidNumber: boolean;
}

export type PetWorldSyncResult =
  | { ok: true; op: 'create' | 'update' }
  | {
      ok: false;
      reason: 'permission-denied' | 'offline' | 'error';
      code: string;
      op: 'create' | 'update';
      target: string;
      sentKeys: string[];
      diagnostic?: PetWorldSyncDiagnostic;
      message: string;
    };

export interface PetCreateBaseData {
  ownerId: string;
  patientId: string;
  name: string;
  species: PetSpecies;
  accessory: string;
  decoration: string;
  stage: number;
  xp: number;
  feedsCount: number;
  missionsCompleted: number;
  inventory: Record<FoodKey, number>;
}

/**
 * Grava o estado estendido do Mundo dos Mascotes em pets/{patientId} como fonte principal.
 * - Remove undefined e campos fora de ALLOWED_PET_UPDATE_KEYS.
 * - Se o documento ainda não existe (createDocBase fornecido), faz create via setDoc.
 * - Se já existe, faz update via updateDoc sanitizando qualquer campo legado inválido.
 * - Nunca dispara console.error em falhas offline ou de permissão.
 */
export async function syncPetWorldDoc(
  patientId: string,
  payload: SaluvePetWorldPayload,
  opts?: {
    hasRemoteDoc?: boolean;
    existingDoc?: SaluvePet | null;
    createBase?: PetCreateBaseData;
  }
): Promise<PetWorldSyncResult> {
  const shouldCreate = opts?.hasRemoteDoc === false && Boolean(opts?.createBase);
  const op: 'create' | 'update' = shouldCreate ? 'create' : 'update';
  const cleanFields = sanitizeUpdatePayload(payload as unknown as Record<string, unknown>);
  // Garantir alinhamento estrito com isValidPetCore / isValidPetExt
  cleanFields.worldVersion = 2;
  if (typeof cleanFields.roomTheme === 'string') {
    cleanFields.roomTheme = cleanFields.roomTheme.trim().slice(0, 40) || 'default';
  }
  if (typeof cleanFields.soundVolume === 'number') {
    cleanFields.soundVolume = Number.isFinite(cleanFields.soundVolume)
      ? Math.max(0, Math.min(1, Math.round(cleanFields.soundVolume * 100) / 100))
      : 0.6;
  }
  if (cleanFields.condition !== undefined && cleanFields.condition !== null) {
    const validCond = new Set(['cold', 'sneeze', 'tired', 'tummy']);
    if (!validCond.has(String(cleanFields.condition))) {
      cleanFields.condition = null;
    }
  }

  // Compatibilidade / autocura de documentos legados em pets/{patientId}
  const existing = opts?.existingDoc || null;
  if (existing && !shouldCreate) {
    const validSpecies = new Set(['fox', 'turtle', 'bird', 'capybara', 'hedgehog', 'rabbit']);
    const rawSpecies = String(existing.species || '');
    if (rawSpecies === 'bunny') {
      cleanFields.species = 'rabbit';
    } else if (!validSpecies.has(rawSpecies)) {
      cleanFields.species = 'fox';
    }
    if (typeof existing.accessory !== 'string' || existing.accessory.includes('|m:') || existing.accessory.length > 40) {
      cleanFields.accessory = String(existing.accessory || 'none').split('|m:')[0].trim().slice(0, 40) || 'none';
    }
    if (typeof existing.decoration !== 'string' || existing.decoration.length > 40) {
      cleanFields.decoration = String(existing.decoration || 'meadow').trim().slice(0, 40) || 'meadow';
    }
    if (typeof existing.name !== 'string' || existing.name.trim().length < 1 || existing.name.length > 60) {
      cleanFields.name = String(existing.name || 'Amigo Saluve').trim().slice(0, 60) || 'Amigo Saluve';
    }
    if (typeof existing.stage !== 'number' || !Number.isFinite(existing.stage) || existing.stage < 1 || existing.stage > 5) {
      cleanFields.stage = Math.max(1, Math.min(5, Math.round(Number(existing.stage) || 1)));
    }
    if (typeof existing.xp !== 'number' || !Number.isFinite(existing.xp) || existing.xp < 0 || existing.xp > 1000000) {
      cleanFields.xp = Math.max(0, Math.min(1000000, Math.round(Number(existing.xp) || 0)));
    }
    if (typeof existing.feedsCount !== 'number' || !Number.isFinite(existing.feedsCount) || existing.feedsCount < 0 || existing.feedsCount > 100000) {
      cleanFields.feedsCount = Math.max(0, Math.min(100000, Math.round(Number(existing.feedsCount) || 0)));
    }
    if (typeof existing.missionsCompleted !== 'number' || !Number.isFinite(existing.missionsCompleted) || existing.missionsCompleted < 0 || existing.missionsCompleted > 100000) {
      cleanFields.missionsCompleted = Math.max(0, Math.min(100000, Math.round(Number(existing.missionsCompleted) || 0)));
    }
    const invEntries = existing.inventory && typeof existing.inventory === 'object'
      ? Object.entries(existing.inventory as Record<string, unknown>)
      : null;
    if (!invEntries || invEntries.length > 12 || invEntries.some(([, v]) => typeof v !== 'number' || !Number.isFinite(v) || v < 0 || v > 100000)) {
      cleanFields.inventory = sanitizeInventoryMap(existing.inventory);
    }
  }

  const sentKeys = Object.keys(cleanFields).sort();
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return {
      ok: false,
      reason: 'offline',
      code: 'offline',
      op,
      target: FIRESTORE_TARGET_LABEL,
      sentKeys,
      message: 'Sem conexão com a internet.',
    };
  }

  try {
    const ref = doc(db, 'pets', patientId);
    if (isMainAdmin()) {
      const now = new Date().toISOString();
      if (shouldCreate && opts?.createBase) {
        const base = opts.createBase;
        await adminFirestoreRequest({
          operation: 'create',
          collection: 'pets',
          id: patientId,
          patientId,
          reason: 'Criação administrativa de estado Saluve Play',
          data: { ...base, ...cleanFields, patientId, createdAt: now, updatedAt: now },
        });
      } else {
        await adminFirestoreRequest({
          operation: 'update',
          collection: 'pets',
          id: patientId,
          patientId,
          reason: 'Atualização administrativa de estado Saluve Play',
          data: { ...cleanFields, updatedAt: now },
        });
      }
      return { ok: true, op };
    }
    if (shouldCreate && opts?.createBase) {
      const b = opts.createBase;
      const validSpecies = new Set(['fox', 'turtle', 'bird', 'capybara', 'hedgehog', 'rabbit']);
      const rawSpecies = String(b.species || 'fox');
      const cleanSpecies = rawSpecies === 'bunny' ? 'rabbit' : validSpecies.has(rawSpecies) ? rawSpecies : 'fox';
      const cleanAcc = String(b.accessory || 'none').split('|m:')[0].trim().slice(0, 40) || 'none';
      const cleanDec = String(b.decoration || 'meadow').trim().slice(0, 40) || 'meadow';
      const ownership = await linkedOwnership(b.ownerId, patientId);
      await setDoc(ref, {
        ...ownership,
        patientId,
        name: String(b.name || 'Amigo Saluve').trim().slice(0, 60) || 'Amigo Saluve',
        species: cleanSpecies,
        accessory: cleanAcc,
        decoration: cleanDec,
        stage: Math.max(1, Math.min(5, Math.round(Number(b.stage) || 1))),
        xp: Math.max(0, Math.min(1000000, Math.round(Number(b.xp) || 0))),
        feedsCount: Math.max(0, Math.min(100000, Math.round(Number(b.feedsCount) || 0))),
        missionsCompleted: Math.max(0, Math.min(100000, Math.round(Number(b.missionsCompleted) || 0))),
        inventory: sanitizeInventoryMap(b.inventory),
        ...cleanFields,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, {
        ...cleanFields,
        updatedAt: serverTimestamp(),
      });
    }
    return { ok: true, op };
  } catch (err) {
    const code = extractFirebaseErrorCode(err);
    const msg = err instanceof Error ? err.message : String(err);
    const existingRecord = (existing || {}) as unknown as Record<string, unknown>;
    const existingKeys = Object.keys(existingRecord);
    const allAllowed = new Set<string>([...ALLOWED_PET_UPDATE_KEYS, 'ownerId', 'patientId', 'createdAt', 'updatedAt']);
    const missingRequired = existing
      ? REQUIRED_PET_DOC_KEYS.filter((k) => !(k in existingRecord) || existingRecord[k] === undefined)
      : [];
    const extraDisallowed = existing ? existingKeys.filter((k) => !allAllowed.has(k)) : [];
    const invEntries = existing?.inventory && typeof existing.inventory === 'object'
      ? Object.entries(existing.inventory as Record<string, unknown>)
      : [];
    const diagnostic: PetWorldSyncDiagnostic | undefined = existing
      ? {
          existingKeysCount: existingKeys.length,
          missingRequired: [...missingRequired],
          extraDisallowed,
          speciesValue: typeof existing.species === 'string' ? existing.species : null,
          nameLen: typeof existing.name === 'string' ? existing.name.length : -1,
          accessoryLen: typeof existing.accessory === 'string' ? existing.accessory.length : -1,
          decorationLen: typeof existing.decoration === 'string' ? existing.decoration.length : -1,
          stageVal: typeof existing.stage === 'number' ? existing.stage : null,
          xpVal: typeof existing.xp === 'number' ? existing.xp : null,
          feedsVal: typeof existing.feedsCount === 'number' ? existing.feedsCount : null,
          missionsVal: typeof existing.missionsCompleted === 'number' ? existing.missionsCompleted : null,
          inventoryKeysCount: invEntries.length,
          inventoryAllNums: invEntries.every(([, v]) => typeof v === 'number' && Number.isFinite(v) && v >= 0),
          createdAtIsTs: isFirestoreTimestampLike(existingRecord.createdAt),
          updatedAtIsTs: isFirestoreTimestampLike(existingRecord.updatedAt),
          existingWorldVersion: existingRecord.worldVersion ?? null,
          sentMood: String(cleanFields.mood ?? ''),
          sentRoom: String(cleanFields.currentRoom ?? ''),
          sentCondition: cleanFields.condition === null ? null : String(cleanFields.condition ?? ''),
          sentVolume: typeof cleanFields.soundVolume === 'number' ? cleanFields.soundVolume : -1,
          sentLedgerLen: Array.isArray(cleanFields.coinLedger) ? cleanFields.coinLedger.length : -1,
          sentHistoryLen: Array.isArray(cleanFields.shortHistory) ? cleanFields.shortHistory.length : -1,
          sentShopLen: Array.isArray(cleanFields.ownedShopIds) ? cleanFields.ownedShopIds.length : -1,
          sentAchLen: Array.isArray(cleanFields.unlockedAchievements) ? cleanFields.unlockedAchievements.length : -1,
          sentForestLen: Array.isArray(cleanFields.discoveredForest) ? cleanFields.discoveredForest.length : -1,
          sentStatsKeys:
            cleanFields.minigameStats && typeof cleanFields.minigameStats === 'object'
              ? Object.keys(cleanFields.minigameStats).length
              : -1,
          hasInvalidNumber: hasInvalidNumberDeep(cleanFields),
        }
      : undefined;

    if (code === 'permission-denied') {
      return {
        ok: false,
        reason: 'permission-denied',
        code,
        op,
        target: FIRESTORE_TARGET_LABEL,
        sentKeys,
        diagnostic,
        message: msg,
      };
    }
    if (code === 'unavailable' || code === 'offline') {
      return {
        ok: false,
        reason: 'offline',
        code,
        op,
        target: FIRESTORE_TARGET_LABEL,
        sentKeys,
        diagnostic,
        message: msg,
      };
    }
    return {
      ok: false,
      reason: 'error',
      code,
      op,
      target: FIRESTORE_TARGET_LABEL,
      sentKeys,
      diagnostic,
      message: msg,
    };
  }
}

export async function logPetFeed(
  ownerUid: string,
  patientId: string,
  foodKey: FoodKey,
  foodLabel: string,
  xpGained: number
): Promise<void> {
  const id = generateSafeId('feed');
  try {
    if (isMainAdmin()) {
      await adminFirestoreRequest({
        operation: 'create',
        collection: 'pet_feeds',
        id,
        patientId,
        data: {
          ownerId: ownerUid,
          patientId,
          foodKey: foodKey.slice(0, 40),
          foodLabel: foodLabel.slice(0, 80),
          xpGained: Math.min(200, Math.max(0, Math.round(xpGained))),
          createdAt: new Date().toISOString(),
        },
        reason: 'Registro administrativo de alimentação do paciente',
      });
      return;
    }
    await setDoc(doc(db, 'pet_feeds', id), {
      ...await linkedOwnership(ownerUid, patientId),
      patientId,
      foodKey: foodKey.slice(0, 40),
      foodLabel: foodLabel.slice(0, 80),
      xpGained: Math.min(200, Math.max(0, Math.round(xpGained))),
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `pet_feeds/${id}`);
  }
}

export async function logMissionCompletion(
  ownerUid: string,
  data: Omit<MissionLog, 'id' | 'ownerId' | 'createdAt'>
): Promise<string> {
  const id = generateSafeId('mlog');
  try {
    if (isMainAdmin()) {
      await adminFirestoreRequest({
        operation: 'create',
        collection: 'mission_logs',
        id,
        patientId: data.patientId,
        data: {
          ...data,
          ownerId: ownerUid,
          missionId: data.missionId.slice(0, 80),
          missionTitle: data.missionTitle.slice(0, 120),
          domain: data.domain.slice(0, 80),
          createdAt: new Date().toISOString(),
        },
        reason: 'Registro administrativo de execução do paciente',
      });
      return id;
    }
    await setDoc(doc(db, 'mission_logs', id), {
      ...await linkedOwnership(ownerUid, data.patientId),
      patientId: data.patientId,
      missionId: data.missionId.slice(0, 80),
      missionTitle: data.missionTitle.slice(0, 120),
      domain: data.domain.slice(0, 80),
      difficulty: data.difficulty,
      attempts: Math.max(0, Math.round(data.attempts)),
      correctCount: Math.max(0, Math.round(data.correctCount)),
      errorCount: Math.max(0, Math.round(data.errorCount)),
      durationSec: Math.max(0, Math.round(data.durationSec)),
      promptLevel: data.promptLevel.slice(0, 60),
      rewardFood: data.rewardFood as FoodKey,
      rewardQty: Math.max(0, Math.round(data.rewardQty)),
      status: data.status,
      createdAt: serverTimestamp(),
    });
    return id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `mission_logs/${id}`);
  }
}

export async function saveScreening(
  ownerUid: string,
  data: Omit<Screening, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>,
  existingId?: string
): Promise<string> {
  const id = existingId || generateSafeId('scr');
  if (data.structuredPayload !== undefined && data.structuredPayload.length > 60000) {
    throw new Error('structuredPayload acima do limite seguro de 60000 caracteres; nada foi truncado.');
  }
  const fields = {
    domain: data.domain.slice(0, 120),
    instrumentName: data.instrumentName.trim().slice(0, 160),
    instrumentVersion: (data.instrumentVersion || '').slice(0, 60),
    ageRange: (data.ageRange || '').slice(0, 60),
    referencePopulation: (data.referencePopulation || '').slice(0, 120),
    purpose: (data.purpose || '').slice(0, 300),
    technicalReference: (data.technicalReference || '').slice(0, 300),
    licensingNotes: (data.licensingNotes || '').slice(0, 300),
    respondentType: data.respondentType,
    classificationLevel: data.classificationLevel,
    appliedDate: data.appliedDate.slice(0, 20),
    attentionPoints: (data.attentionPoints || '').slice(0, 2000),
    observations: (data.observations || '').slice(0, 3000),
    // So inclui quando informado: edicao legada nao apaga payload estruturado.
    ...(data.structuredPayload !== undefined ? { structuredPayload: data.structuredPayload } : {}),
  };
  try {
    if (isMainAdmin()) {
      await adminFirestoreRequest({
        operation: existingId ? 'update' : 'create',
        collection: 'screenings',
        id,
        patientId: data.patientId,
        data: {
          ...(existingId ? {} : { ownerId: ownerUid, patientId: data.patientId, createdAt: new Date().toISOString() }),
          ...fields,
          updatedAt: new Date().toISOString(),
        },
        reason: 'Atualização administrativa de rastreamento clínico',
      });
      return id;
    }
    if (existingId) {
      await updateDoc(doc(db, 'screenings', id), { ...fields, updatedAt: serverTimestamp() });
    } else {
      await setDoc(doc(db, 'screenings', id), {
        ...await linkedOwnership(ownerUid, data.patientId),
        patientId: data.patientId,
        ...fields,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    return id;
  } catch (err) {
    handleFirestoreError(err, existingId ? OperationType.UPDATE : OperationType.CREATE, `screenings/${id}`);
  }
}

export async function saveEvolution(
  ownerUid: string,
  data: Omit<Evolution, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>,
  existingId?: string
): Promise<string> {
  const id = existingId || generateSafeId('evo');
  const fields = {
    type: data.type,
    title: data.title.trim().slice(0, 180),
    date: data.date.slice(0, 20),
    content: data.content.trim().slice(0, 16000),
    status: data.status,
  };
  try {
    if (isMainAdmin()) {
      await adminFirestoreRequest({
        operation: existingId ? 'update' : 'create',
        collection: 'evolutions',
        id,
        patientId: data.patientId,
        data: {
          ...(existingId ? {} : { ownerId: ownerUid, patientId: data.patientId, createdAt: new Date().toISOString() }),
          ...fields,
          updatedAt: new Date().toISOString(),
        },
        reason: 'Atualização administrativa de evolução ou parecer',
      });
      return id;
    }
    if (existingId) {
      await updateDoc(doc(db, 'evolutions', id), { ...fields, updatedAt: serverTimestamp() });
    } else {
      await setDoc(doc(db, 'evolutions', id), {
        ...await linkedOwnership(ownerUid, data.patientId),
        patientId: data.patientId,
        ...fields,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    return id;
  } catch (err) {
    handleFirestoreError(err, existingId ? OperationType.UPDATE : OperationType.CREATE, `evolutions/${id}`);
  }
}

export async function saveAppointment(
  ownerUid: string,
  data: Omit<Appointment, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>,
  existingId?: string
): Promise<string> {
  const id = existingId || generateSafeId('apt');
  const fields = {
    patientName: data.patientName.trim().slice(0, 140),
    date: data.date.slice(0, 20),
    time: data.time.slice(0, 10),
    durationMin: Math.min(480, Math.max(10, Number(data.durationMin) || 50)),
    sessionType: data.sessionType.slice(0, 80),
    status: data.status,
      origin: data.origin || 'agenda',
      createdBy: data.createdBy || ownerUid,
      guardianName: data.guardianName || '',
    notes: (data.notes || '').slice(0, 1000),
  };
  try {
    if (isMainAdmin()) {
      await adminFirestoreRequest({
        operation: existingId ? 'update' : 'create',
        collection: 'appointments',
        id,
        patientId: data.patientId,
        data: {
          ...(existingId ? {} : { ownerId: ownerUid, patientId: data.patientId, createdAt: new Date().toISOString() }),
          ...fields,
          updatedAt: new Date().toISOString(),
        },
        reason: 'Atualização administrativa de agendamento',
      });
      return id;
    }
    if (existingId) {
      await updateDoc(doc(db, 'appointments', id), { ...fields, updatedAt: serverTimestamp() });
    } else {
      await setDoc(doc(db, 'appointments', id), {
        ...await linkedOwnership(ownerUid, data.patientId),
        patientId: data.patientId,
        ...fields,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    return id;
  } catch (err) {
    handleFirestoreError(err, existingId ? OperationType.UPDATE : OperationType.CREATE, `appointments/${id}`);
  }
}

export async function saveFinancialEntry(
  ownerUid: string,
  data: Omit<FinancialEntry, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>,
  existingId?: string
): Promise<string> {
  const id = existingId || generateSafeId('fin');
  const fields = {
    patientId: (data.patientId || '').slice(0, 128),
    patientName: (data.patientName || '').slice(0, 140),
    type: data.type,
    category: data.category.trim().slice(0, 80),
    description: data.description.trim().slice(0, 200),
    amount: Math.max(0, Number(data.amount) || 0),
    date: data.date.slice(0, 20),
    status: data.status,
  };
  try {
    if (isMainAdmin()) {
      await adminFirestoreRequest({
        operation: existingId ? 'update' : 'create',
        collection: 'financial_entries',
        id,
        ...(fields.patientId ? { patientId: fields.patientId } : {}),
        data: {
          ...(existingId ? {} : { ownerId: ownerUid, createdAt: new Date().toISOString() }),
          ...fields,
          updatedAt: new Date().toISOString(),
        },
        reason: 'Atualização administrativa de lançamento financeiro',
      });
      return id;
    }
    if (existingId) {
      await updateDoc(doc(db, 'financial_entries', id), { ...fields, updatedAt: serverTimestamp() });
    } else {
      const ownership = fields.patientId
        ? await linkedOwnership(ownerUid, fields.patientId)
        : { ownerId: ownerUid, createdBy: ownerUid };
      await setDoc(doc(db, 'financial_entries', id), {
        ...ownership,
        ...fields,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    return id;
  } catch (err) {
    handleFirestoreError(err, existingId ? OperationType.UPDATE : OperationType.CREATE, `financial_entries/${id}`);
  }
}

export async function saveLibraryItem(
  ownerUid: string,
  data: Omit<LibraryItem, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>,
  existingId?: string
): Promise<string> {
  const id = existingId || generateSafeId('lib');
  const fields = {
    title: data.title.trim().slice(0, 180),
    category: data.category.trim().slice(0, 80),
    author: (data.author || '').slice(0, 140),
    referenceUrl: (data.referenceUrl || '').slice(0, 300),
    notes: (data.notes || '').slice(0, 2000),
  };
  try {
    if (isMainAdmin()) {
      await adminFirestoreRequest({
        operation: existingId ? 'update' : 'create',
        collection: 'library_items',
        id,
        data: {
          ...(existingId ? {} : { ownerId: ownerUid, createdAt: new Date().toISOString() }),
          ...fields,
          updatedAt: new Date().toISOString(),
        },
        reason: 'Atualização administrativa da biblioteca',
      });
      return id;
    }
    if (existingId) {
      await updateDoc(doc(db, 'library_items', id), { ...fields, updatedAt: serverTimestamp() });
    } else {
      await setDoc(doc(db, 'library_items', id), {
        ownerId: ownerUid,
        ...fields,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    return id;
  } catch (err) {
    handleFirestoreError(err, existingId ? OperationType.UPDATE : OperationType.CREATE, `library_items/${id}`);
  }
}

export type { PetFeedLog };
