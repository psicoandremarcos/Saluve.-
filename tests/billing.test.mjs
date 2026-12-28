import assert from 'node:assert/strict';
import { createHmac, generateKeyPairSync, sign as signJwt } from 'node:crypto';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import {
  OFFICIAL_PLANS,
  normalizeBillingEmail,
  getTrialEnd,
  signatureEquals,
  verifyMpWebhookSignature,
  isAllowedPlanCycle,
  isValidBrazilianTaxId,
  handleBillingApi, reconcileOwnSubscription,
} from '../src/billing-api.ts';

test('catalog fixes the four official plan names and capacities', () => {
  assert.deepEqual(
    OFFICIAL_PLANS.map(({ id, name, professionals, users, patients }) => [
      id,
      name,
      professionals,
      users,
      patients,
    ]),
    [
      ['individual', 'Individual', 1, 1, 50],
      ['professional', 'Profissional', 5, 10, 150],
      ['clinic', 'Clínica', 15, 25, 500],
      ['municipal', 'Municipal', null, null, null],
    ]
  );
});

test('migration seeds exactly the approved prices and does not repeat trials', () => {
  const migration = readFileSync(new URL('../migrations/0001_billing.sql', import.meta.url), 'utf8');
  const wrangler = JSON.parse(readFileSync(new URL('../wrangler.jsonc', import.meta.url), 'utf8'));
  assert.match(migration, /\('individual', 'Individual', 29700, 3, 1, 1, 50, 1\)/);
  assert.match(migration, /\('professional', 'Profissional', 59700, 3, 10, 5, 150, 1\)/);
  assert.match(migration, /\('clinic', 'Clínica', 99700, 3, 25, 15, 500, 1\)/);
  assert.match(migration, /\('clinic', 6, 169700, 'BRL', 1/);
  assert.match(migration, /'municipal', 'Municipal', NULL, NULL, NULL, NULL, NULL, 1/);
  assert.match(migration, /user_id TEXT NOT NULL UNIQUE/);
  assert.match(migration, /normalized_email TEXT NOT NULL UNIQUE/);
  assert.equal(wrangler.vars.BILLING_ENABLED, 'true');
  assert.equal(wrangler.vars.MERCADOPAGO_MODE, 'production');
  assert.equal(wrangler.vars.BILLING_ENFORCEMENT, 'true'); assert.ok(wrangler.vars.BILLING_GRANDFATHER_CUTOFF); assert.equal(wrangler.vars.BILLING_PIX_ENABLED, 'false');
});

test('only official billing cycles are accepted', () => {
  assert.equal(isAllowedPlanCycle('individual', 3), true);
  assert.equal(isAllowedPlanCycle('professional', 6), false);
  assert.equal(isAllowedPlanCycle('clinic', 6), true);
  assert.equal(isAllowedPlanCycle('municipal', 3), false);
});

test('email normalization is stable for trial uniqueness', () => {
  assert.equal(normalizeBillingEmail('  Pessoa@Exemplo.COM '), 'pessoa@exemplo.com');
  assert.equal(getTrialEnd(1_000), 1_000 + 5 * 86_400_000);
});

test('Brazilian CPF/CNPJ validation rejects malformed and repeated digits', () => {
  assert.equal(isValidBrazilianTaxId('529.982.247-25'), true);
  assert.equal(isValidBrazilianTaxId('11.222.333/0001-81'), true);
  assert.equal(isValidBrazilianTaxId('111.111.111-11'), false);
  assert.equal(isValidBrazilianTaxId('529.982.247-24'), false);
  assert.equal(isValidBrazilianTaxId('123456'), false);
});

test('constant-time comparison rejects different lengths and values', () => {
  assert.equal(signatureEquals('abcd', 'abcd'), true);
  assert.equal(signatureEquals('abcd', 'abc'), false);
  assert.equal(signatureEquals('abcd', 'abce'), false);
});

test('Mercado Pago webhook signature validates signed event manifests', async () => {
  const secret = 'local-test-secret';
  const requestId = 'request-123';
  const resourceId = 'event-456';
  const ts = Math.floor(Date.now() / 1000).toString();
  const manifest = `id:${resourceId};request-id:${requestId};ts:${ts};`;
  const v1 = createHmac('sha256', secret).update(manifest).digest('hex');

  assert.equal(
    await verifyMpWebhookSignature(secret, `ts=${ts},v1=${v1}`, requestId, resourceId),
    true
  );
  assert.equal(
    await verifyMpWebhookSignature(secret, `ts=${ts},v1=${v1}`, requestId, 'other-event'),
    false
  );
});

test('Mercado Pago webhook rejects missing or stale signature metadata', async () => {
  assert.equal(await verifyMpWebhookSignature('secret', null, 'request', 'event'), false);
  assert.equal(
    await verifyMpWebhookSignature('secret', 'ts=1,v1=00', 'request', 'event'),
    false
  );
});

function signedIdentity(email = 'billing-user@example.com') {
  const { privateKey, publicKey } = generateKeyPairSync('rsa', { modulusLength: 2048 });
  const jwk = { ...publicKey.export({ format: 'jwk' }), kid: 'billing-test-key' };
  const now = Math.floor(Date.now() / 1000);
  const encode = (value) => Buffer.from(JSON.stringify(value)).toString('base64url');
  const header = encode({ alg: 'RS256', kid: jwk.kid, typ: 'JWT' });
  const claims = encode({
    aud: 'quadratic-infinity-zskhn',
    iss: 'https://securetoken.google.com/quadratic-infinity-zskhn',
    sub: 'billing-test-user',
    user_id: 'billing-test-user',
    email,
    email_verified: true,
    iat: now,
    exp: now + 3600,
  });
  const body = `${header}.${claims}`;
  const token = `${body}.${signJwt('RSA-SHA256', Buffer.from(body), privateKey).toString('base64url')}`;
  return { token, jwk };
}

class BillingDbMock {
  calls = [];
  trialConflict = false;
  subscription = null;
  webhookStatus = 'processed';
  webhookChanges = 1;
  firstResolver = null;

  prepare(sql) {
    const db = this;
    const query = { sql, args: [] };
    return {
      bind(...args) { query.args = args; return this; },
      async run() {
        db.calls.push(query);
        if (sql.includes('INSERT INTO trial_enrollments') && db.trialConflict) {
          throw new Error('UNIQUE constraint failed: trial_enrollments.user_id');
        }
        if (sql.includes('INSERT OR IGNORE INTO webhook_events')) return { meta: { changes: db.webhookChanges } };
        return { meta: { changes: 1 } };
      },
      async first() {
        db.calls.push(query);
        if (db.firstResolver) return db.firstResolver(sql, query.args);
        if (sql.includes('COUNT(*) AS n')) return { n: 1 };
        if (sql.includes('billing_registrations')) return { user_id: 'billing-test-user' };
        if (sql.includes('plan_prices')) return { price_cents: 29700, currency: 'BRL', duration_months: 3 };
        if (sql.includes('SELECT id, mp_preapproval_id')) return db.subscription;
        if (sql.includes('SELECT status FROM webhook_events')) return { status: db.webhookStatus };
        return null;
      },
      async all() { db.calls.push(query); return { results: [] }; },
    };
  }
}

async function withBillingEnvironment(run, { email, db = new BillingDbMock(), fetchMercadoPago, fetchFirestore } = {}) {
  const previousFetch = globalThis.fetch;
  const identity = signedIdentity(email);
  const providerCalls = [];
  globalThis.fetch = async (input, init = {}) => {
    const url = String(input);
    if (url.includes('securetoken@system.gserviceaccount.com')) {
      return Response.json({ keys: [identity.jwk] });
    }
    if (url.includes('/documents/users/')) {
      return Response.json({ fields: { status: { stringValue: 'approved' } } });
    }
    if (url.includes('/documents/admins/')) {
      return new Response(null, { status: 404 });
    }
    if (url.includes('/documents:runQuery')) {
      return fetchFirestore ? fetchFirestore(url, init) : Response.json([]);
    }
    if (url.includes('api.mercadopago.com')) {
      providerCalls.push({ url, method: init.method || 'GET', body: init.body });
      return fetchMercadoPago
        ? fetchMercadoPago(url, init)
        : Response.json({ id: 'mp-preapproval-1', sandbox_init_point: 'https://www.mercadopago.com.br/sandbox/subscription' });
    }
    throw new Error(`Unexpected network request: ${url}`);
  };
  const env = {
    DB: db,
    BILLING_ENABLED: 'true',
    BILLING_ENFORCEMENT: 'true',
    MERCADOPAGO_MODE: 'sandbox',
    MERCADOPAGO_ACCESS_TOKEN: 'test-token',
    MERCADOPAGO_WEBHOOK_SECRET: 'local-webhook-secret',
  };
  try {
    await run({ identity, db, env, providerCalls });
  } finally {
    globalThis.fetch = previousFetch;
  }
}

test('trial endpoint creates five days without calling Mercado Pago and rejects reuse', async () => {
  await withBillingEnvironment(async ({ identity, db, env, providerCalls }) => {
    const request = new Request('https://saluve.test/api/billing/trial', {
      method: 'POST',
      headers: { Authorization: `Bearer ${identity.token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ planId: 'individual' }),
    });
    const response = await handleBillingApi(request, env);
    assert.equal(response.status, 201);
    const result = await response.json();
    assert.equal(result.trial.endsAt - result.trial.startsAt, 5 * 86_400_000);
    assert.equal(providerCalls.length, 0);

    db.trialConflict = true;
    const repeated = await handleBillingApi(new Request('https://saluve.test/api/billing/trial', {
      method: 'POST',
      headers: { Authorization: `Bearer ${identity.token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ planId: 'individual' }),
    }), env);
    assert.equal(repeated.status, 409);
  });
});

