import { useMemo, useState } from 'react';
import {
  BookOpen,
  Calendar,
  Edit3,
  ExternalLink,
  FileCheck2,
  FileText,
  Plus,
  Printer,
  Search,
  Trash2,
  Wallet,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  deleteRecord,
  saveAppointment,
  saveEvolution,
  saveFinancialEntry,
  saveLibraryItem,
} from '../lib/firestoreService';
import { PreCadastroAgenda } from './PreCadastroAgenda';
import { ModuleHeader } from './ModuleHeader';
import { SaluveLogo } from './SaluveLogo';
import type {
  Appointment,
  Evolution,
  FinancialEntry,
  LibraryItem,
  Patient,
} from '../types/saluve';

// ---------- 1. EVOLUTIONS & REPORTS ----------
export function EvolutionsView({
  ownerUid,
  patients,
  evolutions,
  initialPatientId,
  onOpenReportGenerator,
  onRefresh,
}: {
  ownerUid: string;
  patients: Patient[];
  evolutions: Evolution[];
  initialPatientId: string | null;
  onOpenReportGenerator?: (patientId?: string) => void;
  onRefresh: () => Promise<void>;
}) {
  const [selectedPatientId, setSelectedPatientId] = useState(initialPatientId || '');
  const [typeFilter, setTypeFilter] = useState<'all' | Evolution['type']>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | Evolution['status']>('all');
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<Evolution | null>(null);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    patientId: initialPatientId || patients[0]?.id || '',
    type: 'evolution' as Evolution['type'],
    title: '',
    date: new Date().toISOString().slice(0, 10),
    content: '',
    status: 'draft' as Evolution['status'],
  });

  const openNew = () => {
    setEditing(null);
    setForm({
      patientId: selectedPatientId || patients[0]?.id || '',
      type: 'evolution',
      title: '',
      date: new Date().toISOString().slice(0, 10),
      content: '',
      status: 'draft',
    });
    setShowForm(true);
  };

  const openEdit = (ev: Evolution) => {
    setEditing(ev);
    setForm({
      patientId: ev.patientId,
      type: ev.type,
      title: ev.title,
      date: ev.date,
      content: ev.content,
      status: ev.status,
    });
    setShowForm(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.patientId || !form.title.trim() || !form.content.trim()) return;
    setSaving(true);
    try {
      await saveEvolution(ownerUid, form, editing?.id);
      await onRefresh();
      setShowForm(false);
      setEditing(null);
    } finally {
      setSaving(false);
    }
  };

  const visible = evolutions
    .filter((e) => !selectedPatientId || e.patientId === selectedPatientId)
    .filter((e) => typeFilter === 'all' || e.type === typeFilter)
    .filter((e) => statusFilter === 'all' || e.status === statusFilter)
    .sort((a, b) => b.date.localeCompare(a.date));

  return (
    <div className="module-workspace module-workspace--operations space-y-6 animate-soft-pop">
      <div className="hidden print:flex items-center justify-between pb-4 border-b border-gray-300">
        <SaluveLogo size="sm" />
        <span className="text-xs text-gray-500">Evoluções e Relatórios Técnicos</span>
      </div>

      <ModuleHeader
        theme="teal"
        icon={FileText}
        eyebrow="Histórico longitudinal"
        title="Evoluções e relatórios"
        description="Registros de sessão, notas clínicas e pareceres técnicos organizados em ordem cronológica."
        actions={
          <div className="flex flex-wrap gap-2">
            {onOpenReportGenerator && (
              <button
                onClick={() => onOpenReportGenerator(selectedPatientId || undefined)}
                className="min-h-[44px] inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#FFD34E] hover:bg-[#ffdc6a] text-[#123F46] text-sm font-bold whitespace-nowrap shadow-sm"
              >
                <FileCheck2 className="w-4 h-4 text-[#127C82]" />
                Gerar parecer
              </button>
            )}
            <button
              onClick={() => window.print()}
              className="min-h-[44px] inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-[#B7CECB] bg-white hover:bg-[#EEF4F2] text-[#1D4A4E] text-sm font-semibold whitespace-nowrap"
            >
              <Printer className="w-4 h-4" />
              Imprimir
            </button>
            <button
              onClick={openNew}
              disabled={patients.length === 0}
              className="saluve-btn-tactile min-h-[44px] inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-white hover:bg-[#E7F9F5] text-[#123F46] text-sm font-bold disabled:opacity-50 whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              Novo registro
            </button>
          </div>
        }
        meta={
          <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-white/95 tabular-nums">
            <span>{visible.length} registro(s)</span>
            <span aria-hidden="true">·</span>
            <span>{visible.filter((v) => v.type === 'report').length} parecer(es)</span>
            <span aria-hidden="true">·</span>
            <span className="font-bold text-[#FFD34E]">
              {visible.filter((v) => v.status === 'finalized').length} finalizado(s)
            </span>
          </div>
        }
      />

      <div className="bg-white border border-[#CFE0DC] rounded-2xl p-4 flex flex-wrap gap-2.5 no-print shadow-xs">
        <select
          value={selectedPatientId}
          onChange={(e) => setSelectedPatientId(e.target.value)}
          className="saluve-input w-full sm:w-64 px-3.5 py-2 text-sm"
        >
          <option value="">Todos os pacientes</option>
          {patients.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </select>
        <select
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value as typeof typeFilter)}
          className="saluve-input px-3.5 py-2 text-sm"
        >
          <option value="all">Todos os tipos</option>
          <option value="evolution">Evolução de sessão</option>
          <option value="report">Parecer / Relatório técnico</option>
        </select>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as typeof statusFilter)}
          className="saluve-input px-3.5 py-2 text-sm"
        >
          <option value="all">Todos os status</option>
          <option value="draft">Rascunho</option>
          <option value="pending_review">Em revisão</option>
          <option value="finalized">Finalizado</option>
        </select>
      </div>

      {showForm && (
        <form
          onSubmit={handleSave}
          className="bg-white border border-[#CFE0DC] rounded-2xl p-6 sm:p-8 space-y-5 no-print shadow-xs"
        >
          <div className="flex items-center justify-between border-b border-[#E3ECE9] pb-3.5">
            <h2 className="font-display text-xl font-bold text-[#123F46]">
              {editing ? 'Editar registro' : 'Novo registro de evolução / relatório'}
            </h2>
            <button
              type="button"
              onClick={() => {
                setShowForm(false);
                setEditing(null);
              }}
              className="text-xs font-semibold text-[#385558] hover:text-[#123F46]"
            >
              Fechar
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <label className="space-y-1.5 block">
              <span className="text-xs font-semibold text-[#385558]">Paciente *</span>
              <select
                required
                value={form.patientId}
                onChange={(e) => setForm({ ...form, patientId: e.target.value })}
                className="saluve-input w-full px-3.5 py-2.5 text-sm"
              >
                {patients.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="space-y-1.5 block">
              <span className="text-xs font-semibold text-[#385558]">Tipo</span>
              <select
                value={form.type}
                onChange={(e) => setForm({ ...form, type: e.target.value as Evolution['type'] })}
                className="saluve-input w-full px-3.5 py-2.5 text-sm"
              >
                <option value="evolution">Evolução de sessão</option>
                <option value="report">Relatório / Parecer técnico</option>
              </select>
            </label>
            <label className="space-y-1.5 block">
              <span className="text-xs font-semibold text-[#385558]">Título *</span>
              <input
                required
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                className="saluve-input w-full px-3.5 py-2.5 text-sm"
              />
            </label>
            <label className="space-y-1.5 block">
              <span className="text-xs font-semibold text-[#385558]">Data / Status</span>
              <div className="flex gap-2">
                <input
                  type="date"
                  value={form.date}
                  onChange={(e) => setForm({ ...form, date: e.target.value })}
                  className="saluve-input flex-1 px-3 py-2.5 text-sm font-mono tabular-nums"
                />
                <select
                  value={form.status}
                  onChange={(e) =>
                    setForm({ ...form, status: e.target.value as Evolution['status'] })
                  }
                  className="saluve-input px-3 py-2.5 text-sm"
                >
                  <option value="draft">Rascunho</option>
                  <option value="pending_review">Em revisão</option>
                  <option value="finalized">Finalizado</option>
                </select>
              </div>
            </label>
          </div>
          <label className="space-y-1.5 block">
            <span className="text-xs font-semibold text-[#385558]">Conteúdo descritivo *</span>
            <textarea
              required
              rows={6}
              maxLength={16000}
              value={form.content}
              onChange={(e) => setForm({ ...form, content: e.target.value })}
              className="saluve-input w-full px-3.5 py-2.5 text-sm"
            />
          </label>
          <div className="flex gap-3 pt-1">
            <button
              type="submit"
              disabled={saving}
              className="saluve-btn-tactile min-h-[44px] px-6 py-2.5 rounded-xl bg-[#127C82] hover:bg-[#123F46] text-white text-sm font-semibold disabled:opacity-50"
            >
              {saving ? 'Salvando…' : editing ? 'Salvar alterações' : 'Salvar registro'}
            </button>
            <button
              type="button"
              onClick={() => {
                setShowForm(false);
                setEditing(null);
              }}
              className="min-h-[44px] px-4 py-2.5 rounded-xl border border-[#B7CECB] bg-white text-sm font-medium text-[#1D4A4E] hover:bg-[#EEF4F2]"
            >
              Cancelar
            </button>
          </div>
        </form>
      )}

      {visible.length === 0 ? (
        <div className="bg-white border border-[#CFE0DC] rounded-2xl p-12 text-center shadow-xs">
          <div className="w-14 h-14 rounded-2xl bg-[#E6F8FC] border border-[#9ADDF0] text-[#127C82] flex items-center justify-center mx-auto mb-3">
            <FileText className="w-7 h-7" />
          </div>
          <p className="font-display font-bold text-lg text-[#123F46] mb-1">
            Nenhuma evolução ou relatório encontrado
          </p>
          <p className="text-sm text-[#385558]">
            Registre a evolução de sessão ou compile um parecer completo.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {visible.map((ev) => {
            const isReport = ev.type === 'report';
            return (
              <article
                key={ev.id}
                className="bg-white border border-[#CFE0DC] hover:border-[#B7CECB] rounded-2xl overflow-hidden shadow-xs transition-colors"
              >
                <div className="px-5 py-3.5 bg-[#EEF4F2] border-b border-[#E3ECE9] flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className={`w-2 h-2 rounded-full shrink-0 ${
                        isReport ? 'bg-[#21B8A8]' : 'bg-[#127C82]'
                      }`}
                    />
                    <p className="text-xs font-semibold text-[#1D4A4E]">
                      {isReport ? 'Relatório / Parecer técnico' : 'Evolução de sessão'} ·{' '}
                      {ev.status === 'finalized'
                        ? 'Finalizado'
                        : ev.status === 'pending_review'
                          ? 'Em revisão'
                          : 'Rascunho'}
                    </p>
                  </div>
                  <div className="flex items-center gap-1 shrink-0 no-print">
                    <button
                      onClick={() => openEdit(ev)}
                      className="p-1.5 rounded-lg text-[#5A7679] hover:text-[#21B8A8] hover:bg-white transition-colors"
                      title="Editar"
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>
                    <button
                      onClick={async () => {
                        await deleteRecord('evolutions', ev.id);
                        await onRefresh();
                      }}
                      className="p-1.5 rounded-lg text-[#5A7679] hover:text-red-700 hover:bg-red-50 transition-colors"
                      title="Excluir"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
                <div className="p-5 sm:p-6 space-y-2.5">
                  <div>
                    <h3 className="font-display font-bold text-lg text-[#123F46]">{ev.title}</h3>
                    <p className="text-xs text-[#5A7679] mt-1">
                      <span className="font-medium text-[#1D4A4E]">
                        {patients.find((p) => p.id === ev.patientId)?.name || 'Paciente'}
                      </span>
                      {' · '}
                      <span className="font-mono tabular-nums">
                        {ev.date.split('-').reverse().join('/')}
                      </span>
                    </p>
                  </div>
                  <p className="text-sm text-[#385558] whitespace-pre-wrap leading-relaxed pt-2.5 border-t border-[#E3ECE9]">
                    {ev.content}
                  </p>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}

// ---------- 2. SCHEDULE ----------
const DAY_SHORT_MONTHS = [
  'JAN',
  'FEV',
  'MAR',
  'ABR',
  'MAI',
  'JUN',
  'JUL',
  'AGO',
  'SET',
  'OUT',
  'NOV',
  'DEZ',
];

function dateParts(isoDate: string): { day: string; mon: string } {
  const parts = isoDate.split('-');
  if (parts.length !== 3) return { day: '--', mon: '' };
  const mIdx = Number(parts[1]) - 1;
  return { day: parts[2], mon: DAY_SHORT_MONTHS[mIdx] || parts[1] };
}

export function ScheduleView({
  ownerUid,
  patients,
  appointments,
  onRefresh,
}: {
  ownerUid: string;
  patients: Patient[];
  appointments: Appointment[];
  onRefresh: () => Promise<void>;
}) {
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<Appointment | null>(null);
  const [statusFilter, setStatusFilter] = useState<'all' | Appointment['status']>('all');
  const [viewMode, setViewMode] = useState<'list' | 'grouped'>('grouped');
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    patientId: patients[0]?.id || '',
    date: new Date().toISOString().slice(0, 10),
    time: '09:00',
    durationMin: 50,
    sessionType: 'Atendimento psicopedagógico',
    status: 'scheduled' as Appointment['status'],
    notes: '',
  });

  const openNew = () => {
    setEditing(null);
    setForm({
      patientId: patients[0]?.id || '',
      date: new Date().toISOString().slice(0, 10),
      time: '09:00',
      durationMin: 50,
      sessionType: 'Atendimento psicopedagógico',
      status: 'scheduled',
      notes: '',
    });
    setShowForm(true);
  };

  const openEdit = (apt: Appointment) => {
    setEditing(apt);
    setForm({
      patientId: apt.patientId,
      date: apt.date,
      time: apt.time,
      durationMin: apt.durationMin,
      sessionType: apt.sessionType,
      status: apt.status,
      notes: apt.notes || '',
    });
    setShowForm(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const patient = patients.find((p) => p.id === form.patientId);
    if (!patient) return;
    setSaving(true);
    try {
      await saveAppointment(ownerUid, { ...form, patientName: patient.name }, editing?.id);
      await onRefresh();
      setShowForm(false);
      setEditing(null);
    } finally {
      setSaving(false);
    }
  };

  const sorted = [...appointments]
    .filter((a) => statusFilter === 'all' || a.status === statusFilter)
    .sort((a, b) => `${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`));

  const groupedByDate = useMemo(() => {
    const map = new Map<string, Appointment[]>();
    sorted.forEach((a) => {
      const list = map.get(a.date) || [];
      list.push(a);
      map.set(a.date, list);
    });
    return Array.from(map.entries());
  }, [sorted]);

  return (
    <div className="module-workspace module-workspace--operations space-y-6 animate-soft-pop">
      <ModuleHeader
        theme="blue"
        icon={Calendar}
        eyebrow="Rotina de atendimentos"
        title="Agenda clínica"
        description="Visualização dinâmica das sessões agendadas, confirmadas e realizadas, vinculadas diretamente aos seus pacientes."
        actions={
          <button
            onClick={openNew}
            disabled={patients.length === 0}
            className="saluve-btn-tactile min-h-[44px] inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#123F46] hover:bg-[#0C2D33] text-[#FFD34E] text-sm font-bold disabled:opacity-50 whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            Agendar sessão
          </button>
        }
        meta={
          <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-white/95 tabular-nums">
            <span>{sorted.length} sessão(ões) listada(s)</span>
            <span aria-hidden="true">·</span>
            <span className="font-bold text-[#FFF3BF]">
              {appointments.filter((a) => a.status === 'confirmed').length} confirmada(s)
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-bold text-[#FFF3BF]">
              {appointments.filter((a) => a.status === 'completed').length} realizada(s)
            </span>
          </div>
        }
      />

      <PreCadastroAgenda ownerUid={ownerUid} patients={patients} appointments={appointments} onRefresh={onRefresh} />
      <div className="bg-white border border-[#CFE0DC] rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3 shadow-xs">
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as typeof statusFilter)}
          className="saluve-input px-3.5 py-2 text-sm"
        >
          <option value="all">Todos os status</option>
          <option value="scheduled">Agendados</option>
          <option value="confirmed">Confirmados</option>
          <option value="completed">Realizados</option>
          <option value="cancelled">Cancelados</option>
          <option value="pre_cadastrado">Pré-cadastrados</option>
          <option value="in_progress">Em atendimento</option>
          <option value="no_show">Não compareceu</option>
        </select>

        <div className="inline-flex p-1 bg-[#E3ECE9] border border-[#CFE0DC] rounded-2xl">
          <button
            onClick={() => setViewMode('grouped')}
            className={`min-h-[40px] px-3.5 py-1.5 text-xs font-semibold rounded-xl transition-all ${
              viewMode === 'grouped' ? 'bg-white text-[#21B8A8] shadow-xs' : 'text-[#385558]'
            }`}
          >
            Por dia
          </button>
          <button
            onClick={() => setViewMode('list')}
            className={`min-h-[40px] px-3.5 py-1.5 text-xs font-semibold rounded-xl transition-all ${
              viewMode === 'list' ? 'bg-white text-[#21B8A8] shadow-xs' : 'text-[#385558]'
            }`}
          >
            Lista
          </button>
        </div>
      </div>

      {showForm && (
        <form
          onSubmit={handleSave}
          className="bg-white border border-[#CFE0DC] rounded-2xl p-6 sm:p-8 space-y-5 shadow-xs"
        >
          <div className="flex items-center justify-between border-b border-[#E3ECE9] pb-3.5">
            <h2 className="font-display text-xl font-bold text-[#123F46]">
              {editing ? 'Editar agendamento' : 'Novo agendamento'}
            </h2>
            <button
              type="button"
              onClick={() => {
                setShowForm(false);
                setEditing(null);
              }}
              className="text-xs font-semibold text-[#385558] hover:text-[#123F46]"
            >
              Fechar
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <label className="space-y-1.5 block">
              <span className="text-xs font-semibold text-[#385558]">Paciente *</span>
              <select
                required
                value={form.patientId}
                onChange={(e) => setForm({ ...form, patientId: e.target.value })}
                className="saluve-input w-full px-3.5 py-2.5 text-sm"
              >
                {patients.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="space-y-1.5 block">
              <span className="text-xs font-semibold text-[#385558]">Data *</span>
              <input
                required
                type="date"
                value={form.date}
                onChange={(e) => setForm({ ...form, date: e.target.value })}
                className="saluve-input w-full px-3.5 py-2.5 text-sm font-mono tabular-nums"
              />
            </label>
            <label className="space-y-1.5 block">
              <span className="text-xs font-semibold text-[#385558]">Horário *</span>
              <input
                required
                type="time"
                value={form.time}
                onChange={(e) => setForm({ ...form, time: e.target.value })}
                className="saluve-input w-full px-3.5 py-2.5 text-sm font-mono tabular-nums"
              />
            </label>
            <label className="space-y-1.5 block md:col-span-2">
              <span className="text-xs font-semibold text-[#385558]">Tipo de sessão</span>
              <input
                value={form.sessionType}
                onChange={(e) => setForm({ ...form, sessionType: e.target.value })}
                className="saluve-input w-full px-3.5 py-2.5 text-sm"
              />
            </label>
            <label className="space-y-1.5 block">
              <span className="text-xs font-semibold text-[#385558]">Duração (min)</span>
              <input
                type="number"
                min={15}
                max={240}
                value={form.durationMin}
                onChange={(e) => setForm({ ...form, durationMin: Number(e.target.value) })}
                className="saluve-input w-full px-3.5 py-2.5 text-sm font-mono tabular-nums"
              />
            </label>
          </div>
          <textarea
            rows={2}
            value={form.notes}
            onChange={(e) => setForm({ ...form, notes: e.target.value })}
            placeholder="Observações do atendimento (opcional)…"
            className="saluve-input w-full px-3.5 py-2.5 text-sm"
          />
          <div className="flex gap-3 pt-1">
            <button
              type="submit"
              disabled={saving}
              className="saluve-btn-tactile min-h-[44px] px-6 py-2.5 rounded-xl bg-[#21B8A8] hover:bg-[#169487] text-white text-sm font-semibold disabled:opacity-50"
            >
              {saving ? 'Salvando…' : editing ? 'Salvar alterações' : 'Confirmar agendamento'}
            </button>
            <button
              type="button"
              onClick={() => {
                setShowForm(false);
                setEditing(null);
              }}
              className="min-h-[44px] px-4 py-2.5 rounded-xl border border-[#B7CECB] bg-white text-sm font-medium text-[#1D4A4E] hover:bg-[#EEF4F2]"
            >
              Cancelar
            </button>
          </div>
        </form>
      )}

      {sorted.length === 0 ? (
        <div className="bg-white border border-[#CFE0DC] rounded-2xl p-12 text-center shadow-xs">
          <div className="w-14 h-14 rounded-2xl bg-[#E4F8F5] border border-[#9AE3D7] text-[#21B8A8] flex items-center justify-center mx-auto mb-3">
            <Calendar className="w-7 h-7" />
          </div>
          <p className="font-display font-bold text-lg text-[#123F46] mb-1">
            Nenhum atendimento encontrado
          </p>
          <p className="text-sm text-[#385558]">
            Agende novas sessões para organizar os horários de atendimento.
          </p>
        </div>
      ) : viewMode === 'grouped' ? (
        <div className="space-y-4">
          {groupedByDate.map(([dateStr, dayList]) => {
            const dp = dateParts(dateStr);
            return (
              <div
                key={dateStr}
                className="bg-white border border-[#CFE0DC] rounded-2xl overflow-hidden shadow-xs"
              >
                <div className="px-5 py-3.5 bg-[#EEF4F2] border-b border-[#CFE0DC] flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-11 h-11 rounded-xl bg-[#123F46] text-white flex flex-col items-center justify-center leading-none">
                      <span className="font-editorial text-base font-bold tabular-nums">
                        {dp.day}
                      </span>
                      <span className="text-[9px] font-bold tracking-wider text-[#769092]">
                        {dp.mon}
                      </span>
                    </div>
                    <span className="font-mono font-bold text-sm text-[#123F46] tabular-nums">
                      {dateStr.split('-').reverse().join('/')}
                    </span>
                  </div>
                  <span className="text-xs font-semibold text-[#21B8A8] font-mono tabular-nums">
                    {dayList.length} sessão(ões)
                  </span>
                </div>
                <div className="divide-y divide-[#E3ECE9]">
                  {dayList.map((apt) => (
                    <div
                      key={apt.id}
                      className="p-4 sm:px-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-[#EEF4F2] transition-colors"
                    >
                      <div className="flex items-center gap-3.5 min-w-0">
                        <span className="font-mono text-sm font-bold text-[#21B8A8] bg-[#E4F8F5] border border-[#9AE3D7] px-3 py-1.5 rounded-xl tabular-nums shrink-0">
                          {apt.time}
                        </span>
                        <div className="min-w-0">
                          <p className="font-display font-bold text-base text-[#123F46] truncate">
                            {apt.patientName}
                          </p>
                          <p className="text-xs text-[#5A7679]">
                            {apt.sessionType} · {apt.durationMin} min
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <select
                          value={apt.status}
                          onChange={async (e) => {
                            await saveAppointment(
                              ownerUid,
                              { ...apt, status: e.target.value as Appointment['status'] },
                              apt.id
                            );
                            await onRefresh();
                          }}
                          className="saluve-input px-2.5 py-1.5 text-xs font-semibold"
                        >
                          <option value="scheduled">Agendado</option>
                          <option value="confirmed">Confirmado</option>
                          <option value="completed">Realizado</option>
                          <option value="cancelled">Cancelado</option>
                        </select>
                        <button
                          onClick={() => openEdit(apt)}
                          className="p-2 rounded-lg text-[#5A7679] hover:text-[#21B8A8] hover:bg-[#E4F8F5]"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                        <button
                          onClick={async () => {
                            await deleteRecord('appointments', apt.id);
                            await onRefresh();
                          }}
                          className="p-2 rounded-lg text-[#5A7679] hover:text-red-700 hover:bg-red-50"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="bg-white border border-[#CFE0DC] rounded-2xl divide-y divide-[#E3ECE9] overflow-hidden shadow-xs">
          {sorted.map((apt) => {
            const dp = dateParts(apt.date);
            return (
              <div
                key={apt.id}
                className="p-4 sm:px-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-[#EEF4F2] transition-colors"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <div className="w-11 h-11 rounded-xl bg-[#E4F8F5] border border-[#9AE3D7] text-[#21B8A8] flex flex-col items-center justify-center leading-none shrink-0">
                    <span className="font-editorial text-sm font-bold tabular-nums">{dp.day}</span>
                    <span className="text-[9px] font-bold">{dp.mon}</span>
                  </div>
                  <div className="min-w-0">
                    <p className="font-display font-bold text-base text-[#123F46] truncate">
                      {apt.patientName}
                    </p>
                    <p className="text-xs text-[#5A7679] font-mono tabular-nums">
                      {apt.date.split('-').reverse().join('/')} às {apt.time} ({apt.durationMin}{' '}
                      min) · {apt.sessionType}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <select
                    value={apt.status}
                    onChange={async (e) => {
                      await saveAppointment(
                        ownerUid,
                        { ...apt, status: e.target.value as Appointment['status'] },
                        apt.id
                      );
                      await onRefresh();
                    }}
                    className="saluve-input px-2.5 py-1.5 text-xs font-semibold"
                  >
                    <option value="scheduled">Agendado</option>
                    <option value="confirmed">Confirmado</option>
                    <option value="completed">Realizado</option>
                    <option value="cancelled">Cancelado</option>
                  </select>
                  <button
                    onClick={() => openEdit(apt)}
                    className="p-2 rounded-lg text-[#5A7679] hover:text-[#21B8A8] hover:bg-[#E4F8F5]"
                    title="Editar"
                  >
                    <Edit3 className="w-4 h-4" />
                  </button>
                  <button
                    onClick={async () => {
                      await deleteRecord('appointments', apt.id);
                      await onRefresh();
                    }}
                    className="p-2 rounded-lg text-[#5A7679] hover:text-red-700 hover:bg-red-50"
                    title="Excluir"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

// ---------- 3. FINANCE ----------
export function FinanceView({
  ownerUid,
  patients,
  entries,
  onRefresh,
}: {
  ownerUid: string;
  patients: Patient[];
  entries: FinancialEntry[];
  onRefresh: () => Promise<void>;
}) {
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<FinancialEntry | null>(null);
  const [monthFilter, setMonthFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | FinancialEntry['status']>('all');
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    patientId: '',
    type: 'income' as FinancialEntry['type'],
    category: 'Sessão individual',
    description: '',
    amount: 0,
    date: new Date().toISOString().slice(0, 10),
    status: 'paid' as FinancialEntry['status'],
  });

  const openNew = () => {
    setEditing(null);
    setForm({
      patientId: '',
      type: 'income',
      category: 'Sessão individual',
      description: '',
      amount: 0,
      date: new Date().toISOString().slice(0, 10),
      status: 'paid',
    });
    setShowForm(true);
  };

  const openEdit = (en: FinancialEntry) => {
    setEditing(en);
    setForm({
      patientId: en.patientId || '',
      type: en.type,
      category: en.category,
      description: en.description,
      amount: en.amount,
      date: en.date,
      status: en.status,
    });
    setShowForm(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.description.trim()) return;
    setSaving(true);
    try {
      const patientName = patients.find((p) => p.id === form.patientId)?.name || '';
      await saveFinancialEntry(ownerUid, { ...form, patientName }, editing?.id);
      await onRefresh();
      setShowForm(false);
      setEditing(null);
    } finally {
      setSaving(false);
    }
  };

  const filtered = entries
    .filter((e) => !monthFilter || e.date.startsWith(monthFilter))
    .filter((e) => statusFilter === 'all' || e.status === statusFilter)
    .sort((a, b) => b.date.localeCompare(a.date));

  const totalIncome = filtered
    .filter((e) => e.type === 'income' && e.status === 'paid')
    .reduce((s, e) => s + e.amount, 0);
  const totalPending = filtered
    .filter((e) => e.type === 'income' && e.status !== 'paid')
    .reduce((s, e) => s + e.amount, 0);
  const totalExpense = filtered
    .filter((e) => e.type === 'expense')
    .reduce((s, e) => s + e.amount, 0);
  const fmt = (n: number) => n.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

  const monthlyChartData = useMemo(() => {
    const map = new Map<string, { mes: string; receitas: number; despesas: number }>();
    entries.forEach((en) => {
      const key = en.date.slice(0, 7);
      const cur = map.get(key) || {
        mes: key.split('-').reverse().join('/'),
        receitas: 0,
        despesas: 0,
      };
      if (en.type === 'income') cur.receitas += en.amount;
      else cur.despesas += en.amount;
      map.set(key, cur);
    });
    return Array.from(map.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .slice(-6)
      .map(([, v]) => v);
  }, [entries]);

  return (
    <div className="module-workspace module-workspace--operations space-y-6 animate-soft-pop">
      <ModuleHeader
        theme="green"
        icon={Wallet}
        eyebrow="Gestão privada"
        title="Financeiro"
        description="Indicadores claros de receitas, pendências e despesas isolados para sua prática profissional."
        actions={
          <button
            onClick={openNew}
            className="saluve-btn-tactile min-h-[44px] inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#FFD34E] hover:bg-[#ffdc6a] text-[#123F46] text-sm font-bold whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            Novo lançamento
          </button>
        }
      />

      {/* Crisp Daylight Financial KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white border border-[#CFE0DC] rounded-2xl p-5 sm:p-6 shadow-xs">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-[#155B52]" />
            <p className="text-xs font-semibold text-[#385558]">Recebido</p>
          </div>
          <p className="font-editorial text-2xl sm:text-3xl font-bold text-[#155B52] tabular-nums mt-2">
            {fmt(totalIncome)}
          </p>
        </div>
        <div className="bg-white border border-[#CFE0DC] rounded-2xl p-5 sm:p-6 shadow-xs">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-[#D6A111]" />
            <p className="text-xs font-semibold text-[#385558]">A receber / pendente</p>
          </div>
          <p className="font-editorial text-2xl sm:text-3xl font-bold text-[#C94437] tabular-nums mt-2">
            {fmt(totalPending)}
          </p>
        </div>
        <div className="bg-white border border-[#CFE0DC] rounded-2xl p-5 sm:p-6 shadow-xs">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-[#FF6F61]" />
            <p className="text-xs font-semibold text-[#385558]">Despesas</p>
          </div>
          <p className="font-editorial text-2xl sm:text-3xl font-bold text-[#FF6F61] tabular-nums mt-2">
            {fmt(totalExpense)}
          </p>
        </div>
      </div>

      {monthlyChartData.length > 0 && (
        <div className="bg-white border border-[#CFE0DC] rounded-2xl p-6 shadow-xs">
          <h3 className="font-display text-lg font-bold text-[#123F46] mb-4">
            Receitas vs. despesas por mês
          </h3>
          <div className="h-[240px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={monthlyChartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#CFE0DC" />
                <XAxis dataKey="mes" tick={{ fill: '#5A7679', fontSize: 12 }} />
                <YAxis tick={{ fill: '#5A7679', fontSize: 12 }} />
                <Tooltip
                  contentStyle={{
                    borderRadius: 12,
                    border: '1px solid #CFE0DC',
                    fontSize: 12,
                  }}
                />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Bar dataKey="receitas" name="Receitas (R$)" fill="#21B8A8" radius={[8, 8, 0, 0]} />
                <Bar dataKey="despesas" name="Despesas (R$)" fill="#FF6F61" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      <div className="bg-white border border-[#CFE0DC] rounded-2xl p-4 flex flex-wrap items-center gap-2.5 shadow-xs">
        <input
          type="month"
          value={monthFilter}
          onChange={(e) => setMonthFilter(e.target.value)}
          className="saluve-input px-3.5 py-2 text-sm font-mono tabular-nums"
        />
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as typeof statusFilter)}
          className="saluve-input px-3.5 py-2 text-sm"
        >
          <option value="all">Todos os status</option>
          <option value="paid">Pago</option>
          <option value="pending">Pendente</option>
          <option value="overdue">Em atraso</option>
        </select>
        {(monthFilter || statusFilter !== 'all') && (
          <button
            onClick={() => {
              setMonthFilter('');
              setStatusFilter('all');
            }}
            className="text-xs font-semibold text-[#21B8A8] px-3 py-2 hover:underline"
          >
            Limpar filtros
          </button>
        )}
      </div>

      {showForm && (
        <form
          onSubmit={handleSave}
          className="bg-white border border-[#CFE0DC] rounded-2xl p-6 sm:p-8 space-y-5 shadow-xs"
        >
          <div className="flex items-center justify-between border-b border-[#E3ECE9] pb-3.5">
            <h2 className="font-display text-xl font-bold text-[#123F46]">
              {editing ? 'Editar lançamento financeiro' : 'Novo lançamento financeiro'}
            </h2>
            <button
              type="button"
              onClick={() => {
                setShowForm(false);
                setEditing(null);
              }}
              className="text-xs font-semibold text-[#385558] hover:text-[#123F46]"
            >
              Fechar
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <label className="space-y-1.5 block">
              <span className="text-xs font-semibold text-[#385558]">Tipo</span>
              <select
                value={form.type}
                onChange={(e) =>
                  setForm({ ...form, type: e.target.value as FinancialEntry['type'] })
                }
                className="saluve-input w-full px-3.5 py-2.5 text-sm"
              >
                <option value="income">Receita</option>
                <option value="expense">Despesa</option>
              </select>
            </label>
            <label className="space-y-1.5 block">
              <span className="text-xs font-semibold text-[#385558]">Valor (R$) *</span>
              <input
                required
                type="number"
                step="0.01"
                min={0}
                value={form.amount}
                onChange={(e) => setForm({ ...form, amount: Number(e.target.value) })}
                className="saluve-input w-full px-3.5 py-2.5 text-sm font-mono tabular-nums"
              />
            </label>
            <label className="space-y-1.5 block">
              <span className="text-xs font-semibold text-[#385558]">Status</span>
              <select
                value={form.status}
                onChange={(e) =>
                  setForm({ ...form, status: e.target.value as FinancialEntry['status'] })
                }
                className="saluve-input w-full px-3.5 py-2.5 text-sm"
              >
                <option value="paid">Pago</option>
                <option value="pending">Pendente</option>
                <option value="overdue">Em atraso</option>
              </select>
            </label>
            <label className="space-y-1.5 block md:col-span-2">
              <span className="text-xs font-semibold text-[#385558]">Descrição *</span>
              <input
                required
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                className="saluve-input w-full px-3.5 py-2.5 text-sm"
              />
            </label>
            <label className="space-y-1.5 block">
              <span className="text-xs font-semibold text-[#385558]">Data</span>
              <input
                type="date"
                value={form.date}
                onChange={(e) => setForm({ ...form, date: e.target.value })}
                className="saluve-input w-full px-3.5 py-2.5 text-sm font-mono tabular-nums"
              />
            </label>
            <label className="space-y-1.5 block md:col-span-2">
              <span className="text-xs font-semibold text-[#385558]">Paciente (opcional)</span>
              <select
                value={form.patientId}
                onChange={(e) => setForm({ ...form, patientId: e.target.value })}
                className="saluve-input w-full px-3.5 py-2.5 text-sm"
              >
                <option value="">Sem vínculo direto</option>
                {patients.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="space-y-1.5 block">
              <span className="text-xs font-semibold text-[#385558]">Categoria</span>
              <input
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                className="saluve-input w-full px-3.5 py-2.5 text-sm"
              />
            </label>
          </div>
          <div className="flex gap-3 pt-1">
            <button
              type="submit"
              disabled={saving}
              className="saluve-btn-tactile min-h-[44px] px-6 py-2.5 rounded-xl bg-[#155B52] hover:bg-[#123F46] text-white text-sm font-semibold disabled:opacity-50"
            >
              {saving ? 'Salvando…' : editing ? 'Salvar alterações' : 'Salvar lançamento'}
            </button>
            <button
              type="button"
              onClick={() => {
                setShowForm(false);
                setEditing(null);
              }}
              className="min-h-[44px] px-4 py-2.5 rounded-xl border border-[#B7CECB] bg-white text-sm font-medium text-[#1D4A4E] hover:bg-[#EEF4F2]"
            >
              Cancelar
            </button>
          </div>
        </form>
      )}

      {filtered.length === 0 ? (
        <div className="bg-white border border-[#CFE0DC] rounded-2xl p-12 text-center shadow-xs">
          <div className="w-14 h-14 rounded-2xl bg-[#E4F8F5] border border-[#88DDD2] text-[#155B52] flex items-center justify-center mx-auto mb-3">
            <Wallet className="w-7 h-7" />
          </div>
          <p className="font-display font-bold text-lg text-[#123F46] mb-1">
            Nenhum lançamento financeiro encontrado
          </p>
          <p className="text-sm text-[#385558]">
            Registre receitas e despesas para acompanhar o fluxo do consultório.
          </p>
        </div>
      ) : (
        <div className="bg-white border border-[#CFE0DC] rounded-2xl divide-y divide-[#E3ECE9] overflow-hidden shadow-xs">
          {filtered.map((en) => (
            <div
              key={en.id}
              className="p-4 sm:px-6 flex items-center justify-between gap-3 hover:bg-[#EEF4F2] transition-colors"
            >
              <div className="min-w-0">
                <p className="text-sm font-semibold text-[#123F46] truncate">{en.description}</p>
                <p className="text-xs text-[#5A7679] tabular-nums mt-0.5">
                  <span className="font-mono">{en.date.split('-').reverse().join('/')}</span> ·{' '}
                  {en.category}
                  {en.patientName ? ` · ${en.patientName}` : ''} ·{' '}
                  {en.status === 'paid'
                    ? 'Pago'
                    : en.status === 'overdue'
                      ? 'Em atraso'
                      : 'Pendente'}
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <span
                  className={`font-mono font-bold text-sm sm:text-base tabular-nums ${
                    en.type === 'income' ? 'text-[#155B52]' : 'text-[#FF6F61]'
                  }`}
                >
                  {en.type === 'income' ? '+' : '-'} {fmt(en.amount)}
                </span>
                <button
                  onClick={() => openEdit(en)}
                  className="p-2 rounded-lg text-[#5A7679] hover:text-[#21B8A8] hover:bg-[#E4F8F5]"
                  title="Editar"
                >
                  <Edit3 className="w-4 h-4" />
                </button>
                <button
                  onClick={async () => {
                    await deleteRecord('financial_entries', en.id);
                    await onRefresh();
                  }}
                  className="p-2 rounded-lg text-[#5A7679] hover:text-red-700 hover:bg-red-50"
                  title="Excluir"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ---------- 4. TECHNICAL LIBRARY ----------
const LIB_CATEGORIES = [
  'Referência teórica',
  'Protocolo / diretriz',
  'ABA e intervenção',
  'DSM-5-TR e rastreamento',
  'Material para família / escola',
];

const LIB_DOT_STYLES = [
  { dot: 'bg-[#21B8A8]', text: 'text-[#21B8A8]' },
  { dot: 'bg-[#155B52]', text: 'text-[#155B52]' },
  { dot: 'bg-[#D6A111]', text: 'text-[#C94437]' },
  { dot: 'bg-[#FF6F61]', text: 'text-[#FF6F61]' },
  { dot: 'bg-[#127C82]', text: 'text-[#127C82]' },
];

export function LibraryView({
  ownerUid,
  items,
  onRefresh,
}: {
  ownerUid: string;
  items: LibraryItem[];
  onRefresh: () => Promise<void>;
}) {
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<LibraryItem | null>(null);
  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState('all');
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    title: '',
    category: LIB_CATEGORIES[0],
    author: '',
    referenceUrl: '',
    notes: '',
  });

  const openNew = () => {
    setEditing(null);
    setForm({
      title: '',
      category: LIB_CATEGORIES[0],
      author: '',
      referenceUrl: '',
      notes: '',
    });
    setShowForm(true);
  };

  const openEdit = (it: LibraryItem) => {
    setEditing(it);
    setForm({
      title: it.title,
      category: it.category,
      author: it.author || '',
      referenceUrl: it.referenceUrl || '',
      notes: it.notes || '',
    });
    setShowForm(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim()) return;
    setSaving(true);
    try {
      await saveLibraryItem(ownerUid, form, editing?.id);
      await onRefresh();
      setShowForm(false);
      setEditing(null);
    } finally {
      setSaving(false);
    }
  };

  const visible = items
    .filter((i) => catFilter === 'all' || i.category === catFilter)
    .filter(
      (i) =>
        !search.trim() ||
        i.title.toLowerCase().includes(search.toLowerCase()) ||
        (i.author || '').toLowerCase().includes(search.toLowerCase()) ||
        (i.notes || '').toLowerCase().includes(search.toLowerCase())
    );

  return (
    <div className="module-workspace module-workspace--operations space-y-6 animate-soft-pop">
      <ModuleHeader
        theme="gold"
        icon={BookOpen}
        eyebrow="Acervo e pesquisa"
        title="Biblioteca técnica"
        description="Acervo pessoal de artigos, referências DSM-5-TR, diretrizes de intervenção e materiais para família e escola."
        actions={
          <button
            onClick={openNew}
            className="saluve-btn-tactile min-h-[44px] inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-white hover:bg-[#FFF8DC] text-[#7A4A00] text-sm font-bold whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            Adicionar referência
          </button>
        }
        meta={
          <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-white/95 font-medium tabular-nums">
            <span>{items.length} item(ns) no acervo</span>
            <span aria-hidden="true">·</span>
            <span>{LIB_CATEGORIES.length} categorias</span>
          </div>
        }
      />

      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[#5A7679] absolute left-4 top-1/2 -translate-y-1/2" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar título, autor ou nota…"
            className="saluve-input w-full pl-11 pr-4 py-3 text-sm"
          />
        </div>
        <select
          value={catFilter}
          onChange={(e) => setCatFilter(e.target.value)}
          className="saluve-input px-3.5 py-3 text-sm"
        >
          <option value="all">Todas as categorias</option>
          {LIB_CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
      </div>

      {showForm && (
        <form
          onSubmit={handleSave}
          className="bg-white border border-[#CFE0DC] rounded-2xl p-6 sm:p-8 space-y-5 shadow-xs"
        >
          <div className="flex items-center justify-between border-b border-[#E3ECE9] pb-3.5">
            <h2 className="font-display text-xl font-bold text-[#123F46]">
              {editing ? 'Editar referência' : 'Adicionar referência técnica'}
            </h2>
            <button
              type="button"
              onClick={() => {
                setShowForm(false);
                setEditing(null);
              }}
              className="text-xs font-semibold text-[#385558] hover:text-[#123F46]"
            >
              Fechar
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <label className="space-y-1.5 block">
              <span className="text-xs font-semibold text-[#385558]">Título *</span>
              <input
                required
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                className="saluve-input w-full px-3.5 py-2.5 text-sm"
              />
            </label>
            <label className="space-y-1.5 block">
              <span className="text-xs font-semibold text-[#385558]">Categoria</span>
              <select
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                className="saluve-input w-full px-3.5 py-2.5 text-sm"
              >
                {LIB_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </label>
            <label className="space-y-1.5 block">
              <span className="text-xs font-semibold text-[#385558]">Autor / Instituição</span>
              <input
                value={form.author}
                onChange={(e) => setForm({ ...form, author: e.target.value })}
                className="saluve-input w-full px-3.5 py-2.5 text-sm"
              />
            </label>
            <label className="space-y-1.5 block">
              <span className="text-xs font-semibold text-[#385558]">Link externo (opcional)</span>
              <input
                type="url"
                value={form.referenceUrl}
                onChange={(e) => setForm({ ...form, referenceUrl: e.target.value })}
                placeholder="https://…"
                className="saluve-input w-full px-3.5 py-2.5 text-sm"
              />
            </label>
          </div>
          <label className="space-y-1.5 block">
            <span className="text-xs font-semibold text-[#385558]">Notas de estudo</span>
            <textarea
              rows={3}
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              className="saluve-input w-full px-3.5 py-2.5 text-sm"
            />
          </label>
          <div className="flex gap-3 pt-1">
            <button
              type="submit"
              disabled={saving}
              className="saluve-btn-tactile min-h-[44px] px-6 py-2.5 rounded-xl bg-[#123F46] hover:bg-[#155B52] text-white text-sm font-semibold disabled:opacity-50"
            >
              {saving ? 'Salvando…' : editing ? 'Salvar alterações' : 'Salvar item'}
            </button>
            <button
              type="button"
              onClick={() => {
                setShowForm(false);
                setEditing(null);
              }}
              className="min-h-[44px] px-4 py-2.5 rounded-xl border border-[#B7CECB] bg-white text-sm font-medium text-[#1D4A4E] hover:bg-[#EEF4F2]"
            >
              Cancelar
            </button>
          </div>
        </form>
      )}

      {visible.length === 0 ? (
        <div className="bg-white border border-[#CFE0DC] rounded-2xl p-12 text-center shadow-xs">
          <div className="w-14 h-14 rounded-2xl bg-[#FFF8DC] border border-[#F5DC86] text-[#C94437] flex items-center justify-center mx-auto mb-3">
            <BookOpen className="w-7 h-7" />
          </div>
          <p className="font-display font-bold text-lg text-[#123F46] mb-1">
            Nenhuma referência encontrada na biblioteca técnica
          </p>
          <p className="text-sm text-[#385558]">
            Adicione artigos, diretrizes DSM-5-TR ou materiais para família e escola.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {visible.map((it) => {
            const catIdx = Math.max(0, LIB_CATEGORIES.indexOf(it.category));
            const st = LIB_DOT_STYLES[catIdx % LIB_DOT_STYLES.length];
            return (
              <div
                key={it.id}
                className="bg-white border border-[#CFE0DC] hover:border-[#B7CECB] rounded-2xl overflow-hidden flex flex-col shadow-xs transition-colors"
              >
                <div className="px-5 py-3 bg-[#EEF4F2] border-b border-[#E3ECE9] flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className={`w-2 h-2 rounded-full shrink-0 ${st.dot}`} />
                    <p className={`text-xs font-semibold truncate ${st.text}`}>{it.category}</p>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      onClick={() => openEdit(it)}
                      className="p-1.5 rounded-lg text-[#5A7679] hover:text-[#21B8A8] hover:bg-white transition-colors"
                      title="Editar"
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>
                    <button
                      onClick={async () => {
                        await deleteRecord('library_items', it.id);
                        await onRefresh();
                      }}
                      className="p-1.5 rounded-lg text-[#5A7679] hover:text-red-700 hover:bg-red-50 transition-colors"
                      title="Excluir"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
                <div className="p-5 space-y-2 flex-1 flex flex-col justify-between">
                  <div className="space-y-1">
                    <h3 className="font-display font-bold text-lg text-[#123F46]">{it.title}</h3>
                    {it.author && <p className="text-xs font-medium text-[#5A7679]">{it.author}</p>}
                    {it.notes && (
                      <p className="text-sm text-[#385558] leading-relaxed pt-1">{it.notes}</p>
                    )}
                  </div>
                  {it.referenceUrl && (
                    <a
                      href={it.referenceUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#21B8A8] hover:underline pt-2"
                    >
                      Abrir referência externa
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
