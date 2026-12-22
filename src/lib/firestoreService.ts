import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  runTransaction,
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

function scopeQuery(
  colName: string,
  ownerUid: string,
  isAdmin: boolean,
  maxRows = 200
) {
  const colRef = collection(db, colName);

  if (isAdmin) {
    return query(colRef, limit(maxRows));
  }

  return query(
    colRef,
    where('ownerId', '==', ownerUid),
    limit(maxRows)
  );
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

    return snap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as T),
    }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, colName);
    throw err;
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
    const snap = await getDocs(
      query(collection(db, 'users'), limit(200))
    );

    return snap.docs.map((d) => d.data() as UserProfile);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'users');
    throw err;
  }
}

export async function listAuditLogs(): Promise<AuditLog[]> {
  try {
    const snap = await getDocs(
      query(collection(db, 'audit_logs'), limit(150))
    );

    return snap.docs
      .map((d) => ({
        id: d.id,
        ...(d.data() as Omit<AuditLog, 'id'>),
      }))
      .sort(
        (a, b) =>
          (b.createdAt?.toMillis() || 0) -
          (a.createdAt?.toMillis() || 0)
      );
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'audit_logs');
    throw err;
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
      ...(status === 'approved'
        ? { approvedAt: serverTimestamp() }
        : {}),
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
    handleFirestoreError(
      err,
      OperationType.UPDATE,
      `users/${targetUid}`
    );
    throw err;
  }
}

export async function savePatient(
  ownerUid: string,
  patient: Omit<Patient, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>,
  existingId?: string
): Promise<string> {
  const patientId = existingId || generateSafeId('patient');
  const patientRef = doc(db, 'patients', patientId);

  try {
    let createdAt;

    if (existingId) {
      const existingSnapshot = await getDoc(patientRef);

      if (!existingSnapshot.exists()) {
        throw new Error('Paciente não encontrado para atualização.');
      }

      createdAt = existingSnapshot.data().createdAt;
    } else {
      createdAt = serverTimestamp();
    }

    await setDoc(patientRef, {
      ...patient,
      ownerId: ownerUid,
      createdAt,
      updatedAt: serverTimestamp(),
    });

    return patientId;
  } catch (err) {
    handleFirestoreError(
      err,
      OperationType.WRITE,
      `patients/${patientId}`
    );

    throw err;
  }
}

export async function deleteRecord(
  colName: string,
  id: string
): Promise<void> {
  try {
    await deleteDoc(doc(db, colName, id));
  } catch (err) {
    handleFirestoreError(
      err,
      OperationType.DELETE,
      `${colName}/${id}`
    );
    throw err;
  }
}

export async function saveAnamnesis(
  data: Anamnesis,
  ownerUid: string
): Promise<void> {
  const id = data.id || generateSafeId('anamnesis');

  try {
    await setDoc(doc(db, 'anamneses', id), {
      ...data,
      id,
      ownerId: ownerUid,
      updatedAt: serverTimestamp(),
      ...(data.id ? {} : { createdAt: serverTimestamp() }),
    });
  } catch (err) {
    handleFirestoreError(
      err,
      OperationType.WRITE,
      `anamneses/${id}`
    );
    throw err;
  }
}

export async function saveEvaluation(
  data: Evaluation,
  ownerUid: string
): Promise<void> {
  const id = data.id || generateSafeId('evaluation');

  try {
    await setDoc(doc(db, 'evaluations', id), {
      ...data,
      id,
      ownerId: ownerUid,
      updatedAt: serverTimestamp(),
      ...(data.id ? {} : { createdAt: serverTimestamp() }),
    });
  } catch (err) {
    handleFirestoreError(
      err,
      OperationType.WRITE,
      `evaluations/${id}`
    );
    throw err;
  }
}

export async function saveIntervention(
  data: Intervention,
  ownerUid: string
): Promise<void> {
  const id = data.id || generateSafeId('intervention');

  try {
    await setDoc(doc(db, 'interventions', id), {
      ...data,
      id,
      ownerId: ownerUid,
      updatedAt: serverTimestamp(),
      ...(data.id ? {} : { createdAt: serverTimestamp() }),
    });
  } catch (err) {
    handleFirestoreError(
      err,
      OperationType.WRITE,
      `interventions/${id}`
    );
    throw err;
  }
}

export async function saveAbaProgram(
  data: AbaProgram,
  ownerUid: string
): Promise<void> {
  const id = data.id || generateSafeId('aba');

  try {
    await setDoc(doc(db, 'aba_programs', id), {
      ...data,
      id,
      ownerId: ownerUid,
      updatedAt: serverTimestamp(),
      ...(data.id ? {} : { createdAt: serverTimestamp() }),
    });
  } catch (err) {
    handleFirestoreError(
      err,
      OperationType.WRITE,
      `aba_programs/${id}`
    );
    throw err;
  }
}

