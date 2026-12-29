import assert from 'node:assert/strict';
import { webcrypto } from 'node:crypto';
import test from 'node:test';
import { handleAdminApi } from '../src/billing-api.ts';

const PROJECT = 'quadratic-infinity-zskhn';
const DATABASE = 'ai-studio-00310001-4a99-4660-ba34-a302c66dfd24';
const ADMIN_EMAIL = 'admin@example.test';

async function createFixture() {
  const idKey = await webcrypto.subtle.generateKey({
    name: 'RSASSA-PKCS1-v1_5',
    modulusLength: 2048,
    publicExponent: new Uint8Array([1, 0, 1]),
    hash: 'SHA-256',
  }, true, ['sign', 'verify']);
  const serviceKey = await webcrypto.subtle.generateKey({
    name: 'RSASSA-PKCS1-v1_5',
    modulusLength: 2048,
    publicExponent: new Uint8Array([1, 0, 1]),
    hash: 'SHA-256',
  }, true, ['sign', 'verify']);
  const publicJwk = await webcrypto.subtle.exportKey('jwk', idKey.publicKey);
  const servicePkcs8 = new Uint8Array(await webcrypto.subtle.exportKey('pkcs8', serviceKey.privateKey));
  const servicePem = `-----BEGIN PRIVATE KEY-----\n${Buffer.from(servicePkcs8).toString('base64')}\n-----END PRIVATE KEY-----`;
  const encode = (value) => Buffer.from(JSON.stringify(value)).toString('base64url');
  const header = encode({ alg: 'RS256', kid: 'test-kid' });
  const now = Math.floor(Date.now() / 1000);
  const payload = encode({
    aud: PROJECT,
    iss: `https://securetoken.google.com/${PROJECT}`,
    sub: 'admin-uid',
    user_id: 'admin-uid',
    email: ADMIN_EMAIL,
    email_verified: true,
    iat: now,
    exp: now + 3600,
  });
  const unsigned = `${header}.${payload}`;
  const signature = await webcrypto.subtle.sign(
    'RSASSA-PKCS1-v1_5',
    idKey.privateKey,
    new TextEncoder().encode(unsigned)
  );
  return {
    token: `${unsigned}.${Buffer.from(signature).toString('base64url')}`,
    publicJwk: { ...publicJwk, kid: 'test-kid' },
    servicePem,
  };
}

function requestWithToken(token, body) {
  return new Request('https://saluve.test/api/admin/firestore', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      Origin: 'https://saluve.test',
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(body),
  });
}

function serviceEnv(servicePem) {
  return {
    ADMIN_EMAIL,
    REMOVED_SERVICE_ACCOUNT: JSON.stringify({
      project_id: PROJECT,
      client_email: 'saluve-worker@example.test',
      private_key: servicePem,
    }),
  };
}

async function withFetch(fixture, handler, run) {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async (input, init = {}) => {
    const url = new URL(String(input));
    if (url.hostname === 'www.googleapis.com') {
      return Response.json({ keys: [fixture.publicJwk] });
    }
    if (url.href === 'https://oauth2.googleapis.com/token') {
      return Response.json({ access_token: 'fake-service-access-token' });
    }
    return handler(url, init);
  };
  try {
    return await run();
  } finally {
    globalThis.fetch = originalFetch;
  }
}

test('admin global reads require the configured principal and audited session', async () => {
  const fixture = await createFixture();
  await withFetch(fixture, () => {
    throw new Error('Firestore must not be called without the secret');
  }, async () => {
    const response = await handleAdminApi(
      requestWithToken(fixture.token, { operation: 'list', collection: 'patients', reason: 'teste ficticio' }),
      {}
    );
    assert.equal(response.status, 503);
  });
});

test('admin clinical data is withheld when the audit write fails', async () => {
  const fixture = await createFixture();
  const events = [];
  await withFetch(fixture, async (url, init) => {
    events.push(`${init.method || 'GET'} ${url.pathname}`);
    if (url.pathname.endsWith(':runQuery')) {
      return Response.json([{ document: {
          name: `projects/${PROJECT}/databases/${DATABASE}/documents/patients/fake-patient`,
          fields: {
            ownerId: { stringValue: 'owner-a' },
            patientId: { stringValue: 'fake-patient' },
          },
        } }]);
    }
    if (url.pathname.endsWith(':commit')) {
      return Response.json({ error: 'audit unavailable' }, { status: 503 });
    }
    throw new Error(`Unexpected request: ${url.href}`);
  }, async () => {
    const response = await handleAdminApi(
      requestWithToken(fixture.token, {
        operation: 'list',
        collection: 'patients',
        reason: 'Revisão de suporte fictícia',
      }),
      serviceEnv(fixture.servicePem)
    );
    assert.equal(response.status, 503);
    assert.deepEqual(events.map((entry) => entry.split(' ')[0]), ['POST']);
  });
});

test('admin clinical reads return data only after an audit containing patient and reason', async () => {
  const fixture = await createFixture();
  const events = [];
  await withFetch(fixture, async (url, init) => {
    events.push(`${init.method || 'GET'} ${url.pathname}`);
    if (url.pathname.endsWith(':runQuery')) {
      return Response.json([{ document: {
          name: `projects/${PROJECT}/databases/${DATABASE}/documents/patients/fake-patient`,
          fields: {
            ownerId: { stringValue: 'owner-a' },
            patientId: { stringValue: 'fake-patient' },
          },
        } }]);
    }
    if (url.pathname.endsWith('/audit_logs')) {
      const audit = JSON.parse(init.body);
      assert.equal(audit.fields.patientId.stringValue, 'fake-patient');
      assert.equal(audit.fields.reason.stringValue, 'Revisão de suporte fictícia');
      return Response.json({ name: 'fake-audit-log' });
    }
    if (url.pathname.endsWith(':commit')) { const body = JSON.parse(init.body); assert.equal(body.writes.length, 2); assert.match(body.writes[0].update.name, /audit_logs\//); assert.equal(body.writes[0].update.fields.action.stringValue, 'ADMIN_SESSION_OPEN'); assert.equal(body.writes[0].update.fields.reason.stringValue, 'Revisão de suporte fictícia'); assert.match(body.writes[1].update.name, /admin_access_sessions\//); assert.ok(body.writes[1].update.fields.expiresAt.timestampValue); return Response.json({ writeResults: [{}, {}] }); } if (url.pathname.includes('/admin_access_sessions/')) { return Response.json({}); } throw new Error(`Unexpected request: ${url.href}`);
  }, async () => {
    const response = await handleAdminApi(
      requestWithToken(fixture.token, {
        operation: 'list',
        collection: 'patients',
        reason: 'Revisão de suporte fictícia',
      }),
      serviceEnv(fixture.servicePem)
    );
    assert.equal(response.status, 200);
    const result = await response.json();
    assert.equal(result.documents[0].id, 'fake-patient');
    assert.deepEqual(events.map((entry) => entry.split(' ')[0]), ['POST', 'POST', 'POST']);
  });
});

test('origem nativa do APK passa do sameOrigin e origem externa nao', async () => { const apk = await handleAdminApi(new Request('https://worker.example/api/admin/firestore', { method: 'POST', headers: { Origin: 'https://localhost' }, body: '{}' }), {}); assert.equal(apk.status, 401); const evil = await handleAdminApi(new Request('https://worker.example/api/admin/firestore', { method: 'POST', headers: { Origin: 'https://evil.example' }, body: '{}' }), {}); assert.equal(evil.status, 403); });