test('checkout requires explicit consent and only creates a hosted sandbox checkout', async () => {
  await withBillingEnvironment(async ({ identity, db, env, providerCalls }) => {
    const requestFor = (consent) => new Request('https://saluve.test/api/billing/checkout', {
      method: 'POST',
      headers: { Authorization: `Bearer ${identity.token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ planId: 'individual', durationMonths: 3, consent }),
    });
    const denied = await handleBillingApi(requestFor(false), env);
    assert.equal(denied.status, 400);
    assert.equal(providerCalls.length, 0);
    assert.equal(db.calls.some(({ sql }) => sql.includes('INSERT INTO subscriptions')), false);

    const created = await handleBillingApi(requestFor(true), env);
    assert.equal(created.status, 201);
    const body = await created.json();
    assert.equal(body.checkoutUrl, 'https://www.mercadopago.com.br/sandbox/subscription');
    assert.equal(providerCalls.length, 1);
    const saved = db.calls.find(({ sql }) => sql.includes('INSERT INTO subscriptions'));
    assert.equal(saved.args[7] > 0, true);
    assert.match(saved.args[8], /R\$ 297\.00 a cada 3 meses/);
  });
});

test('disabled billing stays dormant without D1 access or Mercado Pago calls', async () => {
  await withBillingEnvironment(async ({ identity, db, env, providerCalls }) => {
    env.BILLING_ENABLED = 'false';
    env.BILLING_ENFORCEMENT = 'false';

    const status = await handleBillingApi(new Request('https://saluve.test/api/billing/status'), env);
    assert.deepEqual(await status.json(), {
      success: true,
      billingEnabled: false,
      enforcementEnabled: false,
    });

    const catalog = await handleBillingApi(new Request('https://saluve.test/api/billing/plans'), env);
    assert.deepEqual(await catalog.json(), { success: true, available: false, plans: [] });

    const checkout = await handleBillingApi(new Request('https://saluve.test/api/billing/checkout', {
      method: 'POST',
      headers: { Authorization: `Bearer ${identity.token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ planId: 'individual', durationMonths: 3, consent: true }),
    }), env);
    assert.equal(checkout.status, 503);
    assert.match((await checkout.json()).error, /em breve/i);

    const webhook = await handleBillingApi(new Request('https://saluve.test/api/mercadopago/webhook', {
      method: 'POST',
      body: '{}',
    }), env);
    assert.equal(webhook.status, 401); // sem assinatura: nao confirma recebimento

    const access = await handleBillingApi(new Request('https://saluve.test/api/billing/access', {
      headers: { Authorization: `Bearer ${identity.token}` },
    }), env);
    assert.equal((await access.json()).access.allowed, true);
    assert.equal(db.calls.length, 0);
    assert.equal(providerCalls.length, 0);
  });
});