export async function saveAbaSession(
  data: AbaSession,
  ownerUid: string
): Promise<void> {
  const id = data.id || generateSafeId('aba_session');

  try {
    await setDoc(doc(db, 'aba_sessions', id), {
      ...data,
      id,
      ownerId: ownerUid,
      updatedAt: serverTimestamp(),
      ...(data.id ? {} : { createdAt: serverTimestamp() }),
    });
  } catch (err) {
    handleFirestoreError(
      err,
      OperationType.WRITE,
      `aba_sessions/${id}`
    );
    throw err;
  }
}

function getStageFromXp(xp: number): number {
  if (xp >= 260) return 5;
  if (xp >= 170) return 4;
  if (xp >= 95) return 3;
  if (xp >= 40) return 2;
  return 1;
}

export async function completePetMission(
  ownerUid: string,
  data: Omit<MissionLog, 'id' | 'ownerId' | 'createdAt'>
): Promise<string> {
  const id = generateSafeId('mlog');
  const petRef = doc(db, 'pets', data.patientId);
  const logRef = doc(db, 'mission_logs', id);

  try {
    await runTransaction(db, async (transaction) => {
      const petSnap = await transaction.get(petRef);

      if (!petSnap.exists()) {
        throw new Error('Pet não encontrado.');
      }

      const pet = petSnap.data() as SaluvePet;
      const foodKey = data.rewardFood as FoodKey;
      const inventory = { ...(pet.inventory || {}) };

      inventory[foodKey] =
        (Number(inventory[foodKey]) || 0) +
        Math.max(0, Math.round(data.rewardQty));

      const nextXp = (Number(pet.xp) || 0) + 25;

      transaction.update(petRef, {
        inventory,
        xp: nextXp,
        stage: getStageFromXp(nextXp),
        missionsCompleted:
          (Number(pet.missionsCompleted) || 0) + 1,
        updatedAt: serverTimestamp(),
      });

      transaction.set(logRef, {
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
        rewardFood: foodKey,
        rewardQty: Math.max(0, Math.round(data.rewardQty)),
        status: data.status,
        createdAt: serverTimestamp(),
      });
    });

    return id;
  } catch (err) {
    handleFirestoreError(
      err,
      OperationType.CREATE,
      `mission_logs/${id}`
    );
    throw err;
  }
}

export async function feedPetAtomically(
  ownerUid: string,
  patientId: string,
  foodKey: FoodKey,
  foodLabel: string,
  xpGained: number
): Promise<void> {
  const petRef = doc(db, 'pets', patientId);
  const feedId = generateSafeId('feed');
  const feedRef = doc(db, 'pet_feeds', feedId);
  const safeXp = Math.min(200, Math.max(0, Math.round(xpGained)));

  try {
    await runTransaction(db, async (transaction) => {
      const petSnap = await transaction.get(petRef);

      if (!petSnap.exists()) {
        throw new Error('Pet não encontrado.');
      }

      const pet = petSnap.data() as SaluvePet;
      const inventory = { ...(pet.inventory || {}) };
      const quantity = Number(inventory[foodKey]) || 0;

      if (quantity <= 0) {
        throw new Error(
          'Esse alimento não está disponível na mochila.'
        );
      }

      inventory[foodKey] = quantity - 1;

      const nextXp = (Number(pet.xp) || 0) + safeXp;

      transaction.update(petRef, {
        inventory,
        xp: nextXp,
        stage: getStageFromXp(nextXp),
        feedsCount: (Number(pet.feedsCount) || 0) + 1,
        updatedAt: serverTimestamp(),
      });

      transaction.set(feedRef, {
        ownerId: ownerUid,
        patientId,
        foodKey: foodKey.slice(0, 40),
        foodLabel: foodLabel.slice(0, 80),
        xpGained: safeXp,
        createdAt: serverTimestamp(),
      });
    });
  } catch (err) {
    handleFirestoreError(
      err,
      OperationType.UPDATE,
      `pets/${patientId}`
    );
    throw err;
  }
}

