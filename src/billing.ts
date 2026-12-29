import type { D1Database } from '@cloudflare/workers-types';

const PROJECT_ID = 'quadratic-infinity-zskhn';
const FIRESTORE_DATABASE = 'ai-studio-00310001-4a99-4660-ba34-a302c66dfd24';
const MP_API = 'https://api.mercadopago.com';
const MAIN_ADMIN_EMAIL = 'andremarcos.am11@gmail.com';
const MAX_BODY_BYTES = 8_000;

export interface BillingEnv {
  DB: D1Database;
  MERCADOPAGO_ACCESS_TOKEN?: string;
  MERCADOPAGO_WEBHOOK_SECRET?: string;
  BILLING_ENABLED?: string;
  MERCADOPAGO_MODE?: string;
}

interface FirebaseIdentity {
  uid: string;
  email: string;
}

interface PlanPrice {
  plan_id: string;
  duration_months: number;
  price_cents: number;
  currency: string;
}

interface D1Result {
  success?: boolean;
  meta?: { changes?: number };
  results?: Record<string, unknown>[];
}

export const PLAN_CATALOG = [
  { id: 'individual', name: 'Individual', professionals: 1, users: 1, patients: 50 },
  { id: 'professional', name: 'Profissional', professionals: 5, users: 10, patients: 150 },
  { id: 'clinic', name: 'Clínica', professionals: 15, users: 25, patients: 500 },
  { id: 'municipal', name: 'Municipal', professionals: null, users: null, patients: null },
] as const;

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

export function constantTimeEqual(left: string, right: string): boolean {
  const encoder = new TextEncoder();
  const a = encoder.encode(left);
  const b = encoder.encode(right);
  let difference = a.length ^ b.length;
  const length = Math.max(a.length, b.length);
  for (let index = 0; index < length; index += 1) {
    difference |= (a[index] || 0) ^ (b[index] || 0);
  }
  return difference === 0;
}

function json(data: unknown, status = 200): Response {
  return Response.json(data, {
    status,
    headers: { 'Cache-Control': 'no-store' },
  });
}

function errorResponse(status: number, message: string): Response {
  return json({ success: false, error: message }, status);
}

async function readJson(request: Request): Promise<Record<string, unknown> | null> {
  const length = Number(request.headers.get('Content-Length') || 0);
  if (length > MAX_BODY_BYTES) return null;
  try {
    const body = await request.json();
    return body && typeof body === 'object' && !Array.isArray(body)
      ? (body as Record<string, unknown>)
      : null;
  } catch {
    return null;
  }
}

function decodeBase64Url(input: string): Uint8Array {
  const normalized = input.replace(/-/g, '+').replace(/_/g, '/');
  const padded = normalized.padEnd(Math.ceil(normalized.length / 4) * 4, '=');
  return Uint8Array.from(atob(padded), (character) => character.charCodeAt(0));
}

function decodeJwtPart(input: string): Record<string, unknown> | null {
  try {
    return JSON.parse(new TextDecoder().decode(decodeBase64Url(input))) as Record<string, unknown>;
  } catch {
    return null;
  }
}