test('missing D1 billing tables return a controlled service-unavailable response', async () => {
  const db = { prepare() { throw new Error('no such table: subscriptions'); } };
  await withBillingEnvironment(async ({ identity, env }) => {
    const response = await handleBillingApi(new Request('https://saluve.test/api/billing/subscription', {
      headers: { Authorization: `Bearer ${identity.token}` },
    }), env);
    assert.equal(response.status, 503);
    assert.match((await response.json()).error, /temporariamente indisponível/i);
  }, { db });
});

test('subscription reads are scoped to the authenticated user', async () => {
  await withBillingEnvironment(async ({ identity, db, env }) => {
    const response = await handleBillingApi(new Request('https://saluve.test/api/billing/subscription', {
      headers: { Authorization: `Bearer ${identity.token}` },
    }), env);
    assert.equal(response.status, 200);
    const scoped = db.calls.filter(({ sql }) => sql.includes('WHERE user_id = ?'));
    assert.ok(scoped.length >= 4);
    assert.ok(scoped.every(({ args }) => args[0] === 'billing-test-user'));
  });
});

test('webhook rejects unsigned requests before contacting Mercado Pago', async () => {
  await withBillingEnvironment(async ({ env, providerCalls }) => {
    const response = await handleBillingApi(new Request('https://saluve.test/api/mercadopago/webhook?type=payment&data.id=42', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-request-id': 'req-1' },
      body: JSON.stringify({ type: 'payment', data: { id: '42' } }),
    }), env);
    assert.equal(response.status, 401);
    assert.equal(providerCalls.length, 0);
  });
});

