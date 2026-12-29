import { buildPixPaymentPayload, extractPixData, isGrandfathered, pixAllowed } from './pix';
import type { D1Database } from '@cloudflare/workers-types';

const PROJECT = 'quadratic-infinity-zskhn';
const DATABASE = 'ai-studio-00310001-4a99-4660-ba34-a302c66dfd24';
const MP_API = 'https://api.mercadopago.com';
const ADMIN_EMAIL = 'andremarcos.am11@gmail.com';
const DAY_MS = 86_400_000;

export interface BillingApiEnv {
  DB: D1Database;
  MERCADOPAGO_ACCESS_TOKEN?: string;
  MERCADOPAGO_WEBHOOK_SECRET?: string;
  MERCADOPAGO_MODE?: 'sandbox' | 'production';
  BILLING_ENABLED?: string;
  BILLING_ENFORCEMENT?: string; BILLING_PIX_ENABLED?: string; BILLING_GRANDFATHER_CUTOFF?: string;
  ADMIN_EMAIL?: string; MERCADOPAGO_TEST_PAYER_EMAIL?: string;

}

interface Identity {
  uid: string;
  email: string;
  token: string;
}

interface CatalogPrice {
  price_cents: number;
  currency: string;
  duration_months: number; mp_preapproval_id?: string;
}

export const OFFICIAL_PLANS = [
  { id: 'individual', name: 'Individual', professionals: 1, users: 1, patients: 50, cycles: [3] },
  { id: 'professional', name: 'Profissional', professionals: 5, users: 10, patients: 150, cycles: [3] },
  { id: 'clinic', name: 'Clínica', professionals: 15, users: 25, patients: 500, cycles: [3, 6] },
  { id: 'municipal', name: 'Municipal', professionals: null, users: null, patients: null, cycles: [] },
] as const;

export function normalizeBillingEmail(email: string): string {
  return email.trim().toLowerCase();
}

export function getTrialEnd(startedAt: number): number {
  return startedAt + 5 * DAY_MS;
}

export function signatureEquals(left: string, right: string): boolean {
  const a = new TextEncoder().encode(left);
  const b = new TextEncoder().encode(right);
  let diff = a.length ^ b.length;
  for (let i = 0; i < Math.max(a.length, b.length); i += 1) {
    diff |= (a[i] || 0) ^ (b[i] || 0);
  }
  return diff === 0;
}

function reply(data: unknown, status = 200): Response {
  return Response.json(data, { status, headers: { 'Cache-Control': 'no-store' } });
}

function fail(status: number, error: string): Response {
  return reply({ success: false, error }, status);
}

function decode64(value: string): Uint8Array {
  const normalized = value.replace(/-/g, '+').replace(/_/g, '/');
  const padded = normalized.padEnd(Math.ceil(normalized.length / 4) * 4, '=');
  return Uint8Array.from(atob(padded), (char) => char.charCodeAt(0));
}

function decodeClaims(value: string): Record<string, unknown> | null {
  try {
    return JSON.parse(new TextDecoder().decode(decode64(value))) as Record<string, unknown>;
  } catch {
    return null;
  }
}