async function verifyFirebaseToken(token: string): Promise<FirebaseIdentity | null> {
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  const header = decodeJwtPart(parts[0]);
  const claims = decodeJwtPart(parts[1]);
  if (!header || !claims || header.alg !== 'RS256' || typeof header.kid !== 'string') return null;

  const now = Math.floor(Date.now() / 1000);
  if (
    claims.aud !== PROJECT_ID ||
    claims.iss !== `https://securetoken.google.com/${PROJECT_ID}` ||
    typeof claims.sub !== 'string' ||
    claims.sub.length === 0 ||
    claims.sub.length > 128 ||
    claims.sub !== claims.user_id ||
    typeof claims.exp !== 'number' ||
    claims.exp <= now ||
    typeof claims.iat !== 'number' ||
    claims.iat > now + 300 ||
    claims.email_verified !== true ||
    typeof claims.email !== 'string'
  ) {
    return null;
  }

  const keysResponse = await fetch(
    'https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com'
  );
  if (!keysResponse.ok) return null;
  const keySet = (await keysResponse.json()) as { keys?: JsonWebKey[] };
  const jwk = keySet.keys?.find((key) => (key as JsonWebKey & { kid?: string }).kid === header.kid);
  if (!jwk) return null;

  const key = await crypto.subtle.importKey(
    'jwk',
    jwk,
    { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' },
    false,
    ['verify']
  );
  const valid = await crypto.subtle.verify(
    'RSASSA-PKCS1-v1_5',
    key,
    (() => {
      const signature = decodeBase64Url(parts[2]);
      const buffer = new ArrayBuffer(signature.byteLength);
      new Uint8Array(buffer).set(signature);
      return buffer;
    })(),
    new TextEncoder().encode(`${parts[0]}.${parts[1]}`)
  );
  return valid
    ? { uid: claims.sub, email: normalizeEmail(claims.email) }
    : null;
}

async function authenticate(request: Request): Promise<FirebaseIdentity | null> {
  const authorization = request.headers.get('Authorization') || '';
  if (!authorization.startsWith('Bearer ') || authorization.length > 5_100) return null;
  try {
    return await verifyFirebaseToken(authorization.slice(7).trim());
  } catch {
    return null;
  }
}

async function isApproved(env: BillingEnv, identity: FirebaseIdentity): Promise<boolean> {
  const endpoint = `https://firestore.googleapis.com/v1/projects/${PROJECT_ID}/databases/${FIRESTORE_DATABASE}/documents/users/${encodeURIComponent(identity.uid)}`;
  const response = await fetch(endpoint, {
    headers: { Authorization: `Bearer ${currentIdToken}` },
  });
  if (!response.ok) return false;
  const profile = (await response.json()) as {
    fields?: { status?: { stringValue?: string } };
  };
  return profile.fields?.status?.stringValue === 'approved';
}

let currentIdToken = '';

async function isAdmin(identity: FirebaseIdentity, token: string): Promise<boolean> {
  if (identity.email === MAIN_ADMIN_EMAIL) return true;
  const endpoint = `https://firestore.googleapis.com/v1/projects/${PROJECT_ID}/databases/${FIRESTORE_DATABASE}/documents/admins/${encodeURIComponent(identity.uid)}`;
  const response = await fetch(endpoint, {
    headers: { Authorization: `Bearer ${token}` },
  });
  return response.ok;
}

async function requireIdentity(request: Request): Promise<
  | { identity: FirebaseIdentity; token: string }
  | { response: Response }
> {
  const authorization = request.headers.get('Authorization') || '';
  const token = authorization.startsWith('Bearer ') ? authorization.slice(7).trim() : '';
  if (!token || token.length > 5_100) {
    return { response: errorResponse(401, 'Sessão não autorizada.') };
  }
  let identity: FirebaseIdentity | null = null;
  try {
    identity = await verifyFirebaseToken(token);
  } catch {
    identity = null;
  }
  if (!identity) return { response: errorResponse(401, 'Sessão não autorizada.') };
  return { identity, token };
}

async function approvedIdentity(
  request: Request
): Promise<{ identity: FirebaseIdentity; token: string } | { response: Response }> {
  const result = await requireIdentity(request);
  if ('response' in result) return result;
  const endpoint = `https://firestore.googleapis.com/v1/projects/${PROJECT_ID}/databases/${FIRESTORE_DATABASE}/documents/users/${encodeURIComponent(result.identity.uid)}`;
  const response = await fetch(endpoint, {
    headers: { Authorization: `Bearer ${result.token}` },
  });
  if (!response.ok) return { response: errorResponse(403, 'Não foi possível confirmar a conta aprovada.') };
  const profile = (await response.json()) as {
    fields?: { status?: { stringValue?: string } };
  };
  if (profile.fields?.status?.stringValue !== 'approved') {
    return { response: errorResponse(403, 'A conta profissional ainda não foi aprovada.') };
  }
  return result;
}

function isBillingEnabled(env: BillingEnv): boolean {
  return env.BILLING_ENABLED === 'true';
}

function isSafeOrigin(request: Request): boolean {
  const origin = request.headers.get('Origin');
  return !origin || origin === 'https://localhost' || origin === 'capacitor://localhost' || origin === new URL(request.url).origin;
}

async function tryRateLimit(db: D1Database, uid: string, action: string): Promise<boolean> {
  const now = Date.now();
  const windowStart = now - 10 * 60 * 1000;
  await db.prepare(
    'INSERT INTO billing_rate_limits (user_id, action, requested_at) VALUES (?, ?, ?)'
  ).bind(uid, action, now).run();
  const result = (await db.prepare(
    'SELECT COUNT(*) AS request_count FROM billing_rate_limits WHERE user_id = ? AND action = ? AND requested_at >= ?'
  ).bind(uid, action, windowStart).first()) as { request_count?: number } | null;
  return (result?.request_count || 0) <= 10;
}

async function listPlans(db: D1Database): Promise<Response> {
  const result = await db.prepare(
    `SELECT p.code AS id, p.name, p.max_professionals AS professionals,
      p.max_users AS users, p.max_patients AS patients, p.active,
      pp.duration_months AS durationMonths, pp.price_cents AS priceCents, pp.currency
     FROM plans p
     LEFT JOIN plan_prices pp ON pp.plan_id = p.code AND pp.active = 1
     WHERE p.active = 1
     ORDER BY CASE p.code WHEN 'individual' THEN 1 WHEN 'professional' THEN 2
       WHEN 'clinic' THEN 3 WHEN 'municipal' THEN 4 ELSE 5 END,
       pp.duration_months`
  ).all();
  return json({ success: true, plans: result.results || [] });
}

async function getSubscription(db: D1Database, uid: string): Promise<Response> {
  const subscription = await db.prepare(
    `SELECT id, plan_id AS planId, status, amount_cents AS amountCents,
      currency, duration_months AS durationMonths, starts_at AS startsAt,
      ends_at AS endsAt, next_payment_at AS nextPaymentAt, created_at AS createdAt,
      cancelled_at AS cancelledAt
     FROM subscriptions WHERE user_id = ? ORDER BY created_at DESC LIMIT 1`
  ).bind(uid).first();
  const payments = await db.prepare(
    `SELECT id, subscription_id AS subscriptionId, amount_cents AS amountCents,
      currency, payment_method AS paymentMethod, status, paid_at AS paidAt,
      created_at AS createdAt
     FROM payments WHERE user_id = ? ORDER BY created_at DESC LIMIT 50`
  ).bind(uid).all();
  return json({ success: true, subscription: subscription || null, payments: payments.results || [] });
}

async function startTrial(
  request: Request,
  env: BillingEnv,
  identity: FirebaseIdentity
): Promise<Response> {
  if (!isBillingEnabled(env)) return errorResponse(503, 'A contratação está temporariamente indisponível.');
  const body = await readJson(request);
  const planId = typeof body?.planId === 'string' ? body.planId : '';
  if (!PLAN_CATALOG.some((plan) => plan.id === planId)) {
    return errorResponse(400, 'Selecione um plano válido.');
  }
  const approval = await approvedIdentity(request);
  if ('response' in approval) return approval.response;
  if (!(await tryRateLimit(env.DB, identity.uid, 'trial'))) {
    return errorResponse(429, 'Muitas solicitações. Tente novamente mais tarde.');
  }
  const now = Date.now();
  const trialId = crypto.randomUUID();
  try {
    await env.DB.prepare(
      `INSERT INTO trial_enrollments
        (id, user_id, normalized_email, plan_id, starts_at, ends_at, status, created_at)
       VALUES (?, ?, ?, ?, ?, ?, 'trial', ?)`
    ).bind(trialId, identity.uid, normalizeEmail(identity.email), planId, now, now + 5 * 86400000, now).run();
  } catch (error) {
    const message = error instanceof Error ? error.message : '';
    if (message.includes('UNIQUE') || message.includes('constraint')) {
      return errorResponse(409, 'O período gratuito já foi utilizado por esta conta ou e-mail.');
    }
    throw error;
  }
  return json({
    success: true,
    trial: { id: trialId, planId, startsAt: now, endsAt: now + 5 * 86400000, status: 'trial' },
  }, 201);
}

async function checkout(
  request: Request,
  env: BillingEnv,
  identity: FirebaseIdentity
): Promise<Response> {
  if (!isBillingEnabled(env)) return errorResponse(503, 'A contratação está temporariamente indisponível.');
  if (env.MERCADOPAGO_MODE !== 'sandbox' && env.MERCADOPAGO_MODE !== 'production') {
    return errorResponse(503, 'O modo do Mercado Pago não está configurado.');
  }
  if (env.MERCADOPAGO_MODE === 'production' && env.BILLING_ENABLED !== 'true') {
    return errorResponse(503, 'A contratação em produção está desabilitada.');
  }
  if (!env.MERCADOPAGO_ACCESS_TOKEN) return errorResponse(503, 'A integração de pagamentos não está configurada.');
  const body = await readJson(request);
  const planId = typeof body?.planId === 'string' ? body.planId : '';
  const durationMonths = body?.durationMonths;
  if (body?.consent !== true) {
    return errorResponse(400, 'É necessário autorizar expressamente a cobrança recorrente.');
  }
  if (!['individual', 'professional', 'clinic', 'municipal'].includes(planId)) {
    return errorResponse(400, 'Selecione um plano válido.');
  }
  const approval = await approvedIdentity(request);
  if ('response' in approval) return approval.response;
  if (!(await tryRateLimit(env.DB, identity.uid, 'checkout'))) {
    return errorResponse(429, 'Muitas solicitações. Tente novamente mais tarde.');
  }
  const price = await env.DB.prepare(
    `SELECT pp.price_cents, pp.duration_months, pp.currency
     FROM plan_prices pp JOIN plans p ON p.code = pp.plan_id
     WHERE pp.plan_id = ? AND pp.duration_months = ? AND pp.active = 1 AND p.active = 1`
  ).bind(planId, durationMonths).first() as PlanPrice | null;
  if (!price || planId === 'municipal') {
    return errorResponse(400, 'Esse plano requer uma proposta comercial aprovada pelo administrador.');
  }
  const existing = await env.DB.prepare(
    `SELECT id FROM subscriptions WHERE user_id = ?
     AND status IN ('pending', 'payment_pending', 'active', 'overdue') LIMIT 1`
  ).bind(identity.uid).first();
  if (existing) return errorResponse(409, 'Já existe uma contratação em andamento ou ativa para esta conta.');
  const now = Date.now();
  const subscriptionId = crypto.randomUUID();
  const externalReference = `${identity.uid}.${planId}.${subscriptionId}`;
  const appUrl = new URL(request.url).origin;
  await env.DB.prepare(
    `INSERT INTO subscriptions
      (id, user_id, plan_id, status, amount_cents, currency, duration_months,
       external_reference, consented_at, consent_text, created_at, updated_at)
     VALUES (?, ?, ?, 'pending', ?, ?, ?, ?, ?, ?, ?, ?)`
  ).bind(
    subscriptionId,
    identity.uid,
    planId,
    price.price_cents,
    price.currency,
    price.duration_months,
    externalReference,
    now,
    `Autorizo assinatura recorrente do plano ${planId} por R$ ${(price.price_cents / 100).toFixed(2)} a cada ${price.duration_months} meses.`,
    now,
    now
  ).run();

  const providerResponse = await fetch(`${MP_API}/preapproval`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${env.MERCADOPAGO_ACCESS_TOKEN}`,
      'Content-Type': 'application/json',
      'X-Idempotency-Key': subscriptionId,
    },
    body: JSON.stringify({
      reason: `Saluve - plano ${planId}`,
      external_reference: externalReference,
      payer_email: identity.email,
      back_url: `${appUrl}/?billing=return`,
      auto_recurring: {
        frequency: price.duration_months,
        frequency_type: 'months',
        transaction_amount: price.price_cents / 100,
        currency_id: price.currency,
      },
      status: 'pending',
    }),
  });
  if (!providerResponse.ok) {
    await env.DB.prepare(
      `UPDATE subscriptions SET status = 'payment_pending', updated_at = ? WHERE id = ?`
    ).bind(Date.now(), subscriptionId).run();
    return errorResponse(502, 'O Mercado Pago não conseguiu iniciar a contratação. Nenhuma liberação foi feita.');
  }
  const preapproval = (await providerResponse.json()) as {
    id?: string;
    init_point?: string;
    sandbox_init_point?: string;
  };
  if (!preapproval.id) return errorResponse(502, 'O Mercado Pago retornou uma contratação sem identificador.');
  await env.DB.prepare(
    `UPDATE subscriptions SET mp_preapproval_id = ?, checkout_url = ?, updated_at = ? WHERE id = ?`
  ).bind(
    preapproval.id,
    env.MERCADOPAGO_MODE === 'sandbox' ? preapproval.sandbox_init_point || preapproval.init_point : preapproval.init_point,
    Date.now(),
    subscriptionId
  ).run();
  const checkoutUrl = env.MERCADOPAGO_MODE === 'sandbox'
    ? preapproval.sandbox_init_point || preapproval.init_point
    : preapproval.init_point;
  if (!checkoutUrl) return errorResponse(502, 'O Mercado Pago não retornou uma URL de autorização.');
  return json({ success: true, subscriptionId, checkoutUrl }, 201);
}

async function cancelSubscription(
  request: Request,
  env: BillingEnv,
  identity: FirebaseIdentity
): Promise<Response> {
  if (!isBillingEnabled(env)) return errorResponse(503, 'O gerenciamento da contratação está temporariamente indisponível.');
  if (!env.MERCADOPAGO_ACCESS_TOKEN) return errorResponse(503, 'A integração de pagamentos não está configurada.');
  const row = await env.DB.prepare(
    `SELECT id, mp_preapproval_id, status FROM subscriptions WHERE user_id = ?
     AND status IN ('pending', 'payment_pending', 'active', 'overdue') ORDER BY created_at DESC LIMIT 1`
  ).bind(identity.uid).first() as { id: string; mp_preapproval_id?: string; status: string } | null;
  if (!row) return errorResponse(404, 'Não há contratação cancelável.');
  if (row.mp_preapproval_id) {
    const response = await fetch(`${MP_API}/preapproval/${encodeURIComponent(row.mp_preapproval_id)}`, {
      method: 'PUT',
      headers: {
        Authorization: `Bearer ${env.MERCADOPAGO_ACCESS_TOKEN}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ status: 'cancelled' }),
    });
    if (!response.ok) return errorResponse(502, 'Não foi possível confirmar o cancelamento no Mercado Pago.');
  }
  const now = Date.now();
  await env.DB.prepare(
    `UPDATE subscriptions SET status = 'cancelled', cancelled_at = ?, updated_at = ?
     WHERE id = ? AND user_id = ?`
  ).bind(now, now, row.id, identity.uid).run();
  return json({ success: true, status: 'cancelled', effectiveAt: now });
}