test('admin overview is denied to a regular authenticated user', async () => {
  await withBillingEnvironment(async ({ identity, env }) => {
    const response = await handleBillingApi(new Request('https://saluve.test/api/billing/admin/overview', {
      headers: { Authorization: `Bearer ${identity.token}` },
    }), env);
    assert.equal(response.status, 403);
  });
});

test('cancellation waits for Mercado Pago confirmation before updating the account', async () => {
  const db = new BillingDbMock();
  db.firstResolver = (sql) => sql.includes('SELECT id, mp_preapproval_id')
    ? { id: 'sub-1', mp_preapproval_id: 'mp-preapproval-1' }
    : null;
  await withBillingEnvironment(async ({ identity, env, providerCalls }) => {
    const response = await handleBillingApi(new Request('https://saluve.test/api/billing/cancel', {
      method: 'POST',
      headers: { Authorization: `Bearer ${identity.token}`, 'Content-Type': 'application/json' },
      body: '{}',
    }), env);
    assert.equal(response.status, 200);
    assert.equal(providerCalls[0].method, 'PUT');
    assert.match(providerCalls[0].body, /cancelled/);
    assert.ok(db.calls.some(({ sql }) => sql.includes("SET status = 'cancelled'")));
  }, { db });
});

test('renewal checkout creates a new hosted authorization after cancellation', async () => {
  await withBillingEnvironment(async ({ identity, db, env, providerCalls }) => {
    const response = await handleBillingApi(new Request('https://saluve.test/api/billing/renew', {
      method: 'POST',
      headers: { Authorization: `Bearer ${identity.token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ planId: 'individual', durationMonths: 3, consent: true }),
    }), env);
    assert.equal(response.status, 201);
    assert.equal(providerCalls.length, 1);
    assert.ok(db.calls.some(({ sql, args }) => sql.includes('INSERT INTO billing_rate_limits') && args[1] === 'renewal'));
  });
});

test('plan change requires renewed consent and leaves existing terms until provider confirmation', async () => {
  const db = new BillingDbMock();
  db.firstResolver = (sql) => {
    if (sql.includes('billing_registrations')) return { user_id: 'billing-test-user' };
    if (sql.includes('COUNT(*) AS n')) return { n: 1 };
    if (sql.includes('plan_prices')) return { price_cents: 59700, currency: 'BRL' };
    if (sql.includes("status = 'active' AND ends_at >")) return { id: 'sub-active', mp_preapproval_id: 'mp-preapproval-1' };
    return null;
  };
  await withBillingEnvironment(async ({ identity, env, providerCalls }) => {
    const response = await handleBillingApi(new Request('https://saluve.test/api/billing/change-plan', {
      method: 'POST',
      headers: { Authorization: `Bearer ${identity.token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ planId: 'professional', durationMonths: 3, consent: true }),
    }), env);
    assert.equal(response.status, 202);
    assert.equal((await response.json()).status, 'pending_confirmation');
    assert.equal(providerCalls[0].method, 'PUT');
    const change = db.calls.find(({ sql }) => sql.includes('INSERT INTO subscription_changes'));
    assert.equal(change.args[3], 'professional');
    assert.equal(change.args[4], 59700);
    assert.match(change.args[7], /Autorizo a mudança/);
    assert.equal(db.calls.some(({ sql }) => sql.includes('UPDATE subscriptions SET plan_id')), false);
  }, { db });
});