async function verifyFirebaseIdToken(token: string): Promise<Omit<Identity, 'token'> | null> {
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  const header = decodeClaims(parts[0]);
  const claims = decodeClaims(parts[1]);
  if (!header || !claims || header.alg !== 'RS256' || typeof header.kid !== 'string') return null;
  const now = Math.floor(Date.now() / 1000);
  if (
    claims.aud !== PROJECT ||
    claims.iss !== `https://securetoken.google.com/${PROJECT}` ||
    typeof claims.sub !== 'string' ||
    claims.sub.length < 1 ||
    claims.sub.length > 128 ||
    claims.sub !== claims.user_id ||
    typeof claims.exp !== 'number' ||
    claims.exp <= now ||
    typeof claims.iat !== 'number' ||
    claims.iat > now + 300 ||
    claims.email_verified !== true ||
    typeof claims.email !== 'string'
  ) return null;

  const keysResponse = await fetch(
    'https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com'
  );
  if (!keysResponse.ok) return null;
  const keys = (await keysResponse.json()) as { keys?: JsonWebKey[] };
  const jwk = keys.keys?.find((item) => (item as JsonWebKey & { kid?: string }).kid === header.kid);
  if (!jwk) return null;
  const key = await crypto.subtle.importKey(
    'jwk',
    jwk,
    { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' },
    false,
    ['verify']
  );
  const signed = new Uint8Array(decode64(parts[2]));
  const signatureBuffer = new ArrayBuffer(signed.byteLength);
  new Uint8Array(signatureBuffer).set(signed);
  const valid = await crypto.subtle.verify(
    'RSASSA-PKCS1-v1_5',
    key,
    signatureBuffer,
    new TextEncoder().encode(`${parts[0]}.${parts[1]}`)
  );
  return valid ? { uid: claims.sub, email: normalizeBillingEmail(claims.email) } : null;
}

async function authenticate(request: Request): Promise<Identity | Response> {
  const authorization = request.headers.get('Authorization') || '';
  const token = authorization.startsWith('Bearer ') ? authorization.slice(7).trim() : '';
  if (!token || token.length > 5_100) return fail(401, 'Sessão não autorizada.');
  try {
    const identity = await verifyFirebaseIdToken(token);
    return identity ? { ...identity, token } : fail(401, 'Sessão não autorizada.');
  } catch {
    return fail(401, 'Sessão não autorizada.');
  }
}

async function profileStatus(identity: Identity): Promise<string | null> {
  const url = `https://firestore.googleapis.com/v1/projects/${PROJECT}/databases/${DATABASE}/documents/users/${encodeURIComponent(identity.uid)}`;
  const response = await fetch(url, { headers: { Authorization: `Bearer ${identity.token}` } });
  if (!response.ok) return null;
  const profile = (await response.json()) as { fields?: { status?: { stringValue?: string } } };
  return profile.fields?.status?.stringValue || null;
}

async function requireApproved(identity: Identity): Promise<Response | null> {
  const status = await profileStatus(identity);
  return status === 'approved' ? null : fail(403, 'A conta profissional ainda não foi aprovada.');
}

async function requireAdmin(identity: Identity): Promise<boolean> {
  if (identity.email === ADMIN_EMAIL) return true;
  const url = `https://firestore.googleapis.com/v1/projects/${PROJECT}/databases/${DATABASE}/documents/admins/${encodeURIComponent(identity.uid)}`;
  const response = await fetch(url, { headers: { Authorization: `Bearer ${identity.token}` } });
  return response.ok;
}

async function parseBody(request: Request): Promise<Record<string, unknown> | null> {
  if (Number(request.headers.get('Content-Length') || 0) > 8_000) return null;
  try {
    const text = await request.text();
    if (new TextEncoder().encode(text).byteLength > 8_000) return null;
    const value: unknown = JSON.parse(text);
    return value && typeof value === 'object' && !Array.isArray(value)
      ? value as Record<string, unknown>
      : null;
  } catch {
    return null;
  }
}

export function isValidBrazilianTaxId(value: string): boolean {
  const digits = value.replace(/\D/g, '');
  if (!/^\d{11}$|^\d{14}$/.test(digits) || /^(\d)\1+$/.test(digits)) return false;
  if (digits.length === 11) {
    const calculate = (length: number) => {
      const sum = digits.slice(0, length).split('').reduce(
        (total, digit, index) => total + Number(digit) * (length + 1 - index),
        0
      );
      const rest = (sum * 10) % 11;
      return rest === 10 ? 0 : rest;
    };
    return calculate(9) === Number(digits[9]) && calculate(10) === Number(digits[10]);
  }
  const calculate = (length: number, weights: number[]) => {
    const sum = digits.slice(0, length).split('').reduce(
      (total, digit, index) => total + Number(digit) * weights[index % weights.length],
      0
    );
    const remainder = sum % 11;
    return remainder < 2 ? 0 : 11 - remainder;
  };
  return calculate(12, [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2]) === Number(digits[12]) &&
    calculate(13, [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2]) === Number(digits[13]);
}

function billingEnabled(env: BillingApiEnv): boolean {
  return env.BILLING_ENABLED === 'true';
}

function sameOrigin(request: Request): boolean {
  const origin = request.headers.get('Origin');
  return !origin || origin === 'https://localhost' || origin === 'capacitor://localhost' || origin === new URL(request.url).origin;
}

async function rateLimit(db: D1Database, uid: string, action: string): Promise<boolean> {
  const now = Date.now();
  await db.prepare(
    'INSERT INTO billing_rate_limits (user_id, action, requested_at) VALUES (?, ?, ?)'
  ).bind(uid, action, now).run();
  const row = await db.prepare(
    'SELECT COUNT(*) AS n FROM billing_rate_limits WHERE user_id = ? AND action = ? AND requested_at >= ?'
  ).bind(uid, action, now - 600_000).first() as { n?: number } | null;
  return (row?.n || 0) <= 10;
}

async function recordBillingAudit(
  db: D1Database,
  actor: Identity,
  action: string,
  targetType: string,
  targetId: string
): Promise<void> {
  await db.prepare(
    'INSERT INTO billing_audit (id, actor_uid, action, target_type, target_id, details_json, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)'
  ).bind(crypto.randomUUID(), actor.uid, action, targetType, targetId, '{}', Date.now()).run();
}

async function getAccess(db: D1Database, uid: string, enforcement: boolean, options: { email?: string | null; adminEmail?: string | null; grandfatherCutoff?: string | null } = {}): Promise<Record<string, unknown>> {
  if (!enforcement) return { allowed: true, kind: 'legacy_approved' };
  const registration = await db.prepare('SELECT created_at FROM billing_registrations WHERE user_id = ?').bind(uid).first<{ created_at: number }>().catch(() => null);
  const grandfatherKind = isGrandfathered({ email: options.email, adminEmail: options.adminEmail, registrationCreatedAt: registration?.created_at ? new Date(registration.created_at).toISOString() : null, cutoff: options.grandfatherCutoff });
  if (grandfatherKind) return { allowed: true, kind: grandfatherKind };
  const trial = await db.prepare(
    'SELECT id, plan_id AS planId, starts_at AS startsAt, ends_at AS endsAt, status FROM trial_enrollments WHERE user_id = ? ORDER BY created_at DESC LIMIT 1'
  ).bind(uid).first() as { id: string; planId: string; startsAt: number; endsAt: number; status: string } | null;
  const subscription = await db.prepare(
    'SELECT id, plan_id AS planId, status, ends_at AS endsAt FROM subscriptions WHERE user_id = ? ORDER BY created_at DESC LIMIT 1'
  ).bind(uid).first() as { id: string; planId: string; status: string; endsAt: number | null } | null;
  const now = Date.now();
  if (subscription?.status === 'active' && subscription.endsAt && subscription.endsAt <= now) {
    await db.prepare(
      `UPDATE subscriptions SET status = 'overdue', updated_at = ? WHERE id = ? AND status = 'active'`
    ).bind(now, subscription.id).run();
    subscription.status = 'overdue';
  }
  const graceRow = await db.prepare(
    "SELECT value FROM billing_settings WHERE key = 'grace_period_days'"
  ).first() as { value?: string } | null;
  const gracePeriodDays = Math.min(30, Math.max(0, Number(graceRow?.value) || 0));
  const plan = subscription ? await db.prepare(
    `SELECT max_professionals AS professionals, max_users AS users, max_patients AS patients
     FROM plans WHERE code = ? AND active = 1`
  ).bind(subscription.planId).first() : null;
  if (subscription?.status === 'active' && subscription.endsAt && subscription.endsAt > now) {
    return { allowed: true, kind: 'subscription', subscription, limits: plan };
  }
  if (subscription?.status === 'cancelled' && subscription.endsAt && subscription.endsAt > now) {
    return { allowed: true, kind: 'subscription', subscription, limits: plan };
  }
  if (subscription?.status === 'overdue' && subscription.endsAt &&
      subscription.endsAt + gracePeriodDays * DAY_MS > now) {
    return {
      allowed: true,
      kind: 'grace_period',
      subscription,
      gracePeriodDays,
      limits: plan,
    };
  }
  if (trial?.status === 'trial' && trial.endsAt > now) {
    const trialPlan = await db.prepare(
      `SELECT max_professionals AS professionals, max_users AS users, max_patients AS patients
       FROM plans WHERE code = ? AND active = 1`
    ).bind(trial.planId).first();
    return { allowed: true, kind: 'trial', trial, limits: trialPlan, daysRemaining: Math.ceil((trial.endsAt - now) / DAY_MS) };
  }
  if (trial?.status === 'trial' && trial.endsAt <= now) {
    await db.prepare(
      `UPDATE trial_enrollments SET status = 'expired' WHERE id = ? AND status = 'trial'`
    ).bind(trial.id).run();
  }
  return { allowed: false, kind: 'billing_required', trial, subscription };
}

async function catalog(db: D1Database): Promise<Response> {
  const result = await db.prepare(
    `SELECT p.code AS id, p.name, p.max_professionals AS professionals,
      p.max_users AS users, p.max_patients AS patients,
      pp.duration_months AS durationMonths, pp.price_cents AS priceCents, pp.currency
     FROM plans p LEFT JOIN plan_prices pp ON pp.plan_id = p.code AND pp.active = 1
     WHERE p.active = 1
     ORDER BY CASE p.code WHEN 'individual' THEN 1 WHEN 'professional' THEN 2
       WHEN 'clinic' THEN 3 WHEN 'municipal' THEN 4 ELSE 5 END, pp.duration_months`
  ).all();
  return reply({ success: true, plans: result.results || [] });
}

async function readOwnSubscription(db: D1Database, identity: Identity): Promise<Response> {
  const [subscription, payments, trial, access, registration] = await Promise.all([
    db.prepare(
      `SELECT id, plan_id AS planId, status, amount_cents AS amountCents, currency,
        duration_months AS durationMonths, starts_at AS startsAt, ends_at AS endsAt,
        next_payment_at AS nextPaymentAt, created_at AS createdAt, cancelled_at AS cancelledAt
       FROM subscriptions WHERE user_id = ? ORDER BY created_at DESC LIMIT 1`
    ).bind(identity.uid).first(),
    db.prepare(
      `SELECT id, subscription_id AS subscriptionId, amount_cents AS amountCents, currency,
        payment_method AS paymentMethod, status, paid_at AS paidAt, created_at AS createdAt
       FROM payments WHERE user_id = ? ORDER BY created_at DESC LIMIT 50`
    ).bind(identity.uid).all(),
    db.prepare(
      `SELECT id, plan_id AS planId, starts_at AS startsAt, ends_at AS endsAt, status
       FROM trial_enrollments WHERE user_id = ? ORDER BY created_at DESC LIMIT 1`
    ).bind(identity.uid).first(),
    getAccess(db, identity.uid, false),
    db.prepare(
      `SELECT display_name AS displayName, email, phone, tax_id AS document,
        contract_type AS contractType, organization, plan_id AS planId, created_at AS createdAt
       FROM billing_registrations WHERE user_id = ?`
    ).bind(identity.uid).first(),
  ]);
  return reply({
    success: true,
    subscription: subscription || null,
    trial: trial || null,
    payments: payments.results || [],
    access,
    registration: registration || null,
  });
}

async function registerAccount(

  request: Request,
  env: BillingApiEnv,
  identity: Identity
): Promise<Response> {
  const body = await parseBody(request);
  const displayName = typeof body?.displayName === 'string' ? body.displayName.trim() : '';
  const phone = typeof body?.phone === 'string' ? body.phone.trim() : '';
  const document = typeof body?.document === 'string' ? body.document.replace(/\D/g, '') : '';
  const normalizedPhone = phone.replace(/\D/g, '');
  const contractType = typeof body?.contractType === 'string' ? body.contractType : '';
  const organization = typeof body?.organization === 'string' ? body.organization.trim() : '';
  const planId = typeof body?.planId === 'string' ? body.planId : '';
  if (
    displayName.length < 2 || displayName.length > 120 ||
    phone.length < 8 || phone.length > 24 || normalizedPhone.length < 10 || normalizedPhone.length > 13 ||
    !['individual', 'organization', 'municipal'].includes(contractType) ||
    !OFFICIAL_PLANS.some((plan) => plan.id === planId) ||
    organization.length > 160 ||
    (document && !isValidBrazilianTaxId(document))
  ) return fail(400, 'Confira nome, telefone, tipo de contratação, documento e plano.');
  if (contractType !== 'individual' && !document) return fail(400, 'CPF/CNPJ é necessário para esta contratação.');
  if (!(await rateLimit(env.DB, identity.uid, 'registration'))) return fail(429, 'Muitas solicitações.');
  await env.DB.prepare(
    `INSERT INTO billing_registrations
       (user_id, email, display_name, phone, tax_id, contract_type, organization, plan_id, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(user_id) DO UPDATE SET email = excluded.email, display_name = excluded.display_name,
       phone = excluded.phone, tax_id = excluded.tax_id, contract_type = excluded.contract_type,
       organization = excluded.organization, plan_id = excluded.plan_id, updated_at = excluded.updated_at`
  ).bind(
    identity.uid, identity.email, displayName, phone, document || null,
    contractType, organization, planId, Date.now(), Date.now()
  ).run();
  await recordBillingAudit(env.DB, identity, 'BILLING_REGISTRATION_UPDATED', 'registration', identity.uid);
  return reply({ success: true });
}

async function startTrial(
  request: Request,
  env: BillingApiEnv,
  identity: Identity
): Promise<Response> {
  if (!billingEnabled(env)) return fail(503, 'A contratação está temporariamente indisponível.');
  const denied = await requireApproved(identity);
  if (denied) return denied;
  const registration = await env.DB.prepare(
    'SELECT user_id FROM billing_registrations WHERE user_id = ?'
  ).bind(identity.uid).first();
  if (!registration) return fail(409, 'Complete seu cadastro de contratação antes de iniciar o período gratuito.');
  const body = await parseBody(request);
  const planId = typeof body?.planId === 'string' ? body.planId : '';
  if (!OFFICIAL_PLANS.some((plan) => plan.id === planId)) return fail(400, 'Selecione um plano válido.');
  if (!(await rateLimit(env.DB, identity.uid, 'trial'))) return fail(429, 'Muitas solicitações.');
  const now = Date.now();
  const trialId = crypto.randomUUID();
  try {
    await env.DB.prepare(
      `INSERT INTO trial_enrollments (id, user_id, normalized_email, plan_id, starts_at, ends_at, status, created_at)
       VALUES (?, ?, ?, ?, ?, ?, 'trial', ?)`
    ).bind(trialId, identity.uid, identity.email, planId, now, getTrialEnd(now), now).run();
  } catch (error) {
    const text = error instanceof Error ? error.message : '';
    if (/unique|constraint/i.test(text)) return fail(409, 'O período gratuito já foi utilizado por esta conta ou e-mail.');
    throw error;
  }
  return reply({
    success: true,
    trial: { id: trialId, planId, startsAt: now, endsAt: getTrialEnd(now), status: 'trial' },
  }, 201);
}

export function isAllowedPlanCycle(planId: string, months: number): boolean {
  const plan = OFFICIAL_PLANS.find((item) => item.id === planId);
  return Boolean(plan?.cycles.includes(months as never));
}

async function createCheckout(
  request: Request,
  env: BillingApiEnv,
  identity: Identity,
  renewal = false
): Promise<Response> {
  if (!billingEnabled(env)) return fail(503, 'A contratação está temporariamente indisponível.');
  if (!['sandbox', 'production'].includes(env.MERCADOPAGO_MODE || '')) {
    return fail(503, 'O modo do Mercado Pago não está configurado.');
  }
  if (!env.MERCADOPAGO_ACCESS_TOKEN) return fail(503, 'A integração de pagamentos não está configurada.');
  const denied = await requireApproved(identity);
  if (denied) return denied;
  const registration = await env.DB.prepare(
    'SELECT user_id FROM billing_registrations WHERE user_id = ?'
  ).bind(identity.uid).first();
  if (!registration) return fail(409, 'Complete seu cadastro antes de contratar um plano.');
  const body = await parseBody(request);
  const planId = typeof body?.planId === 'string' ? body.planId : '';
  const months = Number(body?.durationMonths);
  if (body?.consent !== true) return fail(400, 'É necessário autorizar expressamente a cobrança recorrente.');
  if (!isAllowedPlanCycle(planId, months)) return fail(400, 'Plano ou ciclo inválido.');
  if (!(await rateLimit(env.DB, identity.uid, renewal ? 'renewal' : 'checkout'))) return fail(429, 'Muitas solicitações.');
  const price = await env.DB.prepare(
    `SELECT pp.price_cents, pp.currency, pp.duration_months FROM plan_prices pp
     JOIN plans p ON p.code = pp.plan_id
     WHERE pp.plan_id = ? AND pp.duration_months = ? AND pp.active = 1 AND p.active = 1`
  ).bind(planId, months).first() as CatalogPrice | null;
  if (!price || planId === 'municipal') return fail(400, 'O plano Municipal exige proposta comercial aprovada.');
  const existing = await env.DB.prepare(
    `SELECT id FROM subscriptions WHERE user_id = ?
     AND status IN ('pending', 'payment_pending', 'active', 'overdue') LIMIT 1`
  ).bind(identity.uid).first();
  if (existing) return fail(409, 'Já existe uma contratação em andamento ou ativa.');

  const now = Date.now();
  const id = crypto.randomUUID();
  const externalReference = `${identity.uid}.${planId}.${id}`;
  const amountText = (price.price_cents / 100).toFixed(2);
  const consentText = `Autorizo assinatura recorrente do plano ${planId} por R$ ${amountText} a cada ${months} meses.`;
  await env.DB.prepare(
    `INSERT INTO subscriptions (id, user_id, plan_id, status, amount_cents, currency,
      duration_months, external_reference, consented_at, consent_text, created_at, updated_at)
     VALUES (?, ?, ?, 'pending', ?, ?, ?, ?, ?, ?, ?, ?)`
  ).bind(id, identity.uid, planId, price.price_cents, price.currency, months,
    externalReference, now, consentText, now, now).run();

  const origin = new URL(request.url).origin;
  const response = await fetch(`${MP_API}/preapproval`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${env.MERCADOPAGO_ACCESS_TOKEN}`,
      'Content-Type': 'application/json',
      'X-Idempotency-Key': id,
    },
    body: JSON.stringify({
      reason: `Saluve - plano ${planId}`,
      external_reference: externalReference,
      payer_email: env.MERCADOPAGO_MODE === 'sandbox' && env.MERCADOPAGO_TEST_PAYER_EMAIL ? env.MERCADOPAGO_TEST_PAYER_EMAIL : identity.email,
      back_url: `${origin}/?billing=return`, notification_url: `${origin}/api/mercadopago/webhook`,
      auto_recurring: {
        frequency: months,
        frequency_type: 'months',
        transaction_amount: price.price_cents / 100,
        currency_id: price.currency,
      },
      status: 'pending',
    }),
  });
  if (!response.ok) {
    await env.DB.prepare(
      `UPDATE subscriptions SET status = 'expired', updated_at = ? WHERE id = ?`
    ).bind(Date.now(), id).run();
    console.error('Mercado Pago preapproval failed', response.status, (await response.text()).slice(0, 500)); return fail(502, 'O Mercado Pago não iniciou a autorização. Nenhum acesso foi liberado.');
  }
  const preapproval = await response.json() as {
    id?: string;
    init_point?: string;
    sandbox_init_point?: string;
  };
  const url = env.MERCADOPAGO_MODE === 'sandbox'
    ? preapproval.sandbox_init_point || preapproval.init_point
    : preapproval.init_point;
  if (!preapproval.id || !url) {
    await env.DB.prepare(
      `UPDATE subscriptions SET status = 'expired', updated_at = ? WHERE id = ?`
    ).bind(Date.now(), id).run();
    return fail(502, 'O Mercado Pago não retornou o checkout esperado.');
  }
  await env.DB.prepare(
    'UPDATE subscriptions SET mp_preapproval_id = ?, checkout_url = ?, updated_at = ? WHERE id = ?'
  ).bind(preapproval.id, url, Date.now(), id).run();
  await recordBillingAudit(env.DB, identity, renewal ? 'SUBSCRIPTION_RENEWAL_REQUESTED' : 'SUBSCRIPTION_CHECKOUT_CREATED', 'subscription', id);
  return reply({ success: true, subscriptionId: id, checkoutUrl: url }, 201);
}

async function cancelSubscription(
  env: BillingApiEnv,
  identity: Identity
): Promise<Response> {
  if (!billingEnabled(env) || !env.MERCADOPAGO_ACCESS_TOKEN) return fail(503, 'Cancelamento indisponível.');
  const row = await env.DB.prepare(
    `SELECT id, mp_preapproval_id FROM subscriptions WHERE user_id = ?
     AND status IN ('pending', 'payment_pending', 'active', 'overdue') ORDER BY created_at DESC LIMIT 1`
  ).bind(identity.uid).first() as { id: string; mp_preapproval_id?: string } | null;
  if (!row) return fail(404, 'Não há assinatura cancelável.');
  if (row.mp_preapproval_id) {
    const provider = await fetch(`${MP_API}/preapproval/${encodeURIComponent(row.mp_preapproval_id)}`, {
      method: 'PUT',
      headers: { Authorization: `Bearer ${env.MERCADOPAGO_ACCESS_TOKEN}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: 'cancelled' }),
    });
    if (!provider.ok) return fail(502, 'O Mercado Pago não confirmou o cancelamento.');
  }
  const now = Date.now();
  await env.DB.prepare(
    `UPDATE subscriptions SET status = 'cancelled', cancelled_at = ?, updated_at = ? WHERE id = ? AND user_id = ?`
  ).bind(now, now, row.id, identity.uid).run();
  await recordBillingAudit(env.DB, identity, 'SUBSCRIPTION_CANCELLED', 'subscription', row.id);
  return reply({ success: true, status: 'cancelled', effectiveAt: now });
}