async function hmacHex(secret: string, message: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const signature = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(message));
  return [...new Uint8Array(signature)].map((byte) => byte.toString(16).padStart(2, '0')).join('');
}

export async function validateMercadoPagoSignature(
  secret: string,
  signatureHeader: string | null,
  requestId: string | null,
  resourceId: string
): Promise<boolean> {
  if (!signatureHeader || !requestId || !resourceId) return false;
  const parts = Object.fromEntries(
    signatureHeader.split(',').map((part) => {
      const [key, ...rest] = part.trim().split('=');
      return [key, rest.join('=')];
    })
  );
  if (!parts.ts || !parts.v1 || !/^\d+$/.test(parts.ts)) return false;
  const timestamp = Number(parts.ts);
  if (Math.abs(Date.now() - timestamp) > 5 * 60 * 1000) return false;
  const manifest = `id:${resourceId};request-id:${requestId};ts:${parts.ts};`;
  return constantTimeEqual(await hmacHex(secret, manifest), parts.v1.toLowerCase());
}

async function processWebhook(request: Request, env: BillingEnv): Promise<Response> {
  if (!env.MERCADOPAGO_WEBHOOK_SECRET) {
    return errorResponse(503, 'Webhook não configurado: falta MERCADOPAGO_WEBHOOK_SECRET.');
  }
  const body = await readJson(request);
  if (!body) return errorResponse(400, 'Notificação inválida.');
  const url = new URL(request.url);
  const data = body.data as { id?: unknown } | undefined;
  const resourceId = String(data?.id || url.searchParams.get('data.id') || '');
  const requestId = request.headers.get('x-request-id');
  const valid = await validateMercadoPagoSignature(
    env.MERCADOPAGO_WEBHOOK_SECRET,
    request.headers.get('x-signature'),
    requestId,
    resourceId
  );
  if (!valid) return errorResponse(401, 'Assinatura da notificação inválida.');

  const type = typeof body.type === 'string' ? body.type : url.searchParams.get('type') || 'unknown';
  const eventId = `${type}:${resourceId}`;
  const receivedAt = Date.now();
  const insertion = await env.DB.prepare(
    `INSERT OR IGNORE INTO webhook_events
      (id, source, event_type, resource_id, request_id, received_at, status)
     VALUES (?, 'mercadopago', ?, ?, ?, ?, 'received')`
  ).bind(eventId, type, resourceId, requestId, receivedAt).run();
  if (!(insertion.meta?.changes)) {
    const old = await env.DB.prepare(
      'SELECT status FROM webhook_events WHERE id = ?'
    ).bind(eventId).first() as { status?: string } | null;
    if (old?.status === 'processed') return json({ success: true, duplicate: true });
  }

  try {
    if (type === 'payment') {
      await processPaymentWebhook(env, resourceId);
    } else if (type === 'subscription_preapproval') {
      await processPreapprovalWebhook(env, resourceId);
    }
    await env.DB.prepare(
      `UPDATE webhook_events SET status = 'processed', processed_at = ?, error_code = NULL WHERE id = ?`
    ).bind(Date.now(), eventId).run();
    return json({ success: true });
  } catch {
    await env.DB.prepare(
      `UPDATE webhook_events SET status = 'failed', attempts = attempts + 1, error_code = 'provider_or_match_failure'
       WHERE id = ?`
    ).bind(eventId).run();
    return errorResponse(502, 'Notificação recebida, mas não foi possível validar o estado no Mercado Pago.');
  }
}

