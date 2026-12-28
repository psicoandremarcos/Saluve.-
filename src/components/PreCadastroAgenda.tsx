import { useMemo, useState } from 'react';
import { saveAppointment, savePatient } from '../lib/firestoreService';
import {
  PRE_CADASTRO_STATUS_OPTIONS, appointmentStatusLabel, buildConvertedPatient,
  buildPreCadastroAppointment, buildPreCadastroPatient, findDuplicateCandidates,
  formatAge, validatePreCadastro, type PreCadastroInput,
} from '../lib/preCadastro';
import type { Appointment, Patient } from '../types/saluve';

interface Props { ownerUid: string; patients: Patient[]; appointments: Appointment[]; onRefresh: () => Promise<void> | void; }
const empty: PreCadastroInput = { childName: '', birthDate: '', guardianName: '', consultationDateTime: '' };
const inputCls = 'w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-slate-900 focus:outline-none focus:ring-2 focus:ring-violet-400';

export function PreCadastroAgenda({ ownerUid, patients, appointments, onRefresh }: Props) {
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState<PreCadastroInput>(empty);
  const [duplicates, setDuplicates] = useState<Patient[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  // patients/appointments já vêm filtrados por ownerId no serviço (admin global auditável);
  // a duplicidade abaixo é restrita à conta do profissional criador.
  const preCadastros = useMemo(() => patients.filter((p) => p.status === 'pre_cadastro'), [patients]);
  const appointmentFor = (patientId: string) => appointments
    .filter((a) => a.patientId === patientId && a.origin === 'pre_cadastro')
    .sort((a, b) => `${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`))[0];

  async function createAppointment(patientId: string, input: PreCadastroInput) {
    await saveAppointment(ownerUid, buildPreCadastroAppointment(input, ownerUid, patientId));
  }
  async function finish(text: string) {
    setMessage(text); setForm(empty); setDuplicates(null); setOpen(false); await onRefresh();
  }
  async function saveNew() {
    setBusy(true); setError('');
    try {
      const patientId = await savePatient(ownerUid, buildPreCadastroPatient(form, ownerUid));
      await createAppointment(patientId, form);
      await finish('Pré-cadastro salvo e compromisso criado na agenda.');
    } catch { setError('Não foi possível salvar o pré-cadastro. Tente novamente.'); }
    finally { setBusy(false); }
  }
  async function linkExisting(patient: Patient) {
    setBusy(true); setError('');
    try {
      await createAppointment(patient.id, { ...form, childName: patient.name, birthDate: patient.birthDate, guardianName: patient.guardianName || form.guardianName });
      await finish(`Agendamento vinculado ao cadastro existente de ${patient.name}, sem duplicar.`);
    } catch { setError('Não foi possível vincular ao cadastro existente.'); }
    finally { setBusy(false); }
  }
  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault(); setError(''); setMessage('');
    const validation = validatePreCadastro(form);
    if (validation) { setError(validation); return; }
    const found = findDuplicateCandidates(patients, ownerUid, form.childName, form.birthDate, form.guardianName);
    if (found.length > 0) { setDuplicates(found); return; }
    await saveNew();
  }
  async function convert(patient: Patient) {
    setBusy(true); setError('');
    try {
      await savePatient(ownerUid, buildConvertedPatient(patient), patient.id);
      setMessage(`${patient.name} convertido em paciente. Complete dados adicionais, contato, documentação, anamnese, histórico e informações clínicas na ficha do paciente.`);
      await onRefresh();
    } catch { setError('Não foi possível converter em paciente.'); }
    finally { setBusy(false); }
  }
  async function changeStatus(appointment: Appointment, status: Appointment['status']) {
    setBusy(true); setError('');
    try {
      const { id, ownerId: _o, createdAt: _c, updatedAt: _u, ...rest } = appointment;
      await saveAppointment(ownerUid, { ...rest, status }, id);
      await onRefresh();
    } catch { setError('Não foi possível atualizar o status.'); }
    finally { setBusy(false); }
  }

  return (
    <section className="rounded-3xl border border-violet-200 bg-violet-50/60 p-4 sm:p-6" aria-label="Pré-cadastro pela agenda">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-lg font-bold text-slate-900">Pré-cadastro</h3>
          <p className="text-sm text-slate-600">Agende com dados mínimos, sem anamnese ou ficha completa.</p>
        </div>
        <button type="button" onClick={() => setOpen((v) => !v)} className="rounded-xl bg-violet-600 px-4 py-2.5 font-semibold text-white hover:bg-violet-700">Novo agendamento</button>
      </div>
      {message && <p className="mt-3 rounded-xl bg-emerald-50 px-3 py-2 text-sm text-emerald-800" role="status">{message}</p>}
      {error && <p className="mt-3 rounded-xl bg-rose-50 px-3 py-2 text-sm text-rose-800" role="alert">{error}</p>}
      {open && (
        <form onSubmit={handleSubmit} className="mt-4 grid gap-4 rounded-2xl bg-white p-4 sm:grid-cols-2">
          <label className="grid gap-1 text-sm font-medium text-slate-700">Nome da criança *
            <input required className={inputCls} value={form.childName} onChange={(e) => setForm({ ...form, childName: e.target.value })} autoComplete="off" />
          </label>
          <label className="grid gap-1 text-sm font-medium text-slate-700">Data de nascimento *
            <input required type="date" className={inputCls} value={form.birthDate} onChange={(e) => setForm({ ...form, birthDate: e.target.value })} />
            {form.birthDate && <span className="text-xs font-normal text-slate-500">Idade: {formatAge(form.birthDate)}</span>}
          </label>
          <label className="grid gap-1 text-sm font-medium text-slate-700">Nome do responsável *
            <input required className={inputCls} value={form.guardianName} onChange={(e) => setForm({ ...form, guardianName: e.target.value })} autoComplete="off" />
          </label>
          <label className="grid gap-1 text-sm font-medium text-slate-700">Data da consulta *
            <input required type="datetime-local" className={inputCls} value={form.consultationDateTime} onChange={(e) => setForm({ ...form, consultationDateTime: e.target.value })} />
          </label>
          {duplicates && (
            <div className="rounded-xl border border-amber-300 bg-amber-50 p-3 sm:col-span-2" role="alert">
              <p className="font-semibold text-amber-900">Possível duplicidade na sua conta</p>
              <p className="text-sm text-amber-800">Já existe cadastro correspondente. Vincule ao existente para não duplicar; nenhuma fusão automática será feita.</p>
              <ul className="mt-2 grid gap-2">
                {duplicates.map((p) => (
                  <li key={p.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-white px-3 py-2 text-sm">
                    <span>{p.name} · nascimento {p.birthDate} · responsável {p.guardianName}</span>
                    <button type="button" disabled={busy} onClick={() => linkExisting(p)} className="rounded-lg bg-amber-600 px-3 py-1.5 font-semibold text-white disabled:opacity-50">Vincular ao existente</button>
                  </li>
                ))}
              </ul>
              <button type="button" disabled={busy} onClick={saveNew} className="mt-3 text-sm font-semibold text-amber-900 underline disabled:opacity-50">Não é a mesma criança — criar novo pré-cadastro</button>
            </div>
          )}
          <div className="flex flex-wrap gap-3 sm:col-span-2">
            <button type="submit" disabled={busy} className="rounded-xl bg-violet-600 px-4 py-2.5 font-semibold text-white disabled:opacity-50">Salvar agendamento</button>
            <button type="button" disabled={busy} onClick={() => { setOpen(false); setDuplicates(null); setError(''); }} className="rounded-xl border border-slate-300 bg-white px-4 py-2.5 font-semibold text-slate-700 disabled:opacity-50">Cancelar</button>
          </div>
        </form>
      )}
      <h4 className="mt-6 font-bold text-slate-900">Pré-cadastros do profissional</h4>
      {preCadastros.length === 0 ? <p className="mt-2 text-sm text-slate-600">Nenhum pré-cadastro no momento.</p> : (
        <ul className="mt-3 grid gap-3">
          {preCadastros.map((patient) => {
            const appointment = appointmentFor(patient.id);
            return (
              <li key={patient.id} className="rounded-2xl bg-white p-4 shadow-sm">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="font-bold text-slate-900">{patient.name} <span className="ml-1 rounded-full bg-violet-100 px-2 py-0.5 text-xs font-semibold text-violet-800">Pré-cadastro</span></p>
                    <p className="text-sm text-slate-600">Idade: {formatAge(patient.birthDate)} · Responsável: {patient.guardianName}</p>
                    {appointment && <p className="text-sm text-slate-600">Consulta: {appointment.date} às {appointment.time} · Status: {appointmentStatusLabel(appointment.status)}</p>}
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    {appointment && (
                      <label className="text-sm text-slate-700">Status
                        <select aria-label={`Status de ${patient.name}`} className="ml-2 rounded-lg border border-slate-300 px-2 py-1.5" value={appointment.status} disabled={busy} onChange={(e) => changeStatus(appointment, e.target.value as Appointment['status'])}>
                          {PRE_CADASTRO_STATUS_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                        </select>
                      </label>
                    )}
                    <button type="button" disabled={busy} onClick={() => convert(patient)} className="rounded-xl bg-emerald-600 px-3 py-2 text-sm font-semibold text-white disabled:opacity-50">Converter em paciente</button>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
