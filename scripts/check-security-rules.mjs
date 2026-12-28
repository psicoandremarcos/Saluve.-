// Verificacao estatica minima das regras (nao substitui testes no emulador).
// Falha se protecoes essenciais forem removidas acidentalmente.
import { readFileSync } from 'node:fs';

const rules = readFileSync(new URL('../firestore.rules', import.meta.url), 'utf8');
const checks = [
  ['negacao padrao', /match \/\{document=\*\*\} \{\s*allow read, write: if false;/],
  ['e-mail verificado', /email_verified == true/],
  ['profissional aprovado', /status == 'approved'/],
  ['isolamento por ownerId', /existing\(\)\.ownerId == request\.auth\.uid/],
  ['audit_logs sem acesso direto do cliente', /match \/audit_logs\/\{logId\} \{\s*allow read, write: if false;/],
  ['audit_logs com paciente e motivo validados', /function isValidAuditLog[\s\S]*?optStr\(data, 'reason', 500\)[\s\S]*?data\.createdAt is timestamp;/],
  ['acesso do profissional atribuído pelo paciente', /function canAccessPatient[\s\S]*?assignedProfessionalIds[\s\S]*?request\.auth\.uid in get\(patientPath\(patientId\)\)\.data\.assignedProfessionalIds/s],
  ['metadados de clínica não concedem acesso', /function canAccessPatient[\s\S]*?return isApproved\(\)[\s\S]*?assignedProfessionalIds/],
  ['vínculos não são alterados diretamente', /match \/patients\/\{patientId\}[\s\S]*?!incoming\(\)\.diff\(existing\(\)\)\.affectedKeys\(\)\.hasAny\(\['assignedProfessionalIds'\]\)/],
  ['admin clínico não tem bypass direto', /match \/patients\/\{patientId\}[\s\S]*?allow get: if isValidId\(patientId\) && canAccessPatient\(patientId\);/],
  ['financeiro vinculado ao paciente', /financialPatientOk\(incoming\(\)\)/],
  ['atendimento vinculado ao paciente do profissional', /match \/atendimento_sessoes\/\{sessionId\}[\s\S]*?ownsPatient\(data\.patientId\)/],
  ['sessao sem exclusao', /match \/atendimento_sessoes\/\{sessionId\}[\s\S]*?allow delete: if false;/],
  ['anotacao apenas em sessao aberta', /match \/anotacoes\/\{noteId\}[\s\S]*?parentSession\(\)\.status == 'em_atendimento'/],
  ['anotacao sem exclusao', /match \/anotacoes\/\{noteId\}[\s\S]*?allow delete: if false;/],
  ['users sem exclusao', /match \/users\/[\s\S]*?allow delete: if false;/],
];
const clinicalCollections = [
  'atendimento_sessoes', 'patients', 'anamneses', 'evaluations', 'interventions',
  'aba_programs', 'aba_sessions', 'aba_trials', 'pets', 'pet_feeds', 'mission_logs',
  'screenings', 'evolutions', 'reports', 'documents', 'appointments',
  'financial_entries', 'financial_records', 'mission_assignments', 'activity_results',
];
const clinicalRuleChecks = [];
for (const collection of clinicalCollections) {
  const start = rules.indexOf(`match /${collection}/`);
  const next = rules.indexOf('\n    match /', start + 1);
  const block = start < 0 ? '' : rules.slice(start, next < 0 ? undefined : next);
  clinicalRuleChecks.push([`${collection} sem bypass administrativo`, Boolean(block) && !block.includes('isAdmin()')]);
}
let failed = 0;
for (const [name, re] of checks) {
  const ok = re.test(rules);
  console.log(`${ok ? 'ok' : 'FALHOU'} - ${name}`);
  if (!ok) failed++;
}
for (const [name, ok] of clinicalRuleChecks) {
  console.log(`${ok ? 'ok' : 'FALHOU'} - ${name}`);
  if (!ok) failed++;
}
if (failed) process.exit(1);
console.log('Regras: protecoes essenciais presentes.');
