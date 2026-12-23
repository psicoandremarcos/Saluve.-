import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  getDoc,
  runTransaction,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import {
  db,
  generateSafeId,
  handleFirestoreError,
  OperationType,
} from './firebase';
import type { PetLocalPrefs } from './petWorldTypes';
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
  Screening,
  UserProfile,
} from '../types/saluve';

function scopeQuery(colName: string, ownerUid: string, isAdmin: boolean, maxRows = 200) {
  const colRef = collection(db, colName);
  if (isAdmin) {
    return query(colRef, limit(maxRows));
  }
  return query(colRef, where('ownerId', '==', ownerUid), limit(maxRows));
}

export async function listScopedCollection<T>(
  colName: string,
  ownerUid: string,
  isAdmin: boolean,
  maxRows = 200
): Promise<(T & { id: string })[]> {
  try {
    const q = scopeQuery(colName, ownerUid, isAdmin, maxRows);
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as T) }));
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
    const snap = await getDocs(query(collection(db, 'users'), limit(200)));
    return snap.docs.map((d) => d.data() as UserProfile);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'users');
  }
}

export async function listAuditLogs(): Promise<AuditLog[]> {
  try {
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
    notes: (data.notes || '').trim().slice(0, 2000),
  };
  try {
    if (existingId) {
      await updateDoc(doc(db, 'patients', id), { ...payload, updatedAt: serverTimestamp() });
    } else {
      await setDoc(doc(db, 'patients', id), {
        ownerId: ownerUid,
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
    if (existingId) {
      await updateDoc(doc(db, 'anamneses', id), { ...fields, updatedAt: serverTimestamp() });
    } else {
      await setDoc(doc(db, 'anamneses', id), {
        ownerId: ownerUid,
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
    if (existingId) {
      await updateDoc(doc(db, 'evaluations', id), { ...fields, updatedAt: serverTimestamp() });
    } else {
      await setDoc(doc(db, 'evaluations', id), {
        ownerId: ownerUid,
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
    if (existingId) {
      await updateDoc(doc(db, 'interventions', id), { ...fields, updatedAt: serverTimestamp() });
    } else {
      await setDoc(doc(db, 'interventions', id), {
        ownerId: ownerUid,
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
    if (existingId) {
      await updateDoc(doc(db, 'aba_programs', id), { ...fields, updatedAt: serverTimestamp() });
    } else {
      await setDoc(doc(db, 'aba_programs', id), {
        ownerId: ownerUid,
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
    await setDoc(doc(db, 'aba_sessions', id), {
      ownerId: ownerUid,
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
    await setDoc(ref, {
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
  updates: Partial<Pick<SaluvePet, 'name' | 'species' | 'accessory' | 'decoration' | 'stage' | 'xp' | 'feedsCount' | 'missionsCompleted' | 'inventory'>>
): Promise<void> {
  const sanitized = { ...updates };
  if (typeof sanitized.accessory === 'string') {
    sanitized.accessory = sanitized.accessory.split('|m:')[0].trim().slice(0, 40) || 'none';
  }
  try {
    await updateDoc(doc(db, 'pets', patientId), { ...sanitized, updatedAt: serverTimestamp() });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `pets/${patientId}`);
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
    await setDoc(doc(db, 'pet_feeds', id), {
      ownerId: ownerUid,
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
    await setDoc(doc(db, 'mission_logs', id), {
      ownerId: ownerUid,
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
  };
  try {
    if (existingId) {
      await updateDoc(doc(db, 'screenings', id), { ...fields, updatedAt: serverTimestamp() });
    } else {
      await setDoc(doc(db, 'screenings', id), {
        ownerId: ownerUid,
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
    if (existingId) {
      await updateDoc(doc(db, 'evolutions', id), { ...fields, updatedAt: serverTimestamp() });
    } else {
      await setDoc(doc(db, 'evolutions', id), {
        ownerId: ownerUid,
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
    notes: (data.notes || '').slice(0, 1000),
  };
  try {
    if (existingId) {
      await updateDoc(doc(db, 'appointments', id), { ...fields, updatedAt: serverTimestamp() });
    } else {
      await setDoc(doc(db, 'appointments', id), {
        ownerId: ownerUid,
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
    if (existingId) {
      await updateDoc(doc(db, 'financial_entries', id), { ...fields, updatedAt: serverTimestamp() });
    } else {
      await setDoc(doc(db, 'financial_entries', id), {
        ownerId: ownerUid,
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


// ---------- Saluve Play: private cloud state for the Fox and Rabbit worlds ----------
export interface PetWorldCloudState {
  ownerId: string;
  patientId: string;
  species: 'fox' | 'rabbit';
  prefs: PetLocalPrefs;
}

export async function getPetWorldState(
  ownerUid: string,
  patientId: string,
  species: 'fox' | 'rabbit'
): Promise<PetWorldCloudState | null> {
  const stateId = `${patientId}__${species}`;
  const path = `pet_world_states/${stateId}`;
  try {
    const snapshot = await getDoc(doc(db, 'pet_world_states', stateId));
    if (!snapshot.exists()) return null;
    const data = snapshot.data();
    if (data.ownerId !== ownerUid || data.patientId !== patientId || data.species !== species) {
      throw new Error('Pet world state ownership or species mismatch.');
    }
    return {
      ownerId: data.ownerId as string,
      patientId: data.patientId as string,
      species: data.species as 'fox' | 'rabbit',
      prefs: data.prefs as PetLocalPrefs,
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, path);
  }
}


function mergePetWorldPrefs(
  base: PetLocalPrefs,
  local: PetLocalPrefs,
  remote: PetLocalPrefs
): PetLocalPrefs {
  const merged = { ...remote };
  const counterKeys = [
    'bathsCompleted', 'playSessions', 'petsGiven', 'drinksGiven',
    'miniGamesWon', 'napsTaken', 'closetChanges',
  ] as const;

  for (const key of Object.keys(local) as (keyof PetLocalPrefs)[]) {
    if (key === 'care') {
      const care = { ...remote.care };
      for (const careKey of ['feeding', 'hygiene', 'rest', 'fun'] as const) {
        if (local.care[careKey] !== base.care[careKey]) care[careKey] = local.care[careKey];
      }
      merged.care = care;
      continue;
    }
    if (key === 'discoveredZones') {
      if (JSON.stringify(local.discoveredZones) !== JSON.stringify(base.discoveredZones)) {
        merged.discoveredZones = [...new Set([...remote.discoveredZones, ...local.discoveredZones])];
      }
      continue;
    }
    if ((counterKeys as readonly string[]).includes(key)) {
      const counter = key as (typeof counterKeys)[number];
      const delta = Number(local[counter]) - Number(base[counter]);
      if (delta !== 0) merged[counter] = Math.max(0, Number(remote[counter]) + delta);
      continue;
    }
    if (JSON.stringify(local[key]) !== JSON.stringify(base[key])) {
      (merged as unknown as Record<string, unknown>)[key] = local[key];
    }
  }
  return merged;
}

export async function savePetWorldState(
  ownerUid: string,
  patientId: string,
  species: 'fox' | 'rabbit',
  prefs: PetLocalPrefs,
  basePrefs: PetLocalPrefs
): Promise<PetLocalPrefs> {
  const stateId = patientId + '__' + species;
  const path = 'pet_world_states/' + stateId;
  try {
    const ref = doc(db, 'pet_world_states', stateId);
    return await runTransaction(db, async (transaction) => {
      const current = await transaction.get(ref);
      if (current.exists()) {
        const data = current.data();
        if (data.ownerId !== ownerUid || data.patientId !== patientId || data.species !== species) {
          throw new Error('Pet world state ownership or species mismatch.');
        }
        const merged = mergePetWorldPrefs(basePrefs, prefs, data.prefs as PetLocalPrefs);
        transaction.update(ref, { prefs: merged, updatedAt: serverTimestamp() });
        return merged;
      }
      transaction.set(ref, {
        ownerId: ownerUid,
        patientId,
        species,
        prefs,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      return prefs;
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}
