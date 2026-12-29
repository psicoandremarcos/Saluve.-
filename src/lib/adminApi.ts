import { Timestamp } from 'firebase/firestore';
import { auth } from './firebase';import { apiUrl } from './apiBase';

type AdminOperation = 'list' | 'get' | 'create' | 'update' | 'delete' | 'audit';
const TIMESTAMP_FIELDS = new Set([
  'createdAt',
  'updatedAt',
  'requestedAt',
  'approvedAt',
  'lastAccessAt',
]);

function restoreAdminTimestamps(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(restoreAdminTimestamps);
  if (!value || typeof value !== 'object') return value;
  return Object.fromEntries(Object.entries(value).map(([key, child]) => {
    if (TIMESTAMP_FIELDS.has(key) && typeof child === 'string') {
      const date = new Date(child);
      return [key, Number.isNaN(date.getTime()) ? child : Timestamp.fromDate(date)];
    }
    return [key, restoreAdminTimestamps(child)];
  }));
}

export async function adminFirestoreRequest<T = unknown>(input: {
  operation: AdminOperation;
  collection: string;
  id?: string;
  data?: Record<string, unknown>;
  patientId?: string;
  reason?: string;
}): Promise<T> {
  const user = auth.currentUser;
  if (!user) throw new Error('A sessão administrativa expirou. Entre novamente.');
  const token = await user.getIdToken();
  const response = await fetch(apiUrl('/api/admin/firestore'), {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      ...input,
      reason: input.reason || 'Operação administrativa autenticada',
    }),
  });
  const result = await response.json() as {
    success?: boolean;
    error?: string;
    document?: unknown;
    documents?: unknown[];
  };
  if (!response.ok || !result.success) {
    throw new Error(result.error || 'A solicitação administrativa falhou.');
  }
  return restoreAdminTimestamps(
    input.operation === 'list' ? result.documents : result.document
  ) as T;
}

export async function listAdminCollection<T>(
  collection: string,
  reason = 'Atualização da visão administrativa'
): Promise<(T & { id: string })[]> {
  const documents = await adminFirestoreRequest<(T & { id: string })[]>({
    operation: 'list',
    collection,
    reason,
  });
  if (!Array.isArray(documents)) throw new Error('A resposta administrativa do Firestore está inválida.');
  return documents;
}