async function changePlan(
  request: Request,
  env: BillingApiEnv,
  identity: Identity
): Promise<Response> {
  if (!billingEnabled(env) || !env.MERCADOPAGO_ACCESS_TOKEN) return fail(503, 'A mudança de plano está temporariamente indisponível.');
  const denied = await requireApproved(identity);
  if (denied) return denied;
  const body = await parseBody(request);
  const planId = typeof body?.planId === 'string' ? body.planId : '';
  const durationMonths = Number(body?.durationMonths);
  if (body?.consent !== true || !isAllowedPlanCycle(planId, durationMonths) || planId === 'municipal') {
    return fail(400, 'Plano, ciclo ou consentimento inválido.');
  }
  if (!(await rateLimit(env.DB, identity.uid, 'change_plan'))) return fail(429, 'Muitas solicitações.');
  const price = await env.DB.prepare(
    `SELECT pp.price_cents, pp.currency FROM plan_prices pp
     JOIN plans p ON p.code = pp.plan_id
     WHERE pp.plan_id = ? AND pp.duration_months = ? AND pp.active = 1 AND p.active = 1`
  ).bind(planId, durationMonths).first() as { price_cents: number; currency: string } | null;
  if (!price) return fail(400, 'O preço desse plano/ciclo não está disponível.');
  const subscription = await env.DB.prepare(
    `SELECT id, mp_preapproval_id FROM subscriptions
     WHERE user_id = ? AND status = 'active' AND ends_at > ? ORDER BY created_at DESC LIMIT 1`
  ).bind(identity.uid, Date.now()).first() as { id: string; mp_preapproval_id?: string } | null;
  if (!subscription?.mp_preapproval_id) return fail(409, 'Não há assinatura ativa para mudar de plano.');

  const now = Date.now();
  const changeId = crypto.randomUUID();
  const consentText = `Autorizo a mudança para o plano ${planId}, por R$ ${(price.price_cents / 100).toFixed(2)} a cada ${durationMonths} meses.`;
  await env.DB.prepare(
    `INSERT INTO subscription_changes
      (id, subscription_id, user_id, plan_id, amount_cents, duration_months,
       consented_at, consent_text, status, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'pending', ?, ?)`
  ).bind(changeId, subscription.id, identity.uid, planId, price.price_cents, durationMonths,
    now, consentText, now, now).run();

  const provider = await fetch(`${MP_API}/preapproval/${encodeURIComponent(subscription.mp_preapproval_id)}`, {
    method: 'PUT',
    headers: { Authorization: `Bearer ${env.MERCADOPAGO_ACCESS_TOKEN}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      auto_recurring: {
        frequency: durationMonths,
        frequency_type: 'months',
        transaction_amount: price.price_cents / 100,
        currency_id: price.currency,
      },
    }),
  });
  if (!provider.ok) {
    await env.DB.prepare(
      `UPDATE subscription_changes SET status = 'rejected', updated_at = ? WHERE id = ?`
    ).bind(Date.now(), changeId).run();
    await recordBillingAudit(env.DB, identity, 'SUBSCRIPTION_CHANGE_REJECTED', 'subscription', subscription.id);
    return fail(502, 'O Mercado Pago não confirmou a mudança. O plano atual foi preservado.');
  }
  await recordBillingAudit(env.DB, identity, 'SUBSCRIPTION_CHANGE_REQUESTED', 'subscription', subscription.id);
  return reply({ success: true, status: 'pending_confirmation', message: 'A mudança será efetivada após a confirmação do Mercado Pago.' }, 202);
}

async function requestMunicipalProposal(
  request: Request,
  env: BillingApiEnv,
  identity: Identity
): Promise<Response> {
  if (request.method === 'GET') {
    const result = await env.DB.prepare(
      `SELECT id, organization_name AS organizationName, requested_terms_json AS requestedTerms,
        status, created_at AS createdAt, updated_at AS updatedAt
       FROM municipal_proposal_requests WHERE user_id = ? ORDER BY created_at DESC LIMIT 20`
    ).bind(identity.uid).all();
    const proposals = await env.DB.prepare(
      `SELECT id, organization_name AS organizationName, terms_json AS terms,
        amount_cents AS amountCents, currency, duration_months AS durationMonths,
        status, expires_at AS expiresAt
       FROM municipal_proposals WHERE user_id = ? ORDER BY created_at DESC LIMIT 20`
    ).bind(identity.uid).all();
    return reply({ success: true, requests: result.results || [], proposals: proposals.results || [] });
  }
  if (request.method !== 'POST') return fail(405, 'Método não permitido.');
  const body = await parseBody(request);
  const organization = typeof body?.organizationName === 'string' ? body.organizationName.trim() : '';
  const terms = body?.terms && typeof body.terms === 'object' && !Array.isArray(body.terms)
    ? body.terms as Record<string, unknown>
    : null;
  if (organization.length < 2 || organization.length > 160 || !terms) return fail(400, 'Informe o município/instituição e as condições solicitadas.');
  if (!(await rateLimit(env.DB, identity.uid, 'municipal_proposal'))) return fail(429, 'Muitas solicitações.');
  const now = Date.now();
  const id = crypto.randomUUID();
  await env.DB.prepare(
    `INSERT INTO municipal_proposal_requests
      (id, user_id, organization_name, requested_terms_json, status, created_at, updated_at)
     VALUES (?, ?, ?, ?, 'pending', ?, ?)`
  ).bind(id, identity.uid, organization, JSON.stringify(terms), now, now).run();
  await recordBillingAudit(env.DB, identity, 'MUNICIPAL_PROPOSAL_REQUESTED', 'organization', id);
  return reply({ success: true, id }, 201);
}

async function acceptMunicipalProposal(
  request: Request,
  env: BillingApiEnv,
  identity: Identity,
  proposalId: string
): Promise<Response> {
  if (!billingEnabled(env) || !env.MERCADOPAGO_ACCESS_TOKEN ||
      !['sandbox', 'production'].includes(env.MERCADOPAGO_MODE || '')) {
    return fail(503, 'A contratação da proposta está temporariamente indisponível.');
  }
  const denied = await requireApproved(identity);
  if (denied) return denied;
  const body = await parseBody(request);
  if (body?.consent !== true) return fail(400, 'Autorize expressamente o valor e a frequência da proposta.');
  const proposal = await env.DB.prepare(
    `SELECT id, organization_name, amount_cents, currency, duration_months, status, expires_at AS expiresAt
     FROM municipal_proposals WHERE id = ? AND user_id = ?`
  ).bind(proposalId, identity.uid).first() as {
    id: string; organization_name: string; amount_cents: number; currency: string;
    duration_months: number; mp_preapproval_id?: string; status: string; expiresAt: number | null;
  } | null;
  if (!proposal || proposal.status !== 'offered' ||
      (proposal.expiresAt !== null && proposal.expiresAt <= Date.now())) {
    return fail(404, 'A proposta não está disponível para contratação.');
  }
  if (![3, 6].includes(proposal.duration_months)) {
    return fail(409, 'Este ciclo municipal ainda precisa ser habilitado na configuração de cobrança.');
  }
  if (!(await rateLimit(env.DB, identity.uid, 'municipal_checkout'))) return fail(429, 'Muitas solicitações.');
  const existing = await env.DB.prepare(
    `SELECT id FROM subscriptions WHERE user_id = ?
     AND status IN ('pending', 'payment_pending', 'active', 'overdue') LIMIT 1`
  ).bind(identity.uid).first();
  if (existing) return fail(409, 'Já existe uma contratação em andamento ou ativa.');

  const now = Date.now();
  const id = crypto.randomUUID();
  const externalReference = `${identity.uid}.municipal.${proposal.id}.${id}`;
  const consentText = `Autorizo a proposta Municipal ${proposal.id} para ${proposal.organization_name}, por R$ ${(proposal.amount_cents / 100).toFixed(2)} a cada ${proposal.duration_months} meses.`;
  await env.DB.prepare(
    `INSERT INTO subscriptions (id, user_id, plan_id, status, amount_cents, currency,
      duration_months, external_reference, consented_at, consent_text, created_at, updated_at)
     VALUES (?, ?, 'municipal', 'pending', ?, ?, ?, ?, ?, ?, ?, ?)`
  ).bind(id, identity.uid, proposal.amount_cents, proposal.currency, proposal.duration_months,
    externalReference, now, consentText, now, now).run();
  const origin = new URL(request.url).origin;
  const provider = await fetch(`${MP_API}/preapproval`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${env.MERCADOPAGO_ACCESS_TOKEN}`,
      'Content-Type': 'application/json',
      'X-Idempotency-Key': id,
    },
    body: JSON.stringify({
      reason: `Saluve - proposta Municipal ${proposal.organization_name}`,
      external_reference: externalReference,
      payer_email: env.MERCADOPAGO_MODE === 'sandbox' && env.MERCADOPAGO_TEST_PAYER_EMAIL ? env.MERCADOPAGO_TEST_PAYER_EMAIL : identity.email,
      back_url: `${origin}/?billing=return`, notification_url: `${origin}/api/mercadopago/webhook`,
      auto_recurring: {
        frequency: proposal.duration_months,
        frequency_type: 'months',
        transaction_amount: proposal.amount_cents / 100,
        currency_id: proposal.currency,
      },
      status: 'pending',
    }),
  });
  if (!provider.ok) {
    await env.DB.prepare(
      `UPDATE subscriptions SET status = 'expired', updated_at = ? WHERE id = ?`
    ).bind(Date.now(), id).run();
    return fail(502, 'O Mercado Pago não iniciou a autorização; nenhum acesso foi liberado.');
  }
  const result = await provider.json() as { id?: string; init_point?: string; sandbox_init_point?: string };
  const checkoutUrl = env.MERCADOPAGO_MODE === 'sandbox'
    ? result.sandbox_init_point || result.init_point
    : result.init_point;
  if (!result.id || !checkoutUrl) {
    await env.DB.prepare(
      `UPDATE subscriptions SET status = 'expired', updated_at = ? WHERE id = ?`
    ).bind(Date.now(), id).run();
    return fail(502, 'O checkout da proposta não retornou uma autorização válida.');
  }
  await env.DB.batch([
    env.DB.prepare(
      'UPDATE subscriptions SET mp_preapproval_id = ?, checkout_url = ?, updated_at = ? WHERE id = ?'
    ).bind(result.id, checkoutUrl, Date.now(), id),
    env.DB.prepare(
      `UPDATE municipal_proposals SET status = 'accepted', updated_at = ? WHERE id = ? AND user_id = ?`
    ).bind(Date.now(), proposal.id, identity.uid),
  ]);
  await recordBillingAudit(env.DB, identity, 'MUNICIPAL_PROPOSAL_ACCEPTED', 'proposal', proposal.id);
  return reply({ success: true, checkoutUrl }, 201);
}

