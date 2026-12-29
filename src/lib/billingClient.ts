import { auth } from './firebase';
import { apiUrl } from './apiBase';

export interface BillingPlan {
  id: string;
  name: string;
  professionals: number | null;
  users: number | null;
  patients: number | null;
  prices: { durationMonths: number; priceCents: number; currency: string }[];
}

export interface BillingSubscription {
  id: string;
  planId: string;
  status: string;
  amountCents: number;
  currency: string;
  durationMonths: number;
  startsAt: number | null;
  endsAt: number | null;
  nextPaymentAt: number | null;
  createdAt: number;
  cancelledAt: number | null;
}

export interface BillingTrial {
  id: string;
  planId: string;
  startsAt: number;
  endsAt: number;
  status: string;
}

export interface BillingRegistration {
  displayName: string;
  email: string;
  phone: string;
  document: string;
  contractType: 'individual' | 'organization' | 'municipal';
  organization: string;
  planId: string;
  createdAt: number;
}

export async function billingRequest<T>(
  path: string,
  method: 'GET' | 'POST' | 'PUT' | 'DELETE' = 'GET',
  body?: unknown
): Promise<T> {
  const headers = new Headers({ Accept: 'application/json' });
  const user = auth.currentUser;
  if (user) headers.set('Authorization', `Bearer ${await user.getIdToken()}`);
  if (body !== undefined) headers.set('Content-Type', 'application/json');

  const response = await fetch(apiUrl(path), {
    method,
    headers,
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
  const result = await response.json().catch(() => null) as
    | { success?: boolean; error?: string }
    | null;
  if (!response.ok || !result || result.success === false) {
    throw new Error(result?.error || `Falha ao consultar o serviço de cobrança (${response.status}).`);
  }
  return result as T;
}
