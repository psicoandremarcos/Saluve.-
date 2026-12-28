// Seção 14 — testes de isolamento no Firestore Emulator (dados 100% fictícios).
// Executar com: npm run test:rules:emulator
import { readFileSync } from 'node:fs';
import { test, before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { initializeTestEnvironment, assertFails, assertSucceeds } from '@firebase/rules-unit-testing';
import { doc, setDoc, getDoc, updateDoc, deleteDoc, collection, query, where, getDocs, writeBatch, Timestamp } from 'firebase/firestore';

const A = 'profissional-a';
const B = 'profissional-b';
const C = 'profissional-vinculado';
const ADMIN = 'admin-principal';
const ADMIN_EMAIL = 'andremarcos.am11@gmail.com';
const PATIENT = 'paciente-ficticio-1';
const SHARED = 'paciente-ficticio-compartilhado';
const LEGACY = 'paciente-ficticio-legado';
const CLINICAL = ['anamneses','evolutions','evaluations','reports','aba_programs','aba_sessions','aba_trials','screenings','atendimento_sessoes','appointments','financial_entries','documents'];
let env;
const db = (uid, email) => env.authenticatedContext(uid, { email: email || uid + '@teste.invalid', email_verified: true }).firestore();
const now = () => new Date().toISOString();
const patientDoc = (id, extra = {}) => ({ patientId: id, name: 'Paciente Fictício', status: 'active', ownerId: A, createdBy: A, assignedProfessionalIds: [], clinicId: 'clinica-ficticia-1', institutionId: 'municipio-ficticio-1', createdAt: now(), updatedAt: now(), ...extra });

before(async () => {
  env = await initializeTestEnvironment({
    projectId: 'demo-saluve-secao14',
    firestore: { rules: readFileSync(new URL('../firestore.rules', import.meta.url), 'utf8'), host: '127.0.0.1', port: 8080 },
  });
});
after(async () => { await env.cleanup(); });
beforeEach(async () => {
  await env.clearFirestore();
  await env.withSecurityRulesDisabled(async (ctx) => {
    const d = ctx.firestore();
    for (const uid of [A, B, C]) await setDoc(doc(d, 'users', uid), { uid, email: uid + '@teste.invalid', role: 'professional', status: 'approved', plan: 'pro', clinicId: 'clinica-ficticia-1', createdAt: now(), updatedAt: now() });
    await setDoc(doc(d, 'users', ADMIN), { uid: ADMIN, email: ADMIN_EMAIL, role: 'admin', status: 'approved', plan: 'pro', createdAt: now(), updatedAt: now() });
    await setDoc(doc(d, 'admins', ADMIN), { uid: ADMIN, email: ADMIN_EMAIL, createdAt: now() });
    await setDoc(doc(d, 'patients', PATIENT), patientDoc(PATIENT));
    await setDoc(doc(d, 'patients', SHARED), patientDoc(SHARED, { assignedProfessionalIds: [C] }));
    await setDoc(doc(d, 'patients', LEGACY), { name: 'Legado Fictício', status: 'active', ownerId: A, createdAt: now(), updatedAt: now() });
    for (const col of CLINICAL) await setDoc(doc(d, col, 'doc-ficticio'), { patientId: PATIENT, ownerId: A, createdBy: A, assignedProfessionalIds: [], clinicId: 'clinica-ficticia-1', title: 'Fictício', createdAt: now(), updatedAt: now() });
    await setDoc(doc(d, 'audit_logs', 'log-ficticio'), { actorUid: ADMIN, actorEmail: ADMIN_EMAIL, action: 'admin_clinical_read', patientId: PATIENT, reason: 'teste fictício', createdAt: now() });
  });
});

test('A acessa o próprio paciente e B não localiza nem abre por ID', async () => {
  await assertSucceeds(getDoc(doc(db(A), 'patients', PATIENT)));
  await assertFails(getDoc(doc(db(B), 'patients', PATIENT)));
  const mine = await assertSucceeds(getDocs(query(collection(db(A), 'patients'), where('ownerId', '==', A))));
  assert.ok(mine.docs.some((d) => d.id === PATIENT));
  await assertFails(getDocs(query(collection(db(B), 'patients'), where('ownerId', '==', A))));
  const assignedToB = await assertSucceeds(getDocs(query(collection(db(B), 'patients'), where('assignedProfessionalIds', 'array-contains', B))));
  assert.equal(assignedToB.size, 0);
});

test('B não cria filho, não altera e não exclui dados clínicos de A em nenhum módulo', async () => {
  for (const col of CLINICAL) {
    await assertSucceeds(getDoc(doc(db(A), col, 'doc-ficticio')));
    await assertFails(getDoc(doc(db(B), col, 'doc-ficticio')));
    await assertFails(setDoc(doc(db(B), col, 'invasao'), { patientId: PATIENT, ownerId: B, createdBy: B, assignedProfessionalIds: [B], title: 'x', createdAt: now(), updatedAt: now() }));
    await assertFails(updateDoc(doc(db(B), col, 'doc-ficticio'), { title: 'alterado' }));
    await assertFails(deleteDoc(doc(db(B), col, 'doc-ficticio')));
  }
  await assertFails(updateDoc(doc(db(B), 'patients', PATIENT), { name: 'alterado' }));
  await assertFails(deleteDoc(doc(db(B), 'patients', PATIENT)));
});

test('mesmo clinicId/institutionId sem vínculo não concede acesso; vínculo explícito concede só ao vinculado', async () => {
  await assertFails(getDoc(doc(db(B), 'patients', SHARED)));
  await assertSucceeds(getDoc(doc(db(C), 'patients', SHARED)));
  await assertFails(getDoc(doc(db(C), 'patients', PATIENT)));
  await assertFails(updateDoc(doc(db(C), 'patients', SHARED), { assignedProfessionalIds: [C, B] }));
  await assertFails(updateDoc(doc(db(B), 'patients', PATIENT), { assignedProfessionalIds: [B] }));
});

test('documento legado sem novos campos continua acessível ao dono e negado a terceiros', async () => {
  await assertSucceeds(getDoc(doc(db(A), 'patients', LEGACY)));
  await assertFails(getDoc(doc(db(B), 'patients', LEGACY)));
});

test('admin não lê dado clínico direto pelo cliente e comum não se autopromove', async () => {
  await assertFails(getDoc(doc(db(ADMIN, ADMIN_EMAIL), 'patients', PATIENT)));
  await assertFails(getDoc(doc(db(ADMIN, ADMIN_EMAIL), 'anamneses', 'doc-ficticio')));
  await assertFails(setDoc(doc(db(B), 'admins', B), { uid: B, email: B + '@teste.invalid' }));
  await assertFails(updateDoc(doc(db(B), 'users', B), { role: 'admin' }));
  await assertFails(updateDoc(doc(db(B), 'users', B), { status: 'approved', plan: 'enterprise' }));
});

test('audit_logs é ilegível/imutável para profissional comum e não aceita forja de ator', async () => {
  await assertFails(getDoc(doc(db(A), 'audit_logs', 'log-ficticio')));
  await assertFails(updateDoc(doc(db(A), 'audit_logs', 'log-ficticio'), { action: 'apagado' }));
  await assertFails(deleteDoc(doc(db(A), 'audit_logs', 'log-ficticio')));
  await assertFails(setDoc(doc(db(B), 'audit_logs', 'forjado'), { actorUid: ADMIN, actorEmail: ADMIN_EMAIL, action: 'admin_clinical_read', patientId: PATIENT, createdAt: now() }));
});

const openSession = async (uid, email, minutes = 4) => {
  const d = db(uid, email); const batch = writeBatch(d);
  const auditId = 'auditoria-sessao-' + Math.random().toString(36).slice(2, 10);
  batch.set(doc(d, 'audit_logs', auditId), { actorUid: uid, actorEmail: email, action: 'ADMIN_SESSION_OPEN', targetType: 'patients', targetId: PATIENT, patientId: PATIENT, reason: 'suporte ficticio', createdAt: now() });
  batch.set(doc(d, 'admin_access_sessions', uid), { actorUid: uid, actorEmail: email, reason: 'suporte ficticio', auditId, createdAt: now(), expiresAt: Timestamp.fromMillis(Date.now() + minutes * 60000) });
  return batch.commit();
};
test('sessao administrativa auditada: sem sessao nega, com sessao valida acessa, expirada nega', async () => {
  await assertFails(getDoc(doc(db(ADMIN, ADMIN_EMAIL), 'patients', PATIENT)));
  await assertFails(getDocs(collection(db(ADMIN, ADMIN_EMAIL), 'users')));
  // sessao sem auditoria atomica e negada
  await assertFails(setDoc(doc(db(ADMIN, ADMIN_EMAIL), 'admin_access_sessions', ADMIN), { actorUid: ADMIN, actorEmail: ADMIN_EMAIL, reason: 'x', auditId: 'inexistente-123', createdAt: now(), expiresAt: Timestamp.fromMillis(Date.now() + 240000) }));
  // profissional comum nao abre sessao nem forja auditoria
  await assertFails(openSession(B, B + '@teste.invalid'));
  await assertFails(setDoc(doc(db(B), 'audit_logs', 'forjado-2'), { actorUid: B, actorEmail: B + '@teste.invalid', action: 'ADMIN_SESSION_OPEN', reason: 'x', createdAt: now() }));
  await assertSucceeds(openSession(ADMIN, ADMIN_EMAIL));
  await assertSucceeds(getDoc(doc(db(ADMIN, ADMIN_EMAIL), 'patients', PATIENT)));
  await assertSucceeds(getDoc(doc(db(ADMIN, ADMIN_EMAIL), 'anamneses', 'doc-ficticio')));
  await assertSucceeds(getDocs(collection(db(ADMIN, ADMIN_EMAIL), 'patients')));
  await assertSucceeds(getDocs(collection(db(ADMIN, ADMIN_EMAIL), 'users')));
  await assertSucceeds(getDocs(collection(db(ADMIN, ADMIN_EMAIL), 'audit_logs')));
  await assertFails(updateDoc(doc(db(ADMIN, ADMIN_EMAIL), 'audit_logs', 'log-ficticio'), { action: 'apagado' }));
  await assertFails(deleteDoc(doc(db(ADMIN, ADMIN_EMAIL), 'audit_logs', 'log-ficticio')));
  await assertSucceeds(updateDoc(doc(db(ADMIN, ADMIN_EMAIL), 'users', B), { status: 'approved', updatedAt: now() }));
  await assertFails(updateDoc(doc(db(ADMIN, ADMIN_EMAIL), 'users', B), { role: 'admin' }));
  // revoga e volta a negar
  await assertSucceeds(deleteDoc(doc(db(ADMIN, ADMIN_EMAIL), 'admin_access_sessions', ADMIN)));
  await assertFails(getDoc(doc(db(ADMIN, ADMIN_EMAIL), 'patients', PATIENT)));
});