test('valid signed payment webhook records approval idempotently', async () => {
  const db = new BillingDbMock();
  db.firstResolver = (sql) => {
    if (sql.includes('FROM subscriptions')) return {
        id: 'sub-1',
        user_id: 'billing-test-user',
        plan_id: 'individual',
        amount_cents: 29700,
        currency: 'BRL',
        duration_months: 3,
      external_reference: 'billing-test-user.individual.sub-1',
      mp_preapproval_id: 'mp-preapproval-1',
      };
    if (sql.includes('FROM webhook_events')) return { status: db.webhookStatus };
    return null;
  };
  let providerLookups = 0;
  await withBillingEnvironment(async ({ env, providerCalls }) => {
    const requestId = 'request-payment-1';
    const resourceId = 'payment-1';
    const ts = Math.floor(Date.now() / 1000).toString();
    const manifest = `id:${resourceId};request-id:${requestId};ts:${ts};`;
    const signature = createHmac('sha256', env.MERCADOPAGO_WEBHOOK_SECRET).update(manifest).digest('hex');
    const createRequest = () => new Request(`https://saluve.test/api/mercadopago/webhook?type=payment&data.id=${resourceId}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-request-id': requestId, 'x-signature': `ts=${ts},v1=${signature}` },
      body: JSON.stringify({ type: 'payment', data: { id: resourceId } }),
    });

    test('valid signature with mismatched payment terms never activates the subscription', async () => {
      const db = new BillingDbMock();
      db.firstResolver = (sql) => {
        if (sql.includes('FROM subscriptions')) {
          return {
            id: 'sub-1',
            user_id: 'billing-test-user',
            plan_id: 'individual',
            amount_cents: 29700,
            currency: 'BRL',
            duration_months: 3,
          external_reference: 'billing-test-user.individual.sub-1',
          mp_preapproval_id: 'mp-preapproval-1',
          };
        }
        return null;
      };
      await withBillingEnvironment(async ({ env }) => {
        const requestId = 'request-payment-bad';
        const resourceId = 'payment-bad';
        const ts = Math.floor(Date.now() / 1000).toString();
        const manifest = `id:${resourceId};request-id:${requestId};ts:${ts};`;
        const signature = createHmac('sha256', env.MERCADOPAGO_WEBHOOK_SECRET).update(manifest).digest('hex');
        const response = await handleBillingApi(new Request(`https://saluve.test/api/mercadopago/webhook?type=payment&data.id=${resourceId}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'x-request-id': requestId, 'x-signature': `ts=${ts},v1=${signature}` },
          body: JSON.stringify({ type: 'payment', data: { id: resourceId } }),
        }), env);
        assert.equal(response.status, 502);
        assert.equal(db.calls.some(({ sql }) => sql.includes("SET status = 'active'")), false);
      }, {
        db,
        fetchMercadoPago: async (url) => url.includes('/v1/payments/')
          ? Response.json({
              id: 'payment-bad',
              status: 'approved',
              transaction_amount: 1,
              currency_id: 'BRL',
              external_reference: 'billing-test-user.individual.sub-1',
              preapproval_id: 'mp-preapproval-1',
            })
          : Response.json({}),
      });
    });
    const first = await handleBillingApi(createRequest(), env);
    assert.equal(first.status, 200);
    assert.ok(db.calls.some(({ sql }) => sql.includes('INSERT INTO payments')));
    assert.ok(db.calls.some(({ sql }) => sql.includes("SET status = 'active'")));
    db.webhookChanges = 0;
    db.webhookStatus = 'processed';
    const duplicate = await handleBillingApi(createRequest(), env);
    assert.equal(duplicate.status, 200);
    assert.equal((await duplicate.json()).duplicate, true);
    providerLookups = providerCalls.length;
    assert.equal(providerLookups, 1);
  }, {
    db,
    fetchMercadoPago: async (url) => {
      if (url.includes('/v1/payments/')) {
        providerLookups += 1;
        return Response.json({
          id: 'payment-1',
          status: 'approved',
          transaction_amount: 297,
          currency_id: 'BRL',
          external_reference: 'billing-test-user.individual.sub-1',
          preapproval_id: 'mp-preapproval-1',
          payment_type_id: 'credit_card',
          date_approved: new Date().toISOString(),
        });
      }
      return Response.json({});
    },
  });
});

