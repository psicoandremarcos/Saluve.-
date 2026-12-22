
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
