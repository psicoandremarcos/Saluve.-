// Verificacao estatica minima das regras (nao substitui testes no emulador).
// Falha se protecoes essenciais forem removidas acidentalmente.
import { readFileSync } from 'node:fs';

const rules = readFileSync(new URL('../firestore.rules', import.meta.url), 'utf8');
const checks = [
  ['negacao padrao', /match \/\{document=\*\*\} \{\s*allow read, write: if false;/],
  ['e-mail verificado', /email_verified == true/],
  ['profissional aprovado', /status == 'approved'/],
  ['isolamento por ownerId', /existing\(\)\.ownerId == request\.auth\.uid/],
  ['audit_logs imutavel', /match \/audit_logs\/[\s\S]*?allow update, delete: if false;/],
  ['audit_logs por aprovado em seu nome', /allow create: if isValidId\(logId\) && isApproved\(\)/],
  ['financeiro vinculado ao paciente', /financialPatientOk\(incoming\(\)\)/],
  ['atendimento vinculado ao paciente do profissional', /match \/atendimento_sessoes\/\{sessionId\}[\s\S]*?ownsPatient\(data\.patientId\)/],
  ['sessao sem exclusao', /match \/atendimento_sessoes\/\{sessionId\}[\s\S]*?allow delete: if false;/],
  ['anotacao apenas em sessao aberta', /match \/anotacoes\/\{noteId\}[\s\S]*?parentSession\(\)\.status == 'em_atendimento'/],
  ['anotacao sem exclusao', /match \/anotacoes\/\{noteId\}[\s\S]*?allow delete: if false;/],
  ['users sem exclusao', /match \/users\/[\s\S]*?allow delete: if false;/],
];
let failed = 0;
for (const [name, re] of checks) {
  const ok = re.test(rules);
  console.log(`${ok ? 'ok' : 'FALHOU'} - ${name}`);
  if (!ok) failed++;
}
if (failed) process.exit(1);
console.log('Regras: protecoes essenciais presentes.');
