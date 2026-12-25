import { useState } from 'react';
import {
  CheckCircle2,
  Compass,
  Edit3,
  Layers,
  Plus,
  Target,
  Trash2,
} from 'lucide-react';
import {
  deleteRecord,
  saveEvaluation,
  saveIntervention,
} from '../lib/firestoreService';
import { DEVELOPMENT_AREAS, ISLAND_MISSIONS } from '../lib/missionsCatalog';
import { ModuleHeader } from './ModuleHeader';
import type { Evaluation, Intervention, Patient } from '../types/saluve';

export { AbaView } from './AbaView';

// ---------- 1. EVALUATIONS ----------
export function EvaluationsView({
  ownerUid,
  patients,
  evaluations,
  initialPatientId,
  onRefresh,
}: {
  ownerUid: string;
  patients: Patient[];
  evaluations: Evaluation[];
  initialPatientId: string | null;
  onRefresh: () => Promise<void>;
}) {
  const [selectedPatientId, setSelectedPatientId] = useState(initialPatientId || '');
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<Evaluation | null>(null);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    patientId: initialPatientId || patients[0]?.id || '',
    title: '',
    area: DEVELOPMENT_AREAS[0],
    instrument: '',
    performanceLevel: '',
    hypotheses: '',
    status: 'in_progress' as Evaluation['status'],
    date: new Date().toISOString().slice(0, 10),
    summary: '',
    observations: '',
  });

  const openNew = () => {
    setEditing(null);
    setForm({
      patientId: selectedPatientId || patients[0]?.id || '',
      title: '',
      area: DEVELOPMENT_AREAS[0],
      instrument: '',
      performanceLevel: '',
      hypotheses: '',
      status: 'in_progress',
      date: new Date().toISOString().slice(0, 10),
      summary: '',
      observations: '',
    });
    setShowForm(true);
  };

  const openEdit = (ev: Evaluation) => {
    setEditing(ev);
    setForm({
      patientId: ev.patientId,
      title: ev.title,
      area: ev.area,
      instrument: ev.instrument || '',
      performanceLevel: ev.performanceLevel || '',
      hypotheses: ev.hypotheses || '',
      status: ev.status,
      date: ev.date,
      summary: ev.summary || '',
      observations: ev.observations || '',
    });
    setShowForm(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.patientId || !form.title.trim()) return;
    setSaving(true);
    try {
      await saveEvaluation(ownerUid, form, editing?.id);
      await onRefresh();
      setShowForm(false);
      setEditing(null);
    } finally {
      setSaving(false);
    }
  };

  const visible = selectedPatientId
    ? evaluations.filter((e) => e.patientId === selectedPatientId)
    : evaluations;

  const completedCount = visible.filter((e) => e.status === 'completed').length;

  return (
    <div className="module-workspace module-workspace--clinical space-y-6 animate-soft-pop">
      <ModuleHeader
        theme="yellow"
        icon={Layers}
        eyebrow="Investigação clínica"
        title="Avaliação psicopedagógica"
        description="Áreas avaliadas, desempenho observado e hipóteses de aprendizagem organizadas por prontuário."
        actions={
          <button
            onClick={openNew}
            disabled={patients.length === 0}
            className="saluve-btn-tactile min-h-[44px] inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#0F172A] hover:bg-[#1E293B] text-white text-sm font-semibold disabled:opacity-50 whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            Nova avaliação
          </button>
        }
        meta={
          <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-[#475569] font-medium tabular-nums">
            <span>{visible.length} avaliação(ões)</span>
            <span aria-hidden="true">·</span>
            <span className="text-[#158055] font-semibold">{completedCount} concluída(s)</span>
            <span aria-hidden="true">·</span>
            <span>{visible.length - completedCount} em andamento</span>
          </div>
        }
      />

      <div className="bg-white border border-[#E2E8F0] rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center gap-3 shadow-xs">
        <label className="text-xs font-semibold text-[#475569] shrink-0">
          Filtrar por paciente:
        </label>
        <select
          value={selectedPatientId}
          onChange={(e) => setSelectedPatientId(e.target.value)}
          className="saluve-input w-full sm:w-80 px-3.5 py-2 text-sm"
        >
          <option value="">Todos os pacientes</option>
          {patients.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </select>
      </div>

      {showForm && (
        <form
          onSubmit={handleSave}
          className="bg-white border border-[#E2E8F0] rounded-2xl p-6 sm:p-8 space-y-5 shadow-xs"
        >
          <div className="flex items-center justify-between border-b border-[#F1F5F9] pb-3.5">
            <h2 className="font-display text-xl font-bold text-[#0F172A]">
              {editing ? 'Editar avaliação psicopedagógica' : 'Nova avaliação psicopedagógica'}
            </h2>
            <button
              type="button"
              onClick={() => {
                setShowForm(false);
                setEditing(null);
              }}
              className="text-xs font-semibold text-[#475569] hover:text-[#0F172A]"
            >
              Fechar
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <label className="space-y-1.5 block">
              <span className="text-xs font-semibold text-[#475569]">Paciente *</span>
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
              <span className="text-xs font-semibold text-[#475569]">Título *</span>
              <input
                required
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                placeholder="Ex.: Avaliação de leitura e consciência fonológica"
                className="saluve-input w-full px-3.5 py-2.5 text-sm"
              />
            </label>
            <label className="space-y-1.5 block">
              <span className="text-xs font-semibold text-[#475569]">Área</span>
              <select
                value={form.area}
                onChange={(e) => setForm({ ...form, area: e.target.value })}
                className="saluve-input w-full px-3.5 py-2.5 text-sm"
              >
                {DEVELOPMENT_AREAS.map((a) => (
                  <option key={a} value={a}>
                    {a}
                  </option>
                ))}
              </select>
            </label>
            <label className="space-y-1.5 block">
              <span className="text-xs font-semibold text-[#475569]">Recurso / Instrumento</span>
              <input
                value={form.instrument}
                onChange={(e) => setForm({ ...form, instrument: e.target.value })}
                className="saluve-input w-full px-3.5 py-2.5 text-sm"
              />
            </label>
            <label className="space-y-1.5 block">
              <span className="text-xs font-semibold text-[#475569]">Desempenho observado</span>
              <select
                value={form.performanceLevel}
                onChange={(e) => setForm({ ...form, performanceLevel: e.target.value })}
                className="saluve-input w-full px-3.5 py-2.5 text-sm"
              >
                <option value="">Selecionar…</option>
                <option value="Autônomo / adequado à faixa">Autônomo / adequado à faixa</option>
                <option value="Em consolidação com mediação leve">
                  Em consolidação com mediação leve
                </option>
                <option value="Requer apoio visual ou estruturado">
                  Requer apoio visual ou estruturado
                </option>
                <option value="Em investigação inicial">Em investigação inicial</option>
              </select>
            </label>
            <label className="space-y-1.5 block">
              <span className="text-xs font-semibold text-[#475569]">Data / Status</span>
              <div className="flex gap-2">
                <input
                  type="date"
                  value={form.date}
                  onChange={(e) => setForm({ ...form, date: e.target.value })}
                  className="saluve-input flex-1 px-3.5 py-2.5 text-sm font-mono tabular-nums"
                />
                <select
                  value={form.status}
                  onChange={(e) => setForm({ ...form, status: e.target.value as Evaluation['status'] })}
                  className="saluve-input px-3 py-2.5 text-sm"
                >
                  <option value="in_progress">Em andamento</option>
                  <option value="completed">Concluída</option>
                </select>
              </div>
            </label>
          </div>
          <label className="space-y-1.5 block">
            <span className="text-xs font-semibold text-[#475569]">Síntese avaliativa</span>
            <textarea
              rows={2}
              value={form.summary}
              onChange={(e) => setForm({ ...form, summary: e.target.value })}
              className="saluve-input w-full px-3.5 py-2.5 text-sm"
            />
          </label>
          <label className="space-y-1.5 block">
            <span className="text-xs font-semibold text-[#475569]">Hipóteses de aprendizagem</span>
            <textarea
              rows={2}
              value={form.hypotheses}
              onChange={(e) => setForm({ ...form, hypotheses: e.target.value })}
              placeholder="Hipóteses psicopedagógicas a investigar ou acompanhar (não constituem diagnóstico isolado)…"
              className="saluve-input w-full px-3.5 py-2.5 text-sm"
            />
          </label>
          <label className="space-y-1.5 block">
            <span className="text-xs font-semibold text-[#475569]">Observações complementares</span>
            <textarea
              rows={2}
              value={form.observations}
              onChange={(e) => setForm({ ...form, observations: e.target.value })}
              className="saluve-input w-full px-3.5 py-2.5 text-sm"
            />
          </label>
          <div className="flex gap-3 pt-1">
            <button
              type="submit"
              disabled={saving}
              className="saluve-btn-tactile min-h-[44px] px-6 py-2.5 rounded-xl bg-[#0F172A] hover:bg-[#1E293B] text-white text-sm font-semibold disabled:opacity-50"
            >
              {saving ? 'Salvando…' : editing ? 'Salvar alterações' : 'Salvar avaliação'}
            </button>
            <button
              type="button"
              onClick={() => {
                setShowForm(false);
                setEditing(null);
              }}
              className="min-h-[44px] px-4 py-2.5 rounded-xl border border-[#CBD5E1] bg-white text-sm font-medium text-[#334155] hover:bg-[#F8FAFC]"
            >
              Cancelar
            </button>
          </div>
        </form>
      )}

      {visible.length === 0 ? (
        <div className="bg-white border border-[#E2E8F0] rounded-2xl p-12 text-center shadow-xs">
          <div className="w-14 h-14 rounded-2xl bg-[#FFFBEB] border border-[#FDE68A] text-[#B45309] flex items-center justify-center mx-auto mb-3">
            <Layers className="w-7 h-7" />
          </div>
          <p className="font-display font-bold text-lg text-[#0F172A] mb-1">
            Nenhuma avaliação registrada
          </p>
          <p className="text-sm text-[#475569]">
            Use o botão “Nova avaliação” para iniciar a investigação clínica.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {visible.map((ev) => {
            const isDone = ev.status === 'completed';
            return (
              <div
                key={ev.id}
                className="bg-white border border-[#E2E8F0] hover:border-[#CBD5E1] rounded-2xl overflow-hidden flex flex-col shadow-xs transition-colors"
              >
                <div className="px-5 py-3.5 bg-[#F8FAFC] border-b border-[#F1F5F9] flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className={`w-2 h-2 rounded-full shrink-0 ${
                        isDone ? 'bg-[#158055]' : 'bg-[#D97706]'
                      }`}
                    />
                    <p className="text-xs font-semibold text-[#334155] truncate">
                      {ev.area} · {isDone ? 'Concluída' : 'Em andamento'}
                    </p>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    {!isDone && (
                      <button
                        onClick={async () => {
                          await saveEvaluation(ownerUid, { ...ev, status: 'completed' }, ev.id);
                          await onRefresh();
                        }}
                        className="p-1.5 rounded-lg text-[#158055] hover:bg-white transition-colors"
                        title="Marcar como concluída"
                      >
                        <CheckCircle2 className="w-4 h-4" />
                      </button>
                    )}
                    <button
                      onClick={() => openEdit(ev)}
                      className="p-1.5 rounded-lg text-[#64748B] hover:text-[#0B74B8] hover:bg-white transition-colors"
                      title="Editar"
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>
                    <button
                      onClick={async () => {
                        await deleteRecord('evaluations', ev.id);
                        await onRefresh();
                      }}
                      className="p-1.5 rounded-lg text-[#64748B] hover:text-red-700 hover:bg-red-50 transition-colors"
                      title="Excluir"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div className="p-5 space-y-3 flex-1">
                  <div>
                    <h3 className="font-display font-bold text-lg text-[#0F172A] leading-snug">
                      {ev.title}
                    </h3>
                    <p className="text-xs text-[#64748B] mt-1">
                      <span className="font-medium text-[#334155]">
                        {patients.find((p) => p.id === ev.patientId)?.name || 'Paciente'}
                      </span>
                      {' · '}
                      <span className="font-mono tabular-nums">
                        {ev.date.split('-').reverse().join('/')}
                      </span>
                      {ev.instrument ? ` · ${ev.instrument}` : ''}
                    </p>
                  </div>
                  {ev.performanceLevel && (
                    <p className="text-xs font-semibold text-[#0B74B8]">{ev.performanceLevel}</p>
                  )}
                  {ev.summary && (
                    <p className="text-sm text-[#475569] leading-relaxed">{ev.summary}</p>
                  )}
                  {ev.hypotheses && (
                    <div className="rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] px-3.5 py-2.5 text-xs text-[#334155] leading-relaxed">
                      <span className="font-semibold text-[#0F172A]">Hipóteses: </span>
                      {ev.hypotheses}
                    </div>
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

// ---------- 2. INTERVENTIONS ----------
export function InterventionsView({
  ownerUid,
  patients,
  interventions,
  initialPatientId,
  onOpenPlay,
  onRefresh,
}: {
  ownerUid: string;
  patients: Patient[];
  interventions: Intervention[];
  initialPatientId: string | null;
  onOpenPlay: (patientId: string) => void;
  onRefresh: () => Promise<void>;
}) {
  const [selectedPatientId, setSelectedPatientId] = useState(initialPatientId || '');
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<Intervention | null>(null);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    patientId: initialPatientId || patients[0]?.id || '',
    title: '',
    domain: DEVELOPMENT_AREAS[0],
    objective: '',
    strategies: '',
    targetDate: '',
    weeklyFrequency: '',
    reviewCriteria: '',
    progress: 20,
    status: 'active' as Intervention['status'],
    linkedMissionIds: [] as string[],
  });

  const openNew = () => {
    setEditing(null);
    setForm({
      patientId: selectedPatientId || patients[0]?.id || '',
      title: '',
      domain: DEVELOPMENT_AREAS[0],
      objective: '',
      strategies: '',
      targetDate: '',
      weeklyFrequency: '',
      reviewCriteria: '',
      progress: 20,
      status: 'active',
      linkedMissionIds: [],
    });
    setShowForm(true);
  };

  const openEdit = (item: Intervention) => {
    setEditing(item);
    setForm({
      patientId: item.patientId,
      title: item.title,
      domain: item.domain,
      objective: item.objective,
      strategies: item.strategies || '',
      targetDate: item.targetDate || '',
      weeklyFrequency: item.weeklyFrequency || '',
      reviewCriteria: item.reviewCriteria || '',
      progress: item.progress,
      status: item.status,
      linkedMissionIds: item.linkedMissionIds || [],
    });
    setShowForm(true);
  };

  const suggestedMissions = ISLAND_MISSIONS.filter(
    (m) => m.domain.toLowerCase() === form.domain.toLowerCase()
  );

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.patientId || !form.title.trim() || !form.objective.trim()) return;
    setSaving(true);
    try {
      await saveIntervention(ownerUid, form, editing?.id);
      await onRefresh();
      setShowForm(false);
      setEditing(null);
    } finally {
      setSaving(false);
    }
  };

  const visible = selectedPatientId
    ? interventions.filter((i) => i.patientId === selectedPatientId)
    : interventions;

  const avgProgress =
    visible.length > 0
      ? Math.round(visible.reduce((acc, i) => acc + i.progress, 0) / visible.length)
      : 0;

  return (
    <div className="module-workspace module-workspace--clinical space-y-6 animate-soft-pop">
      <ModuleHeader
        theme="green"
        icon={Target}
        eyebrow="Metas e estratégias"
        title="Plano de intervenção"
        description="Objetivos individuais com meta, frequência, critério de revisão e integração com as missões do Saluve Play."
        actions={
          <button
            onClick={openNew}
            disabled={patients.length === 0}
            className="saluve-btn-tactile min-h-[44px] inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#158055] hover:bg-[#116845] text-white text-sm font-semibold disabled:opacity-50 whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            Novo objetivo
          </button>
        }
        meta={
          <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-[#475569] tabular-nums">
            <span>{visible.length} objetivo(s)</span>
            <span aria-hidden="true">·</span>
            <span className="font-semibold text-[#158055]">Progresso médio: {avgProgress}%</span>
            <span aria-hidden="true">·</span>
            <span>{visible.filter((i) => i.status === 'achieved').length} alcançado(s)</span>
          </div>
        }
      />

      <div className="bg-white border border-[#E2E8F0] rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center gap-3 shadow-xs">
        <label className="text-xs font-semibold text-[#475569] shrink-0">
          Filtrar por paciente:
        </label>
        <select
          value={selectedPatientId}
          onChange={(e) => setSelectedPatientId(e.target.value)}
          className="saluve-input w-full sm:w-80 px-3.5 py-2 text-sm"
        >
          <option value="">Todos os pacientes</option>
          {patients.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </select>
      </div>

      {showForm && (
        <form
          onSubmit={handleSave}
          className="bg-white border border-[#E2E8F0] rounded-2xl p-6 sm:p-8 space-y-5 shadow-xs"
        >
          <div className="flex items-center justify-between border-b border-[#F1F5F9] pb-3.5">
            <h2 className="font-display text-xl font-bold text-[#0F172A]">
              {editing ? 'Editar objetivo de intervenção' : 'Novo objetivo de intervenção'}
            </h2>
            <button
              type="button"
              onClick={() => {
                setShowForm(false);
                setEditing(null);
              }}
              className="text-xs font-semibold text-[#475569] hover:text-[#0F172A]"
            >
              Fechar
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <label className="space-y-1.5 block">
              <span className="text-xs font-semibold text-[#475569]">Paciente *</span>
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
              <span className="text-xs font-semibold text-[#475569]">
                Área de desenvolvimento *
              </span>
              <select
                value={form.domain}
                onChange={(e) => setForm({ ...form, domain: e.target.value })}
                className="saluve-input w-full px-3.5 py-2.5 text-sm"
              >
                {DEVELOPMENT_AREAS.map((a) => (
                  <option key={a} value={a}>
                    {a}
                  </option>
                ))}
              </select>
            </label>
            <label className="space-y-1.5 block md:col-span-2">
              <span className="text-xs font-semibold text-[#475569]">Título do objetivo *</span>
              <input
                required
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                placeholder="Ex.: Ampliar atenção sustentada em tarefas visuais"
                className="saluve-input w-full px-3.5 py-2.5 text-sm"
              />
            </label>
            <label className="space-y-1.5 block">
              <span className="text-xs font-semibold text-[#475569]">Prazo-alvo (opcional)</span>
              <input
                type="date"
                value={form.targetDate}
                onChange={(e) => setForm({ ...form, targetDate: e.target.value })}
                className="saluve-input w-full px-3.5 py-2.5 text-sm font-mono tabular-nums"
              />
            </label>
            <label className="space-y-1.5 block">
              <span className="text-xs font-semibold text-[#475569]">Frequência semanal</span>
              <input
                value={form.weeklyFrequency}
                onChange={(e) => setForm({ ...form, weeklyFrequency: e.target.value })}
                placeholder="Ex.: 2x por semana + prática em casa"
                className="saluve-input w-full px-3.5 py-2.5 text-sm"
              />
            </label>
          </div>
          <label className="space-y-1.5 block">
            <span className="text-xs font-semibold text-[#475569]">Descrição do objetivo *</span>
            <textarea
              required
              rows={2}
              value={form.objective}
              onChange={(e) => setForm({ ...form, objective: e.target.value })}
              className="saluve-input w-full px-3.5 py-2.5 text-sm"
            />
          </label>
          <label className="space-y-1.5 block">
            <span className="text-xs font-semibold text-[#475569]">Estratégias e recursos</span>
            <textarea
              rows={2}
              value={form.strategies}
              onChange={(e) => setForm({ ...form, strategies: e.target.value })}
              className="saluve-input w-full px-3.5 py-2.5 text-sm"
            />
          </label>
          <label className="space-y-1.5 block">
            <span className="text-xs font-semibold text-[#475569]">
              Critério de revisão / alcance
            </span>
            <input
              value={form.reviewCriteria}
              onChange={(e) => setForm({ ...form, reviewCriteria: e.target.value })}
              placeholder="Ex.: 80% de acerto em 3 sessões consecutivas"
              className="saluve-input w-full px-3.5 py-2.5 text-sm"
            />
          </label>

          {suggestedMissions.length > 0 && (
            <div className="p-4 rounded-xl bg-[#FFF9EE] border border-[#F3DEC0] space-y-2.5">
              <p className="text-xs font-semibold text-[#9A420C]">
                Missões do Saluve Play compatíveis com {form.domain}:
              </p>
              <div className="flex flex-wrap gap-2">
                {suggestedMissions.map((m) => {
                  const active = form.linkedMissionIds.includes(m.id);
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() =>
                        setForm((f) => ({
                          ...f,
                          linkedMissionIds: active
                            ? f.linkedMissionIds.filter((id) => id !== m.id)
                            : [...f.linkedMissionIds, m.id],
                        }))
                      }
                      className={`px-3.5 py-2 rounded-xl border text-xs font-semibold transition-colors ${
                        active
                          ? 'bg-[#C95B12] border-[#C95B12] text-white'
                          : 'bg-white border-[#F3DEC0] text-[#0F172A] hover:border-[#C95B12]/50'
                      }`}
                    >
                      {m.title}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <div className="flex gap-3 pt-1">
            <button
              type="submit"
              disabled={saving}
              className="saluve-btn-tactile min-h-[44px] px-6 py-2.5 rounded-xl bg-[#158055] hover:bg-[#116845] text-white text-sm font-semibold disabled:opacity-50"
            >
              {saving ? 'Salvando…' : editing ? 'Salvar alterações' : 'Salvar objetivo'}
            </button>
            <button
              type="button"
              onClick={() => {
                setShowForm(false);
                setEditing(null);
              }}
              className="min-h-[44px] px-4 py-2.5 rounded-xl border border-[#CBD5E1] bg-white text-sm font-medium text-[#334155] hover:bg-[#F8FAFC]"
            >
              Cancelar
            </button>
          </div>
        </form>
      )}

      {visible.length === 0 ? (
        <div className="bg-white border border-[#E2E8F0] rounded-2xl p-12 text-center shadow-xs">
          <div className="w-14 h-14 rounded-2xl bg-[#ECFDF5] border border-[#BBF7D0] text-[#158055] flex items-center justify-center mx-auto mb-3">
            <Target className="w-7 h-7" />
          </div>
          <p className="font-display font-bold text-lg text-[#0F172A] mb-1">
            Nenhum plano de intervenção cadastrado
          </p>
          <p className="text-sm text-[#475569]">
            Crie um novo objetivo para acompanhar metas clínicas e conectar missões do Saluve Play.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {visible.map((item) => {
            const isAchieved = item.status === 'achieved';
            const isPaused = item.status === 'paused';
            return (
              <div
                key={item.id}
                className="bg-white border border-[#E2E8F0] hover:border-[#CBD5E1] rounded-2xl overflow-hidden flex flex-col shadow-xs transition-colors"
              >
                <div className="px-5 py-3.5 bg-[#F8FAFC] border-b border-[#F1F5F9] flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className={`w-2 h-2 rounded-full shrink-0 ${
                        isAchieved
                          ? 'bg-[#158055]'
                          : isPaused
                            ? 'bg-[#94A3B8]'
                            : 'bg-[#0B74B8]'
                      }`}
                    />
                    <p className="text-xs font-semibold text-[#334155] truncate">
                      {item.domain} ·{' '}
                      {isAchieved ? 'Alcançado' : isPaused ? 'Pausa' : 'Ativo'}
                    </p>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      onClick={() => openEdit(item)}
                      className="p-1.5 rounded-lg text-[#64748B] hover:text-[#0B74B8] hover:bg-white transition-colors"
                      title="Editar"
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>
                    <button
                      onClick={async () => {
                        await deleteRecord('interventions', item.id);
                        await onRefresh();
                      }}
                      className="p-1.5 rounded-lg text-[#64748B] hover:text-red-700 hover:bg-red-50 transition-colors"
                      title="Excluir"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div className="p-5 space-y-4 flex-1 flex flex-col justify-between">
                  <div className="space-y-2">
                    <div>
                      <h3 className="font-display font-bold text-lg text-[#0F172A] leading-snug">
                        {item.title}
                      </h3>
                      <p className="text-xs text-[#64748B] mt-1 tabular-nums">
                        <span className="font-medium text-[#334155]">
                          {patients.find((p) => p.id === item.patientId)?.name || 'Paciente'}
                        </span>
                        {item.weeklyFrequency ? ` · ${item.weeklyFrequency}` : ''}
                        {item.targetDate
                          ? ` · Meta: ${item.targetDate.split('-').reverse().join('/')}`
                          : ''}
                      </p>
                    </div>
                    <p className="text-sm text-[#475569] leading-relaxed">{item.objective}</p>
                    {item.reviewCriteria && (
                      <p className="text-xs text-[#334155]">
                        <span className="font-semibold text-[#158055]">Critério:</span>{' '}
                        {item.reviewCriteria}
                      </p>
                    )}
                  </div>

                  <div className="space-y-3 pt-2">
                    <div className="rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] px-4 py-3 space-y-2">
                      <div className="flex justify-between text-xs tabular-nums">
                        <span className="font-medium text-[#475569]">Evolução do objetivo</span>
                        <span className="font-mono font-bold text-sm text-[#158055]">
                          {item.progress}%
                        </span>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={100}
                        step={5}
                        value={item.progress}
                        onChange={async (e) => {
                          const progress = Number(e.target.value);
                          await saveIntervention(
                            ownerUid,
                            {
                              ...item,
                              progress,
                              status: progress >= 100 ? 'achieved' : 'active',
                            },
                            item.id
                          );
                          await onRefresh();
                        }}
                        className="w-full accent-[#158055] cursor-pointer"
                      />
                    </div>
                    <button
                      onClick={() => onOpenPlay(item.patientId)}
                      className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl bg-[#FFF9EE] hover:bg-[#FFF3DC] border border-[#F3DEC0] text-[#9A420C] text-xs font-semibold transition-colors"
                    >
                      <Compass className="w-4 h-4" />
                      Abrir missões compatíveis no Saluve Play
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