test('expired trials are denied, and patient limit checks use only owner identifiers', async () => {
  const db = new BillingDbMock();
  db.firstResolver = (sql) => {
    if (sql.includes('FROM trial_enrollments')) {
      return { id: 'trial-1', planId: 'individual', startsAt: 1, endsAt: 2, status: 'trial' };
    }
    if (sql.includes('FROM subscriptions WHERE user_id')) return null;
    if (sql.includes('billing_settings')) return { value: '0' };
    if (sql.includes('FROM plans')) return { professionals: 1, users: 1, patients: 50 };
    return null;
  };
  await withBillingEnvironment(async ({ identity, env }) => {
    const access = await handleBillingApi(new Request('https://saluve.test/api/billing/access', {
      headers: { Authorization: `Bearer ${identity.token}` },
    }), env);
    assert.equal((await access.json()).access.allowed, false);
    const limits = await handleBillingApi(new Request('https://saluve.test/api/billing/limits/check?metric=patients', {
      headers: { Authorization: `Bearer ${identity.token}` },
    }), env);
    assert.equal(limits.status, 403);
  }, { db });

  db.firstResolver = (sql) => {
    if (sql.includes('FROM trial_enrollments')) return null;
    if (sql.includes('FROM subscriptions WHERE user_id')) {
      return { id: 'sub-1', planId: 'individual', status: 'active', endsAt: Date.now() + 86_400_000 };
    }
    if (sql.includes('billing_settings')) return { value: '0' };
    if (sql.includes('FROM plans')) return { professionals: 1, users: 1, patients: 50 };
    return null;
  };
  await withBillingEnvironment(async ({ identity, env }) => {
    const response = await handleBillingApi(new Request('https://saluve.test/api/billing/limits/check?metric=patients', {
      headers: { Authorization: `Bearer ${identity.token}` },
    }), env);
    assert.equal(response.status, 200);
    assert.equal((await response.json()).allowed, false);
  }, {
    db,
    fetchFirestore: (_url, init) => {
      const query = JSON.parse(init.body);
      assert.deepEqual(query.structuredQuery.select.fields, [{ fieldPath: 'ownerId' }]);
      assert.equal(query.structuredQuery.where.fieldFilter.value.stringValue, 'billing-test-user');
      return Response.json(Array.from({ length: 50 }, (_, index) => ({ document: { name: `patient-${index}` } })));
    },
  });
});