async function hmacHex(secret: string, message: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    'raw', new TextEncoder().encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']
  );
  const signature = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(message));
  return [...new Uint8Array(signature)].map((byte) => byte.toString(16).padStart(2, '0')).join('');
}

export async function verifyMpWebhookSignature(
  secret: string,
  signatureHeader: string | null,
  requestId: string | null,
  resourceId: string
): Promise<boolean> {
  if (!signatureHeader || !requestId || !resourceId) return false;
  const signature = Object.fromEntries(signatureHeader.split(',').map((entry) => {
    const [name, ...value] = entry.trim().split('=');
    return [name, value.join('=')];
  }));
  if (!signature.ts || !signature.v1 || !/^\d+$/.test(signature.ts)) return false;
  const time = Number(signature.ts);
  const timeMs = time < 1_000_000_000_000 ? time * 1000 : time;
  if (Math.abs(Date.now() - timeMs) > 5 * 60 * 1000) return false;
  const manifest = `id:${resourceId};request-id:${requestId};ts:${signature.ts};`;
  return signatureEquals(await hmacHex(secret, manifest), signature.v1.toLowerCase());
}

async function processMpWebhook(request: Request, env: BillingApiEnv): Promise<Response> {
  if (!env.MERCADOPAGO_WEBHOOK_SECRET || !env.MERCADOPAGO_ACCESS_TOKEN) {
    return fail(503, 'Webhook pendente de configuração segura no Worker.');
  }
  const body = await parseBody(request);
  if (!body) return fail(400, 'Notificação inválida.');
  const url = new URL(request.url);
  const data = body.data as { id?: unknown } | undefined;
  const resourceId = String(data?.id || url.searchParams.get('data.id') || '');
  const requestId = request.headers.get('x-request-id');
  if (!await verifyMpWebhookSignature(
    env.MERCADOPAGO_WEBHOOK_SECRET, request.headers.get('x-signature'), requestId, resourceId
  )) return fail(401, 'Assinatura da notificação inválida.');
  const type = typeof body.type === 'string' ? body.type : url.searchParams.get('type') || 'unknown';
  const eventId = `${type}:${resourceId}`;
  const inserted = await env.DB.prepare(
    `INSERT OR IGNORE INTO webhook_events
      (id, source, event_type, resource_id, request_id, received_at, status)
     VALUES (?, 'mercadopago', ?, ?, ?, ?, 'received')`
  ).bind(eventId, type, resourceId, requestId, Date.now()).run();
  if (!inserted.meta?.changes) {
    const event = await env.DB.prepare('SELECT status FROM webhook_events WHERE id = ?')
      .bind(eventId).first() as { status?: string } | null;
    if (event?.status === 'processed') return reply({ success: true, duplicate: true });
  }
  try {
    if (type === 'payment') await reconcilePayment(env, resourceId);
    else if (type === 'subscription_preapproval') await reconcilePreapproval(env, resourceId);
    else throw new Error('unsupported_event');
    await env.DB.prepare(
      `UPDATE webhook_events SET status = 'processed', processed_at = ?, error_code = NULL WHERE id = ?`
    ).bind(Date.now(), eventId).run();
    return reply({ success: true });
  } catch {
    await env.DB.prepare(
      `UPDATE webhook_events SET status = 'failed', attempts = attempts + 1, error_code = 'verification_failed' WHERE id = ?`
    ).bind(eventId).run();
    return fail(502, 'Não foi possível validar a notificação com o estado atual do Mercado Pago.');
  }
}

async function reconcilePreapproval(env: BillingApiEnv, preapprovalId: string): Promise<void> {
  const response = await fetch(`${MP_API}/preapproval/${encodeURIComponent(preapprovalId)}`, {
    headers: { Authorization: `Bearer ${env.MERCADOPAGO_ACCESS_TOKEN}` },
  });
  if (!response.ok) throw new Error('provider_lookup_failed');
  const remote = await response.json() as {
    id?: string; status?: string; external_reference?: string;
    auto_recurring?: { frequency?: number; frequency_type?: string; transaction_amount?: number; currency_id?: string };
  };
  const sub = await env.DB.prepare(
    `SELECT id, amount_cents, currency, duration_months FROM subscriptions
     WHERE mp_preapproval_id = ? AND external_reference = ?`
  ).bind(preapprovalId, remote.external_reference || '').first() as {
    id: string; amount_cents: number; currency: string; duration_months: number; mp_preapproval_id?: string;
  } | null;
  if (!sub || remote.id !== preapprovalId) throw new Error('subscription_mismatch');
  const remoteAmount = Math.round((remote.auto_recurring?.transaction_amount || 0) * 100);
  const pendingChange = await env.DB.prepare(
    `SELECT id, plan_id, amount_cents, duration_months
     FROM subscription_changes WHERE subscription_id = ? AND status = 'pending'
     ORDER BY created_at DESC LIMIT 1`
  ).bind(sub.id).first() as {
    id: string; plan_id: string; amount_cents: number; duration_months: number; mp_preapproval_id?: string;
  } | null;
  const changeConfirmed = Boolean(pendingChange &&
    remoteAmount === pendingChange.amount_cents &&
    remote.auto_recurring?.currency_id === sub.currency &&
    remote.auto_recurring?.frequency === pendingChange.duration_months &&
    remote.auto_recurring?.frequency_type === 'months');
  const currentTermsMatch = remoteAmount === sub.amount_cents &&
    remote.auto_recurring?.currency_id === sub.currency &&
    remote.auto_recurring?.frequency === sub.duration_months &&
    remote.auto_recurring?.frequency_type === 'months';
  if (!currentTermsMatch && !changeConfirmed) throw new Error('terms_mismatch');
  if (changeConfirmed && pendingChange) {
    const now = Date.now();
    await env.DB.batch([
      env.DB.prepare(
        `UPDATE subscriptions SET plan_id = ?, amount_cents = ?, duration_months = ?, consented_at = ?,
          consent_text = (SELECT consent_text FROM subscription_changes WHERE id = ?), updated_at = ?
         WHERE id = ?`
      ).bind(pendingChange.plan_id, pendingChange.amount_cents, pendingChange.duration_months, now,
        pendingChange.id, now, sub.id),
      env.DB.prepare(
        `UPDATE subscription_changes SET status = 'accepted', updated_at = ? WHERE id = ?`
      ).bind(now, pendingChange.id),
    ]);
  }
  const status = remote.status === 'cancelled' ? 'cancelled'
    : remote.status === 'paused' ? 'overdue'
      : remote.status === 'authorized' ? 'payment_pending' : 'pending';
  await env.DB.prepare(
    'UPDATE subscriptions SET status = CASE WHEN status = ? AND ? = ? THEN status ELSE ? END, updated_at = ? WHERE id = ?'
  )
    .bind('active', status, 'payment_pending', status, Date.now(), sub.id);
}

async function reconcilePayment(env: BillingApiEnv, paymentId: string, expectedPreapprovalId?: string, expectedExternalReference?: string): Promise<void> {
  const response = await fetch(`${MP_API}/v1/payments/${encodeURIComponent(paymentId)}`, {
    headers: { Authorization: `Bearer ${env.MERCADOPAGO_ACCESS_TOKEN}` },
  });
  if (!response.ok) throw new Error('provider_lookup_failed');
  const remote = await response.json() as {
    id?: string | number; status?: string; transaction_amount?: number; currency_id?: string;
    external_reference?: string; preapproval_id?: string; payment_type_id?: string; date_approved?: string;
  };
  const externalReference = remote.external_reference || expectedExternalReference;
  if (String(remote.id) !== paymentId || !externalReference ||
      (remote.external_reference && expectedExternalReference && remote.external_reference !== expectedExternalReference)) {
    throw new Error('payment_identity_mismatch');
  }
  const sub = await env.DB.prepare(
    `SELECT id, user_id, plan_id, amount_cents, currency, duration_months, mp_preapproval_id
     FROM subscriptions WHERE external_reference = ?`
  ).bind(externalReference).first() as {
    id: string; user_id: string; plan_id: string; amount_cents: number; currency: string; duration_months: number; mp_preapproval_id?: string;
  } | null;
  if (!sub || (remote.preapproval_id && String(remote.preapproval_id) !== String(sub.mp_preapproval_id || '')) || (expectedPreapprovalId && expectedPreapprovalId !== String(sub.mp_preapproval_id || '')) || Math.round((remote.transaction_amount || 0) * 100) !== sub.amount_cents ||
      remote.currency_id !== sub.currency) throw new Error('payment_terms_mismatch');
  const state = remote.status === 'approved' ? 'approved'
    : remote.status === 'rejected' ? 'rejected'
      : remote.status === 'refunded' ? 'refunded'
        : remote.status === 'charged_back' ? 'chargeback' : 'pending';
  const approvedAt = remote.date_approved ? Date.parse(remote.date_approved) : null;
  await env.DB.prepare(
    `INSERT INTO payments (id, user_id, subscription_id, mp_payment_id, amount_cents, currency,
      payment_method, status, paid_at, created_at, external_reference)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(mp_payment_id) DO UPDATE SET status = excluded.status,
       paid_at = COALESCE(excluded.paid_at, payments.paid_at)`
  ).bind(
    crypto.randomUUID(), sub.user_id, sub.id, paymentId, sub.amount_cents, sub.currency,
    remote.payment_type_id || 'unknown', state, approvedAt, Date.now(), remote.external_reference
  ).run();
  if (state === 'approved') {
    const now = approvedAt || Date.now();
    const end = new Date(now);
    end.setUTCMonth(end.getUTCMonth() + sub.duration_months);
    await env.DB.prepare(
      `UPDATE subscriptions SET status = 'active', starts_at = COALESCE(starts_at, ?),
        ends_at = ?, next_payment_at = ?, updated_at = ? WHERE id = ?`
    ).bind(now, end.getTime(), end.getTime(), Date.now(), sub.id).run();
  } else if (state === 'refunded' || state === 'chargeback') {
    await env.DB.prepare(
      `UPDATE subscriptions SET status = ?, updated_at = ? WHERE id = ?`
    ).bind(state === 'refunded' ? 'refunded' : 'suspended', Date.now(), sub.id).run();
  } else if (state === 'rejected') {
    await env.DB.prepare(
      `UPDATE subscriptions SET status = 'payment_pending', updated_at = ? WHERE id = ? AND status != 'active'`
    ).bind(Date.now(), sub.id).run();
  }
  await env.DB.prepare(
    `INSERT INTO billing_audit
      (id, actor_uid, action, target_type, target_id, details_json, created_at)
     VALUES (?, 'mercadopago', 'PAYMENT_STATUS_UPDATED', 'payment', ?, ?, ?)`
  ).bind(crypto.randomUUID(), paymentId, JSON.stringify({ status: state }), Date.now()).run();
}