async function processPreapprovalWebhook(env: BillingEnv, preapprovalId: string): Promise<void> {
  const response = await fetch(`${MP_API}/preapproval/${encodeURIComponent(preapprovalId)}`, {
    headers: { Authorization: `Bearer ${env.MERCADOPAGO_ACCESS_TOKEN || ''}` },
  });
  if (!response.ok) throw new Error('provider_lookup_failed');
  const provider = (await response.json()) as {
    id?: string;
    status?: string;
    external_reference?: string;
  };
  if (provider.id !== preapprovalId || !provider.external_reference) throw new Error('invalid_preapproval');
  const row = await env.DB.prepare(
    `SELECT id FROM subscriptions WHERE mp_preapproval_id = ? AND external_reference = ?`
  ).bind(preapprovalId, provider.external_reference).first();
  if (!row) throw new Error('subscription_not_found');
  const status = provider.status === 'authorized' ? 'payment_pending'
    : provider.status === 'cancelled' ? 'cancelled'
      : provider.status === 'paused' ? 'overdue'
        : 'pending';
  await env.DB.prepare(
    `UPDATE subscriptions SET status = ?, updated_at = ? WHERE id = ?`
  ).bind(status, Date.now(), row.id).run();
}

async function processPaymentWebhook(env: BillingEnv, paymentId: string): Promise<void> {
  const response = await fetch(`${MP_API}/v1/payments/${encodeURIComponent(paymentId)}`, {
    headers: { Authorization: `Bearer ${env.MERCADOPAGO_ACCESS_TOKEN || ''}` },
  });
  if (!response.ok) throw new Error('provider_lookup_failed');
  const payment = (await response.json()) as {
    id?: number | string;
    status?: string;
    transaction_amount?: number;
    currency_id?: string;
    external_reference?: string;
    preapproval_id?: string;
    payment_type_id?: string;
    date_approved?: string;
  };
  if (String(payment.id) !== paymentId || !payment.external_reference) throw new Error('invalid_payment');
  const subscription = await env.DB.prepare(
    `SELECT id, user_id, plan_id, amount_cents, currency, duration_months
     FROM subscriptions WHERE external_reference = ? AND mp_preapproval_id = ?`
  ).bind(payment.external_reference, payment.preapproval_id || '').first() as {
    id: string;
    user_id: string;
    plan_id: string;
    amount_cents: number;
    currency: string;
    duration_months: number;
  } | null;
  if (!subscription) throw new Error('subscription_not_found');
  const amountCents = Math.round((payment.transaction_amount || 0) * 100);
  if (amountCents !== subscription.amount_cents || payment.currency_id !== subscription.currency) {
    throw new Error('amount_or_currency_mismatch');
  }
  const now = Date.now();
  const status = payment.status === 'approved' ? 'approved'
    : payment.status === 'refunded' ? 'refunded'
      : payment.status === 'charged_back' ? 'chargeback'
        : payment.status === 'rejected' ? 'rejected'
          : 'pending';
  const inserted = await env.DB.prepare(
    `INSERT OR IGNORE INTO payments
      (id, user_id, subscription_id, mp_payment_id, amount_cents, currency,
       payment_method, status, paid_at, created_at, external_reference)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).bind(
    crypto.randomUUID(),
    subscription.user_id,
    subscription.id,
    paymentId,
    amountCents,
    payment.currency_id || '',
    payment.payment_type_id || 'unknown',
    status,
    payment.date_approved ? Date.parse(payment.date_approved) : null,
    now,
    payment.external_reference
  ).run();
  if (status !== 'approved' || !inserted.meta?.changes) return;
  const endsAt = now + subscription.duration_months * 30 * 86400000;
  await env.DB.prepare(
    `UPDATE subscriptions SET status = 'active', starts_at = COALESCE(starts_at, ?),
      ends_at = ?, next_payment_at = ?, updated_at = ? WHERE id = ?`
  ).bind(now, endsAt, endsAt, now, subscription.id).run();
}

export async function handleBillingRequest(
  request: Request,
  env: BillingEnv
): Promise<Response | null> {
  const { pathname } = new URL(request.url);
  if (!pathname.startsWith('/api/billing/') && pathname !== '/api/mercadopago/webhook') return null;
  if (pathname === '/api/billing/plans' && request.method === 'GET') {
    try {
      return await listPlans(env.DB);
    } catch {
      return errorResponse(503, 'Planos ainda não foram inicializados no D1.');
    }
  }
  if (pathname === '/api/mercadopago/webhook' && request.method === 'POST') {
    return processWebhook(request, env);
  }
  if (!isSafeOrigin(request)) return errorResponse(403, 'Origem não permitida.');
  if (pathname === '/api/billing/checkout' && request.method === 'POST') {
    const auth = await approvedIdentity(request);
    if ('response' in auth) return auth.response;
    return checkout(request, env, auth.identity);
  }
  if (pathname === '/api/billing/trial' && request.method === 'POST') {
    const auth = await requireIdentity(request);
    if ('response' in auth) return auth.response;
    return startTrial(request, env, auth.identity);
  }
  if (pathname === '/api/billing/subscription' && request.method === 'GET') {
    const auth = await requireIdentity(request);
    if ('response' in auth) return auth.response;
    return getSubscription(env.DB, auth.identity.uid);
  }
  if (pathname === '/api/billing/payments' && request.method === 'GET') {
    const auth = await requireIdentity(request);
    if ('response' in auth) return auth.response;
    const payments = await env.DB.prepare(
      `SELECT id, subscription_id AS subscriptionId, amount_cents AS amountCents,
        currency, payment_method AS paymentMethod, status, paid_at AS paidAt,
        created_at AS createdAt FROM payments WHERE user_id = ?
       ORDER BY created_at DESC LIMIT 50`
    ).bind(auth.identity.uid).all();
    return json({ success: true, payments: payments.results || [] });
  }
  if (pathname === '/api/billing/cancel' && request.method === 'POST') {
    const auth = await requireIdentity(request);
    if ('response' in auth) return auth.response;
    return cancelSubscription(request, env, auth.identity);
  }
  return errorResponse(404, 'Rota de cobrança não encontrada.');
}
