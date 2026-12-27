import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import test from 'node:test';
import {
  OFFICIAL_PLANS,
  normalizeBillingEmail,
  getTrialEnd,
  signatureEquals,
  verifyMpWebhookSignature,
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

test('email normalization is stable for trial uniqueness', () => {
  assert.equal(normalizeBillingEmail('  Pessoa@Exemplo.COM '), 'pessoa@exemplo.com');
  assert.equal(getTrialEnd(1_000), 1_000 + 5 * 86_400_000);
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