async function adminOverview(env: BillingApiEnv): Promise<Response> {
  const [users, subscriptions, payments, proposals, requests, audit] = await Promise.all([
    env.DB.prepare('SELECT * FROM billing_registrations ORDER BY created_at DESC LIMIT 500').all(),
    env.DB.prepare('SELECT * FROM subscriptions ORDER BY created_at DESC LIMIT 500').all(),
    env.DB.prepare('SELECT * FROM payments ORDER BY created_at DESC LIMIT 500').all(),
    env.DB.prepare('SELECT * FROM municipal_proposals ORDER BY created_at DESC LIMIT 500').all(),
    env.DB.prepare('SELECT * FROM municipal_proposal_requests ORDER BY created_at DESC LIMIT 500').all(),
    env.DB.prepare('SELECT * FROM billing_audit ORDER BY created_at DESC LIMIT 500').all(),
  ]);
  return reply({
    success: true,
    users: users.results || [],
    subscriptions: subscriptions.results || [],
    payments: payments.results || [],
    proposals: proposals.results || [],
    proposalRequests: requests.results || [],
    audit: audit.results || [],
  });
}

async function adminUpdatePlan(
  request: Request,
  env: BillingApiEnv,
  identity: Identity
): Promise<Response> {
  const body = await parseBody(request);
  const planId = typeof body?.planId === 'string' ? body.planId : '';
  const name = typeof body?.name === 'string' ? body.name : '';
  const price = Number(body?.priceCents);
  const months = Number(body?.durationMonths);
  const professionals = body?.professionals === null ? null : Number(body?.professionals);
  const users = body?.users === null ? null : Number(body?.users);
  const patients = body?.patients === null ? null : Number(body?.patients);
  if (planId === 'municipal' || !OFFICIAL_PLANS.some((plan) => plan.id === planId) ||
      name !== OFFICIAL_PLANS.find((plan) => plan.id === planId)?.name ||
      !isAllowedPlanCycle(planId, months) || !Number.isInteger(price) || price <= 0 ||
      price > 100_000_000 ||
      !Number.isInteger(professionals) && professionals !== null ||
      !Number.isInteger(users) && users !== null ||
      !Number.isInteger(patients) && patients !== null ||
      (professionals !== null && (professionals < 1 || professionals > 1000)) ||
      (users !== null && (users < 1 || users > 5000)) ||
      (patients !== null && (patients < 1 || patients > 100_000))) {
    return fail(400, 'Configuração de plano inválida.');
  }
  const time = Date.now();
  await env.DB.batch([
    env.DB.prepare(
      'UPDATE plans SET max_professionals = ?, max_users = ?, max_patients = ? WHERE code = ?'
    ).bind(professionals, users, patients, planId),
    env.DB.prepare(
      `INSERT INTO plan_prices (plan_id, duration_months, price_cents, currency, active, updated_at, updated_by)
       VALUES (?, ?, ?, 'BRL', 1, ?, ?)
       ON CONFLICT(plan_id, duration_months) DO UPDATE SET price_cents = excluded.price_cents,
       active = 1, updated_at = excluded.updated_at, updated_by = excluded.updated_by`
    ).bind(planId, months, price, time, identity.uid),
    env.DB.prepare(
      'INSERT INTO billing_audit (id, actor_uid, action, target_type, target_id, details_json, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)'
    ).bind(crypto.randomUUID(), identity.uid, 'PLAN_TERMS_UPDATED', 'plan', planId,
      JSON.stringify({ priceCents: price, durationMonths: months, professionals, users, patients }), time),
  ]);
  return reply({ success: true });
}

