import test from 'node:test';
import assert from 'node:assert/strict';
import {
  PRE_CADASTRO_STATUS_OPTIONS, appointmentStatusLabel, buildConvertedPatient,
  buildPreCadastroAppointment, buildPreCadastroPatient, calculateAge,
  findDuplicateCandidates, formatAge, isVisibleToProfessional, validatePreCadastro,
} from '../src/lib/preCadastro.ts';

const input = { childName: 'Criança Fictícia', birthDate: '2020-06-15', guardianName: 'Responsável Fictício', consultationDateTime: '2027-01-10T09:30' };
const patient = { id: 'p1', ownerId: 'prof-a', name: 'Criança Fictícia', birthDate: '2020-06-15', guardianName: 'Responsável Fictício', guardianPhone: '', status: 'pre_cadastro', createdBy: 'prof-a' };

test('cria pré-cadastro fictício com coleta mínima e vínculo ao profissional', () => {
  const p = buildPreCadastroPatient(input, 'prof-a');
  assert.equal(p.status, 'pre_cadastro');
  assert.equal(p.createdBy, 'prof-a');
  assert.equal(p.name, input.childName);
  assert.equal(p.guardianPhone, '');
  assert.equal('allergiesCare' in p, false);
  const a = buildPreCadastroAppointment(input, 'prof-a', 'p1');
  assert.equal(a.patientId, 'p1');
  assert.equal(a.date, '2027-01-10');
  assert.equal(a.time, '09:30');
  assert.equal(a.status, 'pre_cadastrado');
  assert.equal(a.origin, 'pre_cadastro');
  assert.equal(a.createdBy, 'prof-a');
});
test('idade calculada automaticamente', () => {
  assert.deepEqual(calculateAge('2020-06-15', new Date(2026, 11, 27)), { years: 6, months: 6 });
  assert.match(formatAge('2020-06-15', new Date(2026, 11, 27)), /6 anos/);
  assert.equal(calculateAge('2999-01-01'), null);
});
test('validação exige os quatro campos', () => {
  assert.equal(validatePreCadastro(input), null);
  assert.match(validatePreCadastro({ ...input, childName: '' }), /nome da criança/);
  assert.match(validatePreCadastro({ ...input, consultationDateTime: '' }), /data da consulta/);
});
test('duplicidade oferecida somente na conta do profissional', () => {
  const other = { ...patient, id: 'p2', ownerId: 'prof-b' };
  const found = findDuplicateCandidates([patient, other], 'prof-a', 'crianca ficticia', '2020-06-15', 'Outro');
  assert.deepEqual(found.map((p) => p.id), ['p1']);
  assert.equal(findDuplicateCandidates([other], 'prof-a', input.childName, input.birthDate, input.guardianName).length, 0);
});
test('conversão sem redigitar nome, nascimento e responsável', () => {
  const converted = buildConvertedPatient(patient);
  assert.equal(converted.status, 'active');
  assert.equal(converted.name, patient.name);
  assert.equal(converted.birthDate, patient.birthDate);
  assert.equal(converted.guardianName, patient.guardianName);
  assert.ok(converted.convertedAt);
});
test('status do fluxo completo', () => {
  assert.deepEqual(PRE_CADASTRO_STATUS_OPTIONS.map((o) => o.label),
    ['Pré-cadastrado', 'Agendado', 'Confirmado', 'Em atendimento', 'Concluído', 'Cancelado', 'Não compareceu']);
  assert.equal(appointmentStatusLabel('no_show'), 'Não compareceu');
});
test('isolamento entre profissionais e admin global', () => {
  assert.equal(isVisibleToProfessional('prof-a', 'prof-a'), true);
  assert.equal(isVisibleToProfessional('prof-a', 'prof-b'), false);
  assert.equal(isVisibleToProfessional('prof-a', 'admin', true), true);
});