export async function createOrUpdatePet(
  pet: SaluvePet
): Promise<void> {
  const petRef = doc(db, 'pets', pet.patientId);

  try {
    const petSnap = await getDoc(petRef);

    if (petSnap.exists()) {
      await updateDoc(petRef, {
        ...pet,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(petRef, {
        ...pet,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (err) {
    handleFirestoreError(
      err,
      OperationType.WRITE,
      `pets/${pet.patientId}`
    );
    throw err;
  }
}

export async function updatePetState(
  patientId: string,
  updates: Partial<SaluvePet>
): Promise<void> {
  try {
    await updateDoc(doc(db, 'pets', patientId), {
      ...updates,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(
      err,
      OperationType.UPDATE,
      `pets/${patientId}`
    );
    throw err;
  }
}

export async function logPetFeed(
  data: Omit<PetFeedLog, 'id' | 'createdAt'>
): Promise<void> {
  const id = generateSafeId('feed');

  try {
    await setDoc(doc(db, 'pet_feeds', id), {
      ...data,
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(
      err,
      OperationType.CREATE,
      `pet_feeds/${id}`
    );
    throw err;
  }
}

export async function logMissionCompletion(
  data: Omit<MissionLog, 'id' | 'createdAt'>
): Promise<void> {
  const id = generateSafeId('mlog');

  try {
    await setDoc(doc(db, 'mission_logs', id), {
      ...data,
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(
      err,
      OperationType.CREATE,
      `mission_logs/${id}`
    );
    throw err;
  }
}

export async function saveScreening(
  data: Screening,
  ownerUid: string
): Promise<void> {
  const id = data.id || generateSafeId('screening');

  try {
    await setDoc(doc(db, 'screenings', id), {
      ...data,
      id,
      ownerId: ownerUid,
      updatedAt: serverTimestamp(),
      ...(data.id ? {} : { createdAt: serverTimestamp() }),
    });
  } catch (err) {
    handleFirestoreError(
      err,
      OperationType.WRITE,
      `screenings/${id}`
    );
    throw err;
  }
}

export async function saveEvolution(
  data: Evolution,
  ownerUid: string
): Promise<void> {
  const id = data.id || generateSafeId('evolution');

  try {
    await setDoc(doc(db, 'evolutions', id), {
      ...data,
      id,
      ownerId: ownerUid,
      updatedAt: serverTimestamp(),
      ...(data.id ? {} : { createdAt: serverTimestamp() }),
    });
  } catch (err) {
    handleFirestoreError(
      err,
      OperationType.WRITE,
      `evolutions/${id}`
    );
    throw err;
  }
}

export async function saveAppointment(
  ownerUid: string,
  data: Omit<
    Appointment,
    'id' | 'ownerId' | 'createdAt' | 'updatedAt'
  >,
  existingId?: string
): Promise<string> {
  const id = existingId || generateSafeId('apt');

  const fields = {
    patientId: data.patientId,
    patientName: (data.patientName || '').trim().slice(0, 140),
    date: data.date.slice(0, 20),
    time: data.time.slice(0, 10),
    durationMin: Math.min(
      480,
      Math.max(10, Math.round(Number(data.durationMin) || 50))
    ),
    sessionType: data.sessionType.slice(0, 80),
    status: data.status,
    notes: (data.notes || '').slice(0, 1000),
  };

  try {
    if (existingId) {
      await updateDoc(doc(db, 'appointments', id), {
        ...fields,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(doc(db, 'appointments', id), {
        ...fields,
        ownerId: ownerUid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    return id;
  } catch (err) {
    handleFirestoreError(
      err,
      existingId ? OperationType.UPDATE : OperationType.CREATE,
      `appointments/${id}`
    );
    throw err;
  }
}

export async function saveFinancialEntry(
  ownerUid: string,
  data: Omit<
    FinancialEntry,
    'id' | 'ownerId' | 'createdAt' | 'updatedAt'
  >,
  existingId?: string
): Promise<string> {
  const id = existingId || generateSafeId('fin');

  const fields = {
    patientId: data.patientId.slice(0, 128),
    patientName: (data.patientName || '').trim().slice(0, 140),
    type: data.type,
    category: data.category.slice(0, 80),
    description: data.description.slice(0, 200),
    amount: Math.max(0, Number(data.amount) || 0),
    date: data.date.slice(0, 20),
    status: data.status,
  };

  try {
    if (existingId) {
      await updateDoc(doc(db, 'financial_entries', id), {
        ...fields,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(doc(db, 'financial_entries', id), {
        ...fields,
        ownerId: ownerUid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    return id;
  } catch (err) {
    handleFirestoreError(
      err,
      existingId ? OperationType.UPDATE : OperationType.CREATE,
      `financial_entries/${id}`
    );
    throw err;
  }
}

export async function saveLibraryItem(
  ownerUid: string,
  data: Omit<
    LibraryItem,
    'id' | 'ownerId' | 'createdAt' | 'updatedAt'
  >,
  existingId?: string
): Promise<string> {
  const id = existingId || generateSafeId('lib');

  const fields = {
    title: data.title.trim().slice(0, 180),
    category: data.category.trim().slice(0, 80),
    author: (data.author || '').trim().slice(0, 140),
    referenceUrl: (data.referenceUrl || '').trim().slice(0, 300),
    notes: (data.notes || '').slice(0, 2000),
  };

  try {
    if (existingId) {
      await updateDoc(doc(db, 'library_items', id), {
        ...fields,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(doc(db, 'library_items', id), {
        ...fields,
        ownerId: ownerUid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    return id;
  } catch (err) {
    handleFirestoreError(
      err,
      existingId ? OperationType.UPDATE : OperationType.CREATE,
      `library_items/${id}`
    );
    throw err;
  }
}

export type { PetFeedLog };