async function adminSetApproval(
  request: Request,
  env: BillingApiEnv,
  identity: Identity,
  uid: string
): Promise<Response> {
  const body = await parseBody(request);
  const status = body?.status;
  if (!['approved', 'rejected', 'suspended', 'pending'].includes(String(status))) return fail(400, 'Status de aprovação inválido.');
  const profileUrl = `https://firestore.googleapis.com/v1/projects/${PROJECT}/databases/${DATABASE}/documents/users/${encodeURIComponent(uid)}`;
  const timestamp = new Date().toISOString();
  const response = await fetch(`${profileUrl}?updateMask.fieldPaths=status&updateMask.fieldPaths=approvedAt&updateMask.fieldPaths=updatedAt`, {
    method: 'PATCH',
    headers: { Authorization: `Bearer ${identity.token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      fields: {
        status: { stringValue: status },
        approvedAt: status === 'approved' ? { timestampValue: timestamp } : { nullValue: null },
        updatedAt: { timestampValue: timestamp },
      },
    }),
  });
  if (!response.ok) return fail(502, 'Não foi possível registrar a aprovação no Firestore.');
  await env.DB.prepare(
    'UPDATE billing_registrations SET status = ?, updated_at = ? WHERE user_id = ?'
  ).bind(status, Date.now(), uid).run();
  await recordBillingAudit(env.DB, identity, `USER_${String(status).toUpperCase()}`, 'user', uid);
  return reply({ success: true });
}

async function adminProposal(
  request: Request,
  env: BillingApiEnv,
  identity: Identity,
  proposalId?: string
): Promise<Response> {
  if (request.method === 'GET') {
    const result = await env.DB.prepare(
      'SELECT * FROM municipal_proposals ORDER BY created_at DESC LIMIT 500'
    ).all();
    return reply({ success: true, proposals: result.results || [] });
  }
  if (request.method === 'DELETE' && proposalId) {
    const now = Date.now();
    await env.DB.prepare(
      `UPDATE municipal_proposals SET status = 'cancelled', updated_at = ? WHERE id = ?`
    ).bind(now, proposalId).run();
    await recordBillingAudit(env.DB, identity, 'MUNICIPAL_PROPOSAL_DELETE', 'proposal', proposalId);
    return reply({ success: true });
  }
  const body = await parseBody(request);
  if (!body) return fail(400, 'Proposta inválida.');
  const uid = typeof body.userId === 'string' ? body.userId : '';
  const organization = typeof body.organizationName === 'string' ? body.organizationName.trim() : '';
  const amount = Number(body.amountCents);
  const months = Number(body.durationMonths);
  const terms = body.terms && typeof body.terms === 'object' ? body.terms : {};
  if (!uid || organization.length < 2 || organization.length > 160 ||
      !Number.isSafeInteger(amount) || amount <= 0 || ![3, 6, 12].includes(months)) {
    return fail(400, 'Informe organização, valor, ciclo e usuário válidos.');
  }
  if (amount > 100_000_000 || !await env.DB.prepare(
    'SELECT user_id FROM billing_registrations WHERE user_id = ?'
  ).bind(uid).first()) return fail(400, 'A conta deve estar cadastrada e o valor deve ser válido.');
  for (const key of ['professionals', 'units', 'users', 'patients']) {
    const value = (terms as Record<string, unknown>)[key];
    if (value !== undefined && value !== null &&
        (!Number.isSafeInteger(value) || Number(value) < 1 || Number(value) > 100_000)) {
      return fail(400, 'As condições negociadas devem ser limites inteiros positivos.');
    }
  }
  const id = proposalId || crypto.randomUUID();
  const status = body.status === 'offered' ? 'offered' : 'draft';
  const now = Date.now();
  await env.DB.prepare(
      `INSERT INTO municipal_proposals
        (id, user_id, organization_name, terms_json, amount_cents, currency, duration_months,
         status, created_by, created_at, updated_at, expires_at)
       VALUES (?, ?, ?, ?, ?, 'BRL', ?, ?, ?, ?, ?, ?)
       ON CONFLICT(id) DO UPDATE SET organization_name = excluded.organization_name,
         terms_json = excluded.terms_json, amount_cents = excluded.amount_cents,
         duration_months = excluded.duration_months, status = excluded.status,
         updated_at = excluded.updated_at, expires_at = excluded.expires_at`
    ).bind(
      id, uid, organization, JSON.stringify(terms), amount, months, status, identity.uid,
      now, now, Number(body.expiresAt) || null
    ).run();
  if (proposalId) {
    await env.DB.prepare(
      `UPDATE municipal_proposal_requests SET status = 'offered', updated_at = ?
       WHERE user_id = ? AND organization_name = ? AND status = 'pending'`
    ).bind(now, uid, organization).run();
  }
  await recordBillingAudit(env.DB, identity, `MUNICIPAL_PROPOSAL_${request.method}`, 'proposal', id);
  return reply({ success: true, id }, request.method === 'POST' && !proposalId ? 201 : 200);
}

async function adminUpdateSettings(
  request: Request,
  env: BillingApiEnv,
  identity: Identity
): Promise<Response> {
  const body = await parseBody(request);
  const gracePeriodDays = Number(body?.gracePeriodDays);
  if (!Number.isInteger(gracePeriodDays) || gracePeriodDays < 0 || gracePeriodDays > 30) {
    return fail(400, 'A tolerância deve ser um número inteiro entre 0 e 30 dias.');
  }
  const now = Date.now();
  await env.DB.prepare(
    `INSERT INTO billing_settings (key, value, updated_at, updated_by)
     VALUES ('grace_period_days', ?, ?, ?)
     ON CONFLICT(key) DO UPDATE SET value = excluded.value,
       updated_at = excluded.updated_at, updated_by = excluded.updated_by`
  ).bind(String(gracePeriodDays), now, identity.uid).run();
  await recordBillingAudit(env.DB, identity, 'BILLING_GRACE_PERIOD_UPDATED', 'setting', 'grace_period_days');
  return reply({ success: true, gracePeriodDays });
}

async function adminReadSettings(env: BillingApiEnv): Promise<Response> {
  const result = await env.DB.prepare(
    "SELECT value, updated_at AS updatedAt, updated_by AS updatedBy FROM billing_settings WHERE key = 'grace_period_days'"
  ).first() as { value?: string; updatedAt?: number; updatedBy?: string } | null;
  return reply({ success: true, gracePeriodDays: Number(result?.value) || 0, updatedAt: result?.updatedAt || null, updatedBy: result?.updatedBy || null });
}

async function checkPlanLimit(
  env: BillingApiEnv,
  identity: Identity,
  metric: string
): Promise<Response> {
  const access = await getAccess(env.DB, identity.uid, env.BILLING_ENFORCEMENT === 'true');
  if (!access.allowed) return fail(403, 'Uma assinatura ativa ou trial válido é necessário.');
  if (access.kind === 'legacy_approved') return reply({ success: true, supported: false, allowed: true });
  if (metric !== 'patients') {
    return reply({
      success: true,
      supported: false,
      allowed: true,
      reason: 'Limites de equipe exigem vínculo organizacional explícito.',
    });
  }
  const limits = access.limits as { patients?: number | null } | null;
  const maximum = Number(limits?.patients);
  if (!Number.isInteger(maximum) || maximum < 1) return fail(503, 'O limite de pacientes não está configurado.');

  const response = await fetch(
    `https://firestore.googleapis.com/v1/projects/${PROJECT}/databases/${DATABASE}/documents:runQuery`,
    {
      method: 'POST',
      headers: { Authorization: `Bearer ${identity.token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        structuredQuery: {
          from: [{ collectionId: 'patients' }],
          where: {
            fieldFilter: {
              field: { fieldPath: 'ownerId' },
              op: 'EQUAL',
              value: { stringValue: identity.uid },
            },
          },
          select: { fields: [{ fieldPath: 'ownerId' }] },
          limit: maximum + 1,
        },
      }),
    }
  );
  if (!response.ok) return fail(502, 'Não foi possível verificar o limite de pacientes com segurança.');
  const rows = await response.json() as { document?: { name?: string } }[];
  const count = rows.filter((row) => Boolean(row.document?.name)).length;
  return reply({ success: true, supported: true, metric, count, maximum, allowed: count < maximum });
}


const reconcileAttempts = new Map<string, number>();
// Reconciliacao server-side: o painel do MP pode apontar o webhook para
// outra origem (ex.: producao com billing desligado). Ao ler a propria
// assinatura, confirmamos preapproval e pagamentos na API oficial do MP;
// nenhum acesso e liberado sem essa confirmacao (reconcile* valida
// external_reference, pagador, valor, moeda e vinculo com a assinatura).
export async function reconcileOwnSubscription(env: BillingApiEnv, identity: Identity, force = false): Promise<boolean> {
  if (!billingEnabled(env) || !env.MERCADOPAGO_ACCESS_TOKEN) return false;
  const now = Date.now();
  if (!force && now - (reconcileAttempts.get(identity.uid) || 0) < 10_000) return false;
  reconcileAttempts.set(identity.uid, now);
  const row = await env.DB.prepare(
    `SELECT mp_preapproval_id, external_reference FROM subscriptions
     WHERE user_id = ? AND mp_preapproval_id IS NOT NULL
     ORDER BY created_at DESC LIMIT 1`
  ).bind(identity.uid).first() as { mp_preapproval_id?: string; external_reference?: string } | null;
  if (!row?.mp_preapproval_id || !row.external_reference) return false;
  await reconcilePreapproval(env, row.mp_preapproval_id);
  const search = await fetch(
    `${MP_API}/v1/payments/search?external_reference=${encodeURIComponent(row.external_reference)}&sort=date_created&criteria=desc`,
    { headers: { Authorization: `Bearer ${env.MERCADOPAGO_ACCESS_TOKEN}` } }
  );
  if (!search.ok) throw new Error(`payment_search_${search.status}`);
  const data = await search.json() as { results?: Array<{ id?: string | number }> };
  for (const item of (data.results || []).slice(0, 5)) {
    if (item.id === undefined) continue;
    try { await reconcilePayment(env, String(item.id), row.mp_preapproval_id, row.external_reference); }
    catch (error) { console.error('reconcile payment skipped', String(item.id), error instanceof Error ? error.message : String(error)); }
  }
  return true;
}
async function reconcileOwnQuietly(env: BillingApiEnv, identity: Identity): Promise<void> {
  try { await reconcileOwnSubscription(env, identity); }
  catch (error) { console.error('billing reconcile failed', error); }
}


async function acknowledgeDisabledWebhook(request: Request, env: BillingApiEnv): Promise<Response> {
  if (!env.MERCADOPAGO_WEBHOOK_SECRET) return fail(503, 'Webhook de pagamentos ainda não está habilitado.');
  const body = await request.json().catch(() => null) as { data?: { id?: string | number }; type?: string; action?: string } | null;
  const resourceId = String(body?.data?.id || new URL(request.url).searchParams.get('data.id') || '');
  const valid = await verifyMpWebhookSignature(env.MERCADOPAGO_WEBHOOK_SECRET, request.headers.get('x-signature'), request.headers.get('x-request-id'), resourceId);
  if (!valid) return fail(401, 'Assinatura do webhook inválida.');
  console.log('mp webhook acknowledged while billing disabled', body?.type || body?.action || 'unknown');
  return reply({ success: true, ignored: 'billing_disabled', reconciled_on_read: true });
}

export async function handleBillingApi(
  request: Request,
  env: BillingApiEnv
): Promise<Response | null> {
  try {
    return await routeBillingApi(request, env);
  } catch (error) {
    console.error('Billing API request failed.', error);
    return fail(503, 'Serviço de planos e pagamentos temporariamente indisponível.');
  }
}

async function routeBillingApi(
  request: Request,
  env: BillingApiEnv
): Promise<Response | null> {
  const url = new URL(request.url);
  const path = url.pathname;
  if (!path.startsWith('/api/billing/') && path !== '/api/mercadopago/webhook') return null;
  if (path === '/api/mercadopago/webhook' && request.method === 'POST') {
    if (!billingEnabled(env)) return acknowledgeDisabledWebhook(request, env);
    return processMpWebhook(request, env);
  }
  if (!sameOrigin(request)) return fail(403, 'Origem não permitida.');
  if (path === '/api/billing/status' && request.method === 'GET') {
    return reply({
      success: true,
      billingEnabled: billingEnabled(env),
      enforcementEnabled: billingEnabled(env) && env.BILLING_ENFORCEMENT === 'true',
    });
  }
    if (path === '/api/billing/plans' && request.method === 'GET') {
    if (!billingEnabled(env)) {
      return reply({ success: true, available: false, plans: [] });
    }
    try { return await catalog(env.DB); }
    catch { return fail(503, 'Catálogo de planos ainda não foi inicializado.'); }
  }
  if (path === '/api/billing/access' && request.method === 'GET') {
    const auth = await authenticate(request);
    if (auth instanceof Response) return auth;
    const denied = await requireApproved(auth);
    if (denied) return denied;
    const enforcement = billingEnabled(env) && env.BILLING_ENFORCEMENT === 'true';
    return reply({ success: true, access: await getAccess(env.DB, auth.uid, enforcement) });
  }
  if (!billingEnabled(env)) {
    return fail(503, 'Planos e pagamentos estarão disponíveis em breve.');
  }
  const auth = await authenticate(request);
  if (auth instanceof Response) return auth;
  if (path === '/api/billing/registration' && request.method === 'POST') {
    return registerAccount(request, env, auth);
  }
  if (path === '/api/billing/registration' && request.method === 'GET') {
    const result = await env.DB.prepare(
      `SELECT display_name AS displayName, email, phone, tax_id AS document,
        contract_type AS contractType, organization, plan_id AS planId, created_at AS createdAt
       FROM billing_registrations WHERE user_id = ?`
    ).bind(auth.uid).first();
    return reply({ success: true, registration: result || null });
  }
  if (path === '/api/billing/limits/check' && request.method === 'GET') {
    const denied = await requireApproved(auth);
    if (denied) return denied;
    return checkPlanLimit(env, auth, url.searchParams.get('metric') || '');
  }
  if (path === '/api/billing/proposals' && (request.method === 'GET' || request.method === 'POST')) {
    return requestMunicipalProposal(request, env, auth);
  }
  const proposalAcceptMatch = path.match(/^\/api\/billing\/proposals\/([A-Za-z0-9_-]+)\/accept$/);
  if (proposalAcceptMatch && request.method === 'POST') {
    return acceptMunicipalProposal(request, env, auth, proposalAcceptMatch[1]);
  }
  if (path === '/api/billing/trial' && request.method === 'POST') return startTrial(request, env, auth);
  if (path === '/api/billing/trial' && request.method === 'GET') {
    const result = await env.DB.prepare(
      'SELECT id, plan_id AS planId, starts_at AS startsAt, ends_at AS endsAt, status FROM trial_enrollments WHERE user_id = ? LIMIT 1'
    ).bind(auth.uid).first();
    return reply({ success: true, trial: result || null });
  }
  if (path === '/api/billing/checkout' && request.method === 'POST') return createCheckout(request, env, auth);
  if (path === '/api/billing/pix' && request.method === 'POST') return createPixPayment(request, env, auth);
  if (path === '/api/billing/renew' && request.method === 'POST') return createCheckout(request, env, auth, true);
  if (path === '/api/billing/change-plan' && request.method === 'POST') return changePlan(request, env, auth);
  if (path === '/api/billing/cancel' && request.method === 'POST') return cancelSubscription(env, auth);
    if (path === '/api/billing/reconcile' && request.method === 'POST') { const auth = await authenticate(request); if (auth instanceof Response) return auth; try { await reconcileOwnSubscription(env, auth, true); } catch (error) { console.error('billing reconcile failed', error); return fail(502, 'Não foi possível confirmar o pagamento no Mercado Pago agora. Nenhum acesso foi liberado.'); } return readOwnSubscription(env.DB, auth); }
  if (path === '/api/billing/subscription' && request.method === 'GET') {
    await reconcileOwnQuietly(env, auth);
      return readOwnSubscription(env.DB, auth);
  }
  if (path === '/api/billing/payments' && request.method === 'GET') {
    const result = await env.DB.prepare(
      `SELECT id, subscription_id AS subscriptionId, amount_cents AS amountCents, currency,
        payment_method AS paymentMethod, status, paid_at AS paidAt, created_at AS createdAt
       FROM payments WHERE user_id = ? ORDER BY created_at DESC LIMIT 50`
    ).bind(auth.uid).all();
    return reply({ success: true, payments: result.results || [] });
  }
  if (path === '/api/billing/admin/overview' && request.method === 'GET') {
    if (!await requireAdmin(auth)) return fail(403, 'Acesso administrativo negado.');
    return adminOverview(env);
  }
  if (path === '/api/billing/admin/plans' && request.method === 'PUT') {
    if (!await requireAdmin(auth)) return fail(403, 'Acesso administrativo negado.');
    return adminUpdatePlan(request, env, auth);
  }
  if (path === '/api/billing/admin/settings' && request.method === 'PUT') {
    if (!await requireAdmin(auth)) return fail(403, 'Acesso administrativo negado.');
    return adminUpdateSettings(request, env, auth);
  }
  if (path === '/api/billing/admin/settings' && request.method === 'GET') {
    if (!await requireAdmin(auth)) return fail(403, 'Acesso administrativo negado.');
    return adminReadSettings(env);
  }
  const approvalMatch = path.match(/^\/api\/billing\/admin\/users\/([A-Za-z0-9_-]+)\/status$/);
  if (approvalMatch && request.method === 'POST') {
    if (!await requireAdmin(auth)) return fail(403, 'Acesso administrativo negado.');
    return adminSetApproval(request, env, auth, approvalMatch[1]);
  }
  if (path === '/api/billing/admin/proposals' || path.startsWith('/api/billing/admin/proposals/')) {
    if (!await requireAdmin(auth)) return fail(403, 'Acesso administrativo negado.');
    const proposalId = path.split('/').at(-1);
    return adminProposal(request, env, auth, proposalId === 'proposals' ? undefined : proposalId);
  }
  return fail(404, 'Rota de cobrança não encontrada.');
}

const ADMIN_FIRESTORE_COLLECTIONS = new Set([
  'admins', 'users', 'patients', 'anamneses', 'evaluations', 'interventions',
  'aba_programs', 'aba_sessions', 'aba_trials', 'screenings', 'evolutions',
  'reports', 'documents', 'atendimento_sessoes', 'appointments',
  'financial_records', 'financial_entries', 'pets', 'pet_feeds', 'mission_logs',
  'audit_logs', 'library_items', 'activities', 'mission_assignments', 'activity_results',
]);
const ADMIN_CLINICAL_COLLECTIONS = new Set([
  'patients', 'anamneses', 'evaluations', 'interventions', 'aba_programs',
  'aba_sessions', 'aba_trials', 'screenings', 'evolutions', 'reports', 'documents',
  'atendimento_sessoes', 'appointments', 'financial_records', 'financial_entries',
  'pets', 'pet_feeds', 'mission_logs', 'mission_assignments', 'activity_results',
]);
const FIRESTORE_TIMESTAMP_FIELDS = new Set([
  'createdAt', 'updatedAt', 'requestedAt', 'approvedAt', 'lastAccessAt',
  'startedAt', 'endedAt', 'lastSeenAt', 'expiresAt',
]);
const GOOGLE_TOKEN_URL = 'https://oauth2.googleapis.com/token';

// Reservado para quando o Blaze permitir chave de conta de serviço (caminho recomendado).
export interface ServiceAccount {
  project_id: string;
  client_email: string;
  private_key: string;
}

type FirestoreDocument = {
  name?: string;
  fields?: Record<string, unknown>;
};

function base64UrlEncode(value: string | Uint8Array): string {
  const bytes = typeof value === 'string' ? new TextEncoder().encode(value) : value;
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/=/g, '').replace(/\+/g, '-').replace(/\//g, '_');
}

function decodePem(value: string): Uint8Array {
  const base64 = value.replace(/-----BEGIN PRIVATE KEY-----|-----END PRIVATE KEY-----|\s/g, '');
  const binary = atob(base64);
  return Uint8Array.from(binary, (character) => character.charCodeAt(0));
}

export async function createServiceAccountToken(
  account: ServiceAccount,
  now = Math.floor(Date.now() / 1000)
): Promise<string> {
  const header = base64UrlEncode(JSON.stringify({ alg: 'RS256', typ: 'JWT' }));
  const claims = base64UrlEncode(JSON.stringify({
    iss: account.client_email,
    scope: 'https://www.googleapis.com/auth/datastore',
    aud: GOOGLE_TOKEN_URL,
    iat: now,
    exp: now + 3600,
  }));
  const unsigned = `${header}.${claims}`;
  const key = await crypto.subtle.importKey(
    'pkcs8',
    decodePem(account.private_key).buffer as ArrayBuffer,
    { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const signature = await crypto.subtle.sign(
    'RSASSA-PKCS1-v1_5',
    key,
    new TextEncoder().encode(unsigned)
  );
  const assertion = `${unsigned}.${base64UrlEncode(new Uint8Array(signature))}`;
  const response = await fetch(GOOGLE_TOKEN_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
      assertion,
    }),
  });
  if (!response.ok) throw new Error('service_account_token_failed');
  const token = await response.json() as { access_token?: string };
  if (!token.access_token) throw new Error('service_account_token_missing');
  return token.access_token;
}

function encodeFirestoreValue(key: string, value: unknown): Record<string, unknown> {
  if (value === null) return { nullValue: null };
  if (FIRESTORE_TIMESTAMP_FIELDS.has(key) && typeof value === 'string' && Number.isFinite(Date.parse(value))) {
    return { timestampValue: new Date(value).toISOString() };
  }
  if (typeof value === 'string') return { stringValue: value };
  if (typeof value === 'boolean') return { booleanValue: value };
  if (typeof value === 'number' && Number.isFinite(value)) {
    return Number.isInteger(value)
      ? { integerValue: String(value) }
      : { doubleValue: value };
  }
  if (Array.isArray(value)) {
    return { arrayValue: { values: value.map((item) => encodeFirestoreValue('', item)) } };
  }
  if (typeof value === 'object' && value !== null) {
    return {
      mapValue: {
        fields: Object.fromEntries(
          Object.entries(value as Record<string, unknown>)
            .map(([childKey, childValue]) => [childKey, encodeFirestoreValue(childKey, childValue)])
        ),
      },
    };
  }
  throw new Error('unsupported_firestore_value');
}

function decodeFirestoreValue(value: unknown): unknown {
  if (!value || typeof value !== 'object') return undefined;
  const item = value as Record<string, unknown>;
  if ('stringValue' in item) return item.stringValue;
  if ('integerValue' in item) return Number(item.integerValue);
  if ('doubleValue' in item) return item.doubleValue;
  if ('booleanValue' in item) return item.booleanValue;
  if ('nullValue' in item) return null;
  if (typeof item.timestampValue === 'string') return item.timestampValue;
  if (item.mapValue && typeof item.mapValue === 'object') {
    const fields = (item.mapValue as { fields?: Record<string, unknown> }).fields || {};
    return Object.fromEntries(
      Object.entries(fields).map(([key, child]) => [key, decodeFirestoreValue(child)])
    );
  }
  if (item.arrayValue && typeof item.arrayValue === 'object') {
    const values = (item.arrayValue as { values?: unknown[] }).values || [];
    return values.map(decodeFirestoreValue);
  }
  return undefined;
}

function decodeFirestoreDocument(document: FirestoreDocument): Record<string, unknown> {
  const fields = Object.fromEntries(
    Object.entries(document.fields || {})
      .map(([key, value]) => [key, decodeFirestoreValue(value)])
  );
  const id = document.name?.split('/').at(-1);
  return { ...(id ? { id } : {}), ...fields };
}

function encodeFirestoreDocument(data: Record<string, unknown>): { fields: Record<string, unknown> } {
  return {
    fields: Object.fromEntries(
      Object.entries(data).filter(([, value]) => value !== undefined)
        .map(([key, value]) => [key, encodeFirestoreValue(key, value)])
    ),
  };
}

function firestoreDocumentsUrl(projectId: string, documentPath = ''): string {
  const base = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(projectId)}` +
    `/databases/${encodeURIComponent(DATABASE)}/documents`;
  return documentPath
    ? `${base}/${documentPath.split('/').map(encodeURIComponent).join('/')}`
    : base;
}

function adminCollectionAllowed(value: unknown): value is string {
  if (typeof value !== 'string' || value.length > 256) return false;
  return ADMIN_FIRESTORE_COLLECTIONS.has(value) ||
    /^atendimento_sessoes\/[A-Za-z0-9_-]{1,128}\/anotacoes$/.test(value);
}

async function readAdminBody(request: Request): Promise<Record<string, unknown> | null> {
  if (Number(request.headers.get('Content-Length') || 0) > 32_000) return null;
  try {
    const text = await request.text();
    if (new TextEncoder().encode(text).byteLength > 32_000) return null;
    const data: unknown = JSON.parse(text);
    return data && typeof data === 'object' && !Array.isArray(data)
      ? data as Record<string, unknown>
      : null;
  } catch {
    return null;
  }
}

async function appendAdminAudit(
  projectId: string,
  accessToken: string,
  actor: Identity,
  details: {
    action: string;
    collection: string;
    id: string;
    patientId?: string;
    reason?: string;
    details?: string;
  }
): Promise<void> {
  const url = firestoreDocumentsUrl(projectId, 'audit_logs');
  const response = await fetch(url, {
    method: 'POST',
    headers: { Authorization: `Bearer ${accessToken}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(encodeFirestoreDocument({
      actorUid: actor.uid,
      actorEmail: actor.email,
      action: details.action.slice(0, 80),
      targetType: details.collection.slice(0, 60),
      targetId: details.id.slice(0, 128),
      ...(details.patientId ? { patientId: details.patientId } : {}),
      ...(details.reason ? { reason: details.reason.slice(0, 500) } : {}),
      ...(details.details ? { details: details.details.slice(0, 500) } : {}),
      createdAt: new Date().toISOString(),
    })),
  });
  if (!response.ok) { console.error('admin_audit_write_failed', response.status, (await response.text().catch(() => '')).slice(0, 800)); throw new Error('admin_audit_write_failed'); }
}

function isClinicalAdminCollection(collectionName: string): boolean {
  return ADMIN_CLINICAL_COLLECTIONS.has(collectionName) ||
    collectionName.startsWith('atendimento_sessoes/');
}

function firestoreFields(data: Record<string, unknown>): Record<string, unknown> {
  return encodeFirestoreDocument(data).fields;
}

async function adminFirestoreOperation(
  request: Request,
  env: BillingApiEnv,
  identity: Identity,
  projectId: string,
  accessToken: string,
  body: Record<string, unknown>
): Promise<Response> {
  const operation = body.operation;
  const collectionName = body.collection;
  const id = typeof body.id === 'string' ? body.id : '';
  const data = body.data && typeof body.data === 'object' && !Array.isArray(body.data)
    ? body.data as Record<string, unknown>
    : {};
  const reason = typeof body.reason === 'string' ? body.reason.trim().slice(0, 500) : '';
  if (!adminCollectionAllowed(collectionName) ||
      !['list', 'get', 'create', 'update', 'delete', 'audit'].includes(String(operation)) ||
      (operation !== 'list' && operation !== 'audit' && !/^[A-Za-z0-9_-]{1,128}$/.test(id))) {
    return fail(400, 'Operação administrativa inválida.');
  }
  if (operation === 'audit') {
    const action = typeof data.action === 'string' ? data.action : '';
    const targetType = typeof data.targetType === 'string' ? data.targetType : '';
    const targetId = typeof data.targetId === 'string' ? data.targetId : '';
    if (!action || !targetType || !targetId || action.length > 80 ||
        targetType.length > 60 || targetId.length > 128) {
      return fail(400, 'Registro de auditoria inválido.');
    }
    await appendAdminAudit(projectId, accessToken, identity, {
      action, collection: targetType, id: targetId,
      ...(typeof data.patientId === 'string' ? { patientId: data.patientId } : {}),
      ...(reason ? { reason } : {}),
      ...(typeof data.details === 'string' ? { details: data.details } : {}),
    });
    return reply({ success: true });
  }

  const clinical = isClinicalAdminCollection(collectionName);
  if (clinical && !reason) return fail(400, 'Informe o motivo do acesso administrativo ao prontuário.');
  if (collectionName === 'users' && !['list', 'get', 'update'].includes(String(operation))) {
    return fail(403, 'Operação de conta não permitida.');
  }
  if (collectionName === 'audit_logs' && operation !== 'list' && operation !== 'get') {
    return fail(403, 'A trilha de auditoria é imutável.');
  }
  if (collectionName === 'admins' && ['create', 'update', 'delete'].includes(String(operation))) {
    return fail(403, 'O cadastro de administradores só pode ser alterado por configuração segura do servidor.');
  }
  if (collectionName === 'users' && operation === 'update' &&
      (Object.keys(data).some((key) => !['status', 'approvedAt', 'notes', 'updatedAt'].includes(key)) ||
       !['pending', 'approved', 'rejected', 'suspended'].includes(String(data.status)))) {
    return fail(400, 'Alteração de conta inválida.');
  }

  const resourcePath = `${collectionName}${operation === 'list' ? '' : `/${id}`}`;
  const baseUrl = firestoreDocumentsUrl(projectId, resourcePath);
  let existingData: Record<string, unknown> | null = null;
  let response: Response;
  let result: unknown;
  if (operation === 'list') {
    const listUrl = new URL(baseUrl);
    listUrl.searchParams.set('pageSize', '500');
    response = collectionName.includes('/') ? await fetch(listUrl, { headers: { Authorization: `Bearer ${accessToken}` } }) : await fetch(`${firestoreDocumentsUrl(projectId, '')}:runQuery`, { method: 'POST', headers: { Authorization: `Bearer ${accessToken}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ structuredQuery: { from: [{ collectionId: collectionName }], limit: 500 } }) });
    if (!response.ok) return fail(503, 'Não foi possível consultar os dados administrativos no Firestore.');
    const snapshot = await response.json() as { documents?: FirestoreDocument[] } | Array<{ document?: FirestoreDocument }>;
    const documents = (Array.isArray(snapshot) ? snapshot.map((entry) => entry.document).filter(Boolean) as FirestoreDocument[] : snapshot.documents || []).map(decodeFirestoreDocument);
    const auditEntries = clinical && documents.length
      ? documents.map((document) => ({
        action: 'ADMIN_LIST',
        collection: collectionName,
        id: String(document.id || ''),
        ...(typeof document.patientId === 'string'
          ? { patientId: document.patientId }
          : collectionName === 'patients' ? { patientId: String(document.id || '') } : {}),
      }))
      : [{ action: 'ADMIN_LIST', collection: collectionName, id: '*' }];
    await Promise.all(auditEntries.map((entry) => appendAdminAudit(
      projectId, accessToken, identity, { ...entry, reason: reason || 'Consulta administrativa no painel' }
    )));
    return reply({ success: true, documents });
  }

  const patientIdFromRequest = typeof body.patientId === 'string' && body.patientId.length <= 128
    ? body.patientId
    : '';
  if (operation === 'get' || operation === 'update' || operation === 'delete') {
    const read = await fetch(baseUrl, { headers: { Authorization: `Bearer ${accessToken}` } });
    if (!read.ok) return fail(read.status === 404 ? 404 : 503, 'Registro administrativo indisponível.');
    existingData = decodeFirestoreDocument(await read.json() as FirestoreDocument);
  }
  const recordPatientId = collectionName === 'patients'
    ? id
    : patientIdFromRequest || (typeof existingData?.patientId === 'string' ? existingData.patientId : '');
  if (clinical && !recordPatientId &&
      collectionName !== 'financial_entries' && collectionName !== 'financial_records') {
    return fail(400, 'O paciente vinculado é obrigatório para auditar este acesso.');
  }

  if (operation === 'get') {
    await appendAdminAudit(projectId, accessToken, identity, {
      action: 'ADMIN_GET', collection: collectionName, id,
      ...(recordPatientId ? { patientId: recordPatientId } : {}),
      ...(clinical ? { reason } : {}),
    });
    return reply({ success: true, document: existingData });
  }

  const auditAction = operation === 'create' ? 'ADMIN_CREATE'
    : operation === 'update' ? 'ADMIN_UPDATE' : 'ADMIN_DELETE';
  await appendAdminAudit(projectId, accessToken, identity, {
    action: auditAction, collection: collectionName, id,
    ...(recordPatientId ? { patientId: recordPatientId } : {}),
    ...(clinical ? { reason } : {}),
    ...(typeof data.reason === 'string' ? { details: data.reason } : {}),
  });

  if (operation === 'delete') {
    response = await fetch(baseUrl, { method: 'DELETE', headers: { Authorization: `Bearer ${accessToken}` } });
    if (!response.ok) return fail(503, 'Não foi possível remover o registro administrativo.');
    return reply({ success: true });
  }

  const merged: Record<string, unknown> = operation === 'update'
    ? { ...(existingData || {}), ...data, id: undefined }
    : { ...data };
  const now = new Date().toISOString();
  if (collectionName === 'users') {
    delete merged.role;
    delete merged.uid;
  }
  if (operation === 'create' && clinical) {
    merged.ownerId = identity.uid;
    merged.createdBy = identity.uid;
    merged.patientId = collectionName === 'patients' ? id : recordPatientId;
  }
  if (operation === 'create') {
    merged.createdAt = typeof merged.createdAt === 'string' ? merged.createdAt : now;
    merged.updatedAt = typeof merged.updatedAt === 'string' ? merged.updatedAt : now;
    if (clinical && collectionName !== 'patients' && recordPatientId) {
      const parent = await fetch(firestoreDocumentsUrl(projectId, `patients/${recordPatientId}`), {
        headers: { Authorization: `Bearer ${accessToken}` },
      });
      if (!parent.ok) return fail(404, 'Paciente vinculado não encontrado.');
      const patientData = decodeFirestoreDocument(await parent.json() as FirestoreDocument);
      if (typeof patientData.ownerId === 'string') merged.ownerId = patientData.ownerId;
    }
  } else if (operation === 'update') {
    merged.updatedAt = now;
  }
  if (operation === 'update' && existingData?.id) delete merged.id;
  const writeUrl = operation === 'create'
    ? `${firestoreDocumentsUrl(projectId, collectionName)}?documentId=${encodeURIComponent(id)}`
    : baseUrl;
  response = await fetch(writeUrl, {
    method: operation === 'create' ? 'POST' : 'PATCH',
    headers: { Authorization: `Bearer ${accessToken}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ fields: firestoreFields(merged) }),
  });
  if (!response.ok) return fail(503, 'Não foi possível salvar o registro administrativo.');
  result = decodeFirestoreDocument(await response.json() as FirestoreDocument);
  return reply({ success: true, document: result });
}

// Contorno sem Blaze/service account: o Worker usa o ID token do admin principal e abre,
// atomicamente com um audit_log imutavel, uma sessao curta que as regras Firestore exigem.
async function openAdminSession(identity: Identity, body: Record<string, unknown>): Promise<void> {
  const auditId = crypto.randomUUID();
  const now = new Date();
  const reason = typeof body.reason === 'string' && body.reason.trim()
    ? body.reason.trim().slice(0, 500) : 'Acesso administrativo';
  const collection = typeof body.collection === 'string' ? body.collection.slice(0, 60) : 'admin';
  const targetId = typeof body.id === 'string' && body.id ? body.id.slice(0, 128) : '*';
  const patientId = typeof body.patientId === 'string' && body.patientId.length <= 128
    ? body.patientId : collection === 'patients' && targetId !== '*' ? targetId : '';
  const root = `projects/${PROJECT}/databases/${DATABASE}/documents`;
  const response = await fetch(`${firestoreDocumentsUrl(PROJECT)}:commit`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${identity.token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ writes: [
      { update: { name: `${root}/audit_logs/${auditId}`, fields: firestoreFields({
        actorUid: identity.uid, actorEmail: identity.email, action: 'ADMIN_SESSION_OPEN',
        targetType: collection, targetId, ...(patientId ? { patientId } : {}), reason,
        createdAt: now.toISOString(),
      }) } },
      { update: { name: `${root}/admin_access_sessions/${identity.uid}`, fields: firestoreFields({
        actorUid: identity.uid, actorEmail: identity.email, reason, auditId,
        createdAt: now.toISOString(), expiresAt: new Date(now.getTime() + 4 * 60_000).toISOString(),
      }) } },
    ] }),
  });
  if (!response.ok) { console.error('admin_session_open_failed', response.status, (await response.text().catch(() => '')).slice(0, 800)); throw new Error('admin_session_open_failed'); }
}
async function closeAdminSession(identity: Identity): Promise<void> {
  try {
    await fetch(firestoreDocumentsUrl(PROJECT, `admin_access_sessions/${identity.uid}`), {
      method: 'DELETE', headers: { Authorization: `Bearer ${identity.token}` },
    });
  } catch { /* a sessao expira sozinha em ate 4 minutos */ }
}

export async function handleAdminApi(
  request: Request,
  env: BillingApiEnv
): Promise<Response | null> {
  const url = new URL(request.url);
  if (url.pathname !== '/api/admin/firestore') return null;
  if (request.method !== 'POST') return fail(405, 'Método não permitido.');
  if (!sameOrigin(request)) return fail(403, 'Origem não permitida.');
  const identity = await authenticate(request);
  if (identity instanceof Response) return identity;
  const configuredEmail = env.ADMIN_EMAIL?.trim().toLowerCase();
  if (!configuredEmail) {
    return fail(503, 'Acesso administrativo indisponível: Não foi possível concluir agora. Tente novamente em instantes; se persistir, fale com o suporte Saluve.');
  }
  if (identity.email !== configuredEmail) return fail(403, 'Acesso administrativo negado.');
  try {
    const body = await readAdminBody(request);
    if (!body) return fail(400, 'Solicitação administrativa inválida.');
    const collectionName = typeof body.collection === 'string' ? body.collection : '';
    const reason = typeof body.reason === 'string' ? body.reason.trim() : '';
    if (isClinicalAdminCollection(collectionName) && !reason) {
      return fail(400, 'Informe o motivo do acesso administrativo ao prontuário.');
    }
    await openAdminSession(identity, body);
    try {
      return await adminFirestoreOperation(request, env, identity, PROJECT, identity.token, body);
    } finally {
      /* sessao curta expira sozinha; nao revogar entre chamadas paralelas */
    }
  } catch (error) {
    console.error('Admin Firestore API request failed.', error);
    return fail(503, 'A operação administrativa falhou com segurança.');
  }
}

async function createPixPayment(request: Request, env: BillingApiEnv, identity: Identity): Promise<Response> {
  if (!billingEnabled(env)) return fail(503, 'Cobrança desativada neste ambiente.');
  if (!pixAllowed(env.MERCADOPAGO_MODE, env.BILLING_PIX_ENABLED)) return fail(403, 'Pix avulso ainda em homologação sandbox; não habilitado em produção.');
  const approvalFailure = await requireApproved(identity);
  if (approvalFailure) return approvalFailure;
  const body = await parseBody(request);
  const planId = String(body?.planId || '');
  const months = Number(body?.durationMonths);
  if (body?.consent !== true) return fail(400, 'É necessário autorizar expressamente o pagamento Pix avulso.');
  if (!isAllowedPlanCycle(planId, months)) return fail(400, 'Plano ou ciclo inválido.');
  if (!(await rateLimit(env.DB, identity.uid, 'pix'))) return fail(429, 'Muitas solicitações.');
  const price = await env.DB.prepare(`SELECT pp.price_cents, pp.currency, pp.duration_months, p.name FROM plan_prices pp JOIN plans p ON p.code = pp.plan_id WHERE pp.plan_id = ? AND pp.duration_months = ? AND pp.active = 1 AND p.active = 1`).bind(planId, months).first() as (CatalogPrice & { name: string }) | null;
  if (!price || planId === 'municipal') return fail(400, 'Plano indisponível para Pix avulso.');
  const existing = await env.DB.prepare(`SELECT id FROM subscriptions WHERE user_id = ? AND status IN ('pending', 'payment_pending', 'active', 'overdue') LIMIT 1`).bind(identity.uid).first();
  if (existing) return fail(409, 'Já existe uma contratação em andamento ou ativa.');
  const payerEmail = env.MERCADOPAGO_MODE === 'production' ? identity.email : (env.MERCADOPAGO_TEST_PAYER_EMAIL || identity.email);
  if (!payerEmail) return fail(400, 'E-mail do pagador obrigatório para Pix.');
  const now = Date.now();
  const id = crypto.randomUUID();
  const externalReference = `${identity.uid}.${planId}.${id}`;
  const amountText = (price.price_cents / 100).toFixed(2);
  const consentText = `Autorizo pagamento Pix avulso do plano ${planId} por R$ ${amountText} referente a ${months} meses.`;
  await env.DB.prepare(`INSERT INTO subscriptions (id, user_id, plan_id, status, amount_cents, currency, duration_months, external_reference, consented_at, consent_text, created_at, updated_at) VALUES (?, ?, ?, 'pending', ?, ?, ?, ?, ?, ?, ?, ?)`).bind(id, identity.uid, planId, price.price_cents, price.currency, months, externalReference, now, consentText, now, now).run();
  const origin = new URL(request.url).origin;
  const expiresAt = new Date(now + 30 * 60 * 1000).toISOString();
  const payload = buildPixPaymentPayload({ plan: { id: planId, name: price.name || planId, price_cents: price.price_cents, currency: price.currency, duration_months: months }, payerEmail, externalReference, notificationUrl: `${origin}/api/mercadopago/webhook`, expiresAt });
  const response = await fetch(`${MP_API}/v1/payments`, { method: 'POST', headers: { Authorization: `Bearer ${env.MERCADOPAGO_ACCESS_TOKEN}`, 'Content-Type': 'application/json', 'X-Idempotency-Key': id }, body: JSON.stringify(payload) });
  const data = await response.json().catch(() => ({})) as any;
  if (!response.ok) {
    await env.DB.prepare(`UPDATE subscriptions SET status = 'failed', updated_at = ? WHERE id = ?`).bind(Date.now(), id).run();
    return fail(502, 'Mercado Pago recusou a criação do Pix sandbox.');
  }
  const pix = extractPixData(data);
  return reply({ ok: true, mode: env.MERCADOPAGO_MODE || 'sandbox', externalReference, planId, durationMonths: months, amountCents: price.price_cents, currency: price.currency, ...pix, expiresAt: pix.expiresAt ?? expiresAt }, 201);
}