test('admin can load billing overview while user rules remain server-protected', async () => {
  await withBillingEnvironment(async ({ identity, env }) => {
    const response = await handleBillingApi(new Request('https://saluve.test/api/billing/admin/overview', {
      headers: { Authorization: `Bearer ${identity.token}` },
    }), env);
    assert.equal(response.status, 200);
    const result = await response.json();
    assert.deepEqual(result.users, []);
    assert.deepEqual(result.payments, []);
  }, { email: 'andremarcos.am11@gmail.com' });
});

test('webhook assinado com billing desligado e confirmado sem gravar nem liberar acesso', async () => {
  await withBillingEnvironment(async ({ db, providerCalls, env }) => { env.BILLING_ENABLED = 'false';
    const ts = Math.floor(Date.now() / 1000).toString();
    const manifest = `id:123;request-id:req-1;ts:${ts};`;
    const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(env.MERCADOPAGO_WEBHOOK_SECRET), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
    const sig = [...new Uint8Array(await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(manifest)))].map((b) => b.toString(16).padStart(2, '0')).join('');
    const response = await handleBillingApi(new Request('https://saluve.test/api/mercadopago/webhook', {
      method: 'POST', headers: { 'content-type': 'application/json', 'x-signature': `ts=${ts},v1=${sig}`, 'x-request-id': 'req-1' },
      body: JSON.stringify({ type: 'payment', action: 'payment.created', data: { id: '123' } }),
    }), env);
    assert.equal(response.status, 200);
    assert.equal((await response.json()).ignored, 'billing_disabled');
    assert.equal(db.calls.length, 0);
    assert.equal(providerCalls.length, 0);
  });
});
test('reconciliacao server-side confirma preapproval e busca pagamentos na API oficial', async () => {
  await withBillingEnvironment(async ({ db, providerCalls, env }) => {
    db.firstResolver = (sql) => {
      if (sql.includes('SELECT mp_preapproval_id, external_reference')) return { mp_preapproval_id: 'mp-preapproval-1', external_reference: 'billing-test-user.individual.sub-1' };
      if (sql.includes('WHERE external_reference = ?') || sql.includes('WHERE mp_preapproval_id = ?')) return { id: 'sub-1', amount_cents: 29700, currency: 'BRL', duration_months: 3, mp_preapproval_id: 'mp-preapproval-1', external_reference: 'billing-test-user.individual.sub-1' };
      return null;
    };
    const ok = await reconcileOwnSubscription(env, { uid: 'user-1', email: 'a@test', token: 't' }, true);
    assert.equal(ok, true);
    assert.ok(providerCalls.some((c) => c.url.includes('/preapproval/mp-preapproval-1')));
    assert.ok(providerCalls.some((c) => c.url.includes('/v1/payments/search?external_reference=billing-test-user.individual.sub-1')));
  }, { fetchMercadoPago: async (url) => url.includes('/v1/payments/search')
    ? Response.json({ results: [] })
    : Response.json({ id: 'mp-preapproval-1', status: 'authorized', external_reference: 'billing-test-user.individual.sub-1', payer_email: 'test@testuser.com', auto_recurring: { transaction_amount: 297, currency_id: 'BRL', frequency: 3, frequency_type: 'months' } }) });
});
