import type { Appointment, Patient } from '../types/saluve';

export type PreCadastroStatus = Appointment['status'];

export const PRE_CADASTRO_STATUS_OPTIONS: { value: PreCadastroStatus; label: string }[] = [
  { value: 'pre_cadastrado', label: 'Pré-cadastrado' },
  { value: 'scheduled', label: 'Agendado' },
  { value: 'confirmed', label: 'Confirmado' },
  { value: 'in_progress', label: 'Em atendimento' },
  { value: 'completed', label: 'Concluído' },
  { value: 'cancelled', label: 'Cancelado' },
  { value: 'no_show', label: 'Não compareceu' },
];

export function appointmentStatusLabel(status: string): string {
  return PRE_CADASTRO_STATUS_OPTIONS.find((o) => o.value === status)?.label ?? status;
}

export function calculateAge(birthDate: string, reference = new Date()): { years: number; months: number } | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(birthDate)) return null;
  const [y, m, d] = birthDate.split('-').map(Number);
  const birth = new Date(y, m - 1, d);
  if (birth.getFullYear() !== y || birth.getMonth() !== m - 1 || birth.getDate() !== d) return null;
  if (birth > reference) return null;
  let years = reference.getFullYear() - y;
  let months = reference.getMonth() - (m - 1);
  if (reference.getDate() < d) months -= 1;
  if (months < 0) { years -= 1; months += 12; }
  return { years, months };
}

export function formatAge(birthDate: string, reference = new Date()): string {
  const age = calculateAge(birthDate, reference);
  if (!age) return 'Idade não calculada';
  if (age.years === 0) return `${age.months} ${age.months === 1 ? 'mês' : 'meses'}`;
  return `${age.years} ${age.years === 1 ? 'ano' : 'anos'}${age.months ? ` e ${age.months} ${age.months === 1 ? 'mês' : 'meses'}` : ''}`;
}

export function normalizePersonName(value: string): string {
  return value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().toLowerCase().replace(/\s+/g, ' ');
}

/** Duplicidade somente dentro da conta do profissional criador (seção 14). */
export function findDuplicateCandidates(
  patients: Patient[], ownerId: string, childName: string, birthDate: string, guardianName: string,
): Patient[] {
  const name = normalizePersonName(childName);
  const guardian = normalizePersonName(guardianName);
  if (!name) return [];
  return patients.filter((p) => p.ownerId === ownerId
    && normalizePersonName(p.name) === name
    && (p.birthDate === birthDate || (!!guardian && normalizePersonName(p.guardianName || '') === guardian)));
}

export function isVisibleToProfessional(ownerId: string, uid: string, isAdmin = false): boolean {
  return isAdmin || (!!uid && ownerId === uid);
}

export interface PreCadastroInput { childName: string; birthDate: string; guardianName: string; consultationDateTime: string; }

export function validatePreCadastro(input: PreCadastroInput): string | null {
  if (!input.childName.trim()) return 'Informe o nome da criança.';
  if (!input.birthDate || !calculateAge(input.birthDate)) return 'Informe uma data de nascimento válida.';
  if (!input.guardianName.trim()) return 'Informe o nome do responsável.';
  if (!input.consultationDateTime) return 'Informe a data da consulta.';
  return null;
}

/** Coleta mínima: nenhum dado clínico, contato ou documento nesta etapa. */
export function buildPreCadastroPatient(input: PreCadastroInput, ownerId: string): Omit<Patient, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'> {
  return {
    name: input.childName.trim(),
    birthDate: input.birthDate,
    guardianName: input.guardianName.trim(),
    guardianPhone: '',
    status: 'pre_cadastro',
    createdBy: ownerId,
    notes: 'Pré-cadastro criado pela agenda. Completar dados adicionais, contato, documentação, anamnese e histórico na conversão em paciente.',
  } as Omit<Patient, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>;
}

export function buildPreCadastroAppointment(input: PreCadastroInput, ownerId: string, patientId: string): Omit<Appointment, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'> {
  const [date, time = '09:00'] = input.consultationDateTime.split('T');
  return {
    patientId,
    patientName: input.childName.trim(),
    guardianName: input.guardianName.trim(),
    date,
    time: time.slice(0, 5),
    durationMin: 50,
    sessionType: 'Consulta inicial (pré-cadastro)',
    status: 'pre_cadastrado',
    origin: 'pre_cadastro',
    createdBy: ownerId,
    notes: 'Pré-cadastro',
  } as Omit<Appointment, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>;
}

/** Conversão reaproveita nome/nascimento/responsável já informados. */
export function buildConvertedPatient(patient: Patient): Omit<Patient, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'> {
  const { id: _id, ownerId: _ownerId, createdAt: _createdAt, updatedAt: _updatedAt, ...rest } = patient;
  return { ...rest, status: 'active', convertedAt: new Date().toISOString() };
}
