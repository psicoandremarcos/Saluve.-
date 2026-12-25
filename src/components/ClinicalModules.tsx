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
        description="Áreas avaliadas, desempenho observado e hipóteses de aprendizagem organizadas visualmente."
        actions={
          <button
            onClick={openNew}
            disabled={patients.length === 0}
            className="saluve-btn-tactile inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#152836] text-white text-sm font-bold disabled:opacity-50 whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            Nova avaliação
          </button>
        }
        meta={
          <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-[#152836]/80 font-medium tabular-nums">
            <span>{visible.length} avaliação(ões)</span>
            <span aria-hidden="true">·</span>
            <span>{completedCount} concluída(s)</span>
            <span aria-hidden="true">·</span>
            <span>{visible.length - completedCount} em andamento</span>
          </div>
        }
      />

      <div className="saluve-card rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center gap-3">
        <label className="text-xs font-semibold text-[#B88200] shrink-0">Filtrar por paciente:</label>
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
        <form onSubmit={handleSave} className="saluve-card rounded-3xl p-6 sm:p-8 space-y-4">
          <div className="flex items-center justify-between border-b border-[#DCE8F2] pb-3">
            <h2 className="font-display text-xl font-bold text-[#152836]">
              {editing ? 'Editar avaliação psicopedagógica' : 'Nova avaliação psicopedagógica'}
            </h2>
            <button
              type="button"
              onClick={() => {
                setShowForm(false);
                setEditing(null);
              }}
              className="text-xs font-semibold text-[#506575] hover:text-[#152836]"
            >
              Fechar
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <label className="space-y-1.5 block">
              <span className="text-xs font-semibold text-[#506575]">Paciente *</span>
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
              <span className="text-xs font-semibold text-[#506575]">Título *</span>
              <input
                required
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                placeholder="Ex.: Avaliação de leitura e consciência fonológica"
                className="saluve-input w-full px-3.5 py-2.5 text-sm"
              />
            </label>
            <label className="space-y-1.5 block">
              <span className="text-xs font-semibold text-[#506575]">Área</span>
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
              <span className="text-xs font-semibold text-[#506575]">Recurso / Instrumento</span>
              <input
                value={form.instrument}
                onChange={(e) => setForm({ ...form, instrument: e.target.value })}
                className="saluve-input w-full px-3.5 py-2.5 text-sm"
              />
            </label>
            <label className="space-y-1.5 block">
              <span className="text-xs font-semibold text-[#506575]">Desempenho observado</span>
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
              <span className="text-xs font-semibold text-[#506575]">Data / Status</span>
              <div className="flex gap-2">
                <input
                  type="date"
                  value={form.date}
                  onChange={(e) => setForm({ ...form, date: e.target.value })}
                  className="saluve-input flex-1 px-3.5 py-2.5 text-sm"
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
            <span className="text-xs font-semibold text-[#506575]">Síntese avaliativa</span>
            <textarea
              rows={2}
              value={form.summary}
              onChange={(e) => setForm({ ...form, summary: e.target.value })}
              className="saluve-input w-full px-3.5 py-2.5 text-sm"
            />
          </label>
          <label className="space-y-1.5 block">
            <span className="text-xs font-semibold text-[#506575]">Hipóteses de aprendizagem</span>
            <textarea
              rows={2}
              value={form.hypotheses}
              onChange={(e) => setForm({ ...form, hypotheses: e.target.value })}
              placeholder="Hipóteses psicopedagógicas a investigar ou acompanhar (não constituem diagnóstico isolado)…"
              className="saluve-input w-full px-3.5 py-2.5 text-sm"
            />
          </label>
          <label className="space-y-1.5 block">
            <span className="text-xs font-semibold text-[#506575]">Observações complementares</span>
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
              className="saluve-btn-tactile px-6 py-2.5 rounded-xl bg-[#E5A500] text-[#152836] text-sm font-bold disabled:opacity-50"
            >
              {saving ? 'Salvando…' : editing ? 'Salvar alterações' : 'Salvar avaliação'}
            </button>
            <button
              type="button"
              onClick={() => {
                setShowForm(false);
                setEditing(null);
              }}
              className="px-4 py-2.5 rounded-xl border border-[#DCE8F2] bg-white text-sm font-medium text-[#506575]"
            >
              Cancelar
            </button>
          </div>
        </form>
      )}

      {visible.length === 0 ? (
        <div className="saluve-card rounded-3xl p-12 text-center">
          <div className="w-14 h-14 rounded-2xl bg-[#FFF6DC] text-[#C98500] flex items-center justify-center mx-auto mb-3">
            <Layers className="w-7 h-7" />
          </div>
          <p className="text-sm text-[#506575]">Nenhuma avaliação registrada.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {visible.map((ev) => (
            <div
              key={ev.id}
              className="saluve-card saluve-card-interactive rounded-3xl overflow-hidden flex flex-col"
            >
              <div className="px-5 py-3.5 bg-[#FFF9E6] border-b border-[#F3E2A6] flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-xs font-bold text-[#B88200] truncate">
                    {ev.area} · {ev.status === 'completed' ? 'Concluída' : 'Em andamento'}
                  </p>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  {ev.status !== 'completed' && (
                    <button
                      onClick={async () => {
                        await saveEvaluation(ownerUid, { ...ev, status: 'completed' }, ev.id);
                        await onRefresh();
                      }}
                      className="p-1.5 rounded-lg text-[#1F8A5B] hover:bg-white/80"
                      title="Marcar como concluída"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                    </button>
                  )}
                  <button
                    onClick={() => openEdit(ev)}
                    className="p-1.5 rounded-lg text-[#506575] hover:text-[#0B74B8] hover:bg-white/80"
                    title="Editar"
                  >
                    <Edit3 className="w-4 h-4" />
                  </button>
                  <button
                    onClick={async () => {
                      await deleteRecord('evaluations', ev.id);
                      await onRefresh();
                    }}
                    className="p-1.5 rounded-lg text-[#506575] hover:text-red-700 hover:bg-red-50"
                    title="Excluir"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="p-5 space-y-2.5 flex-1">
                <div>
                  <h3 className="font-display font-bold text-lg text-[#152836]">{ev.title}</h3>
                  <p className="text-xs text-[#506575] tabular-nums mt-0.5">
                    {patients.find((p) => p.id === ev.patientId)?.name || 'Paciente'} ·{' '}
                    {ev.date.split('-').reverse().join('/')}
                    {ev.instrument ? ` · ${ev.instrument}` : ''}
                  </p>
                </div>
                {ev.performanceLevel && (
                  <p className="text-xs font-semibold text-[#0B74B8]">{ev.performanceLevel}</p>
                )}
                {ev.summary && <p className="text-sm text-[#506575] leading-relaxed">{ev.summary}</p>}
                {ev.hypotheses && (
                  <div className="rounded-2xl bg-[#F4F9FD] px-3.5 py-2.5 text-xs text-[#152836]">
                    <span className="font-bold text-[#0B74B8]">Hipóteses: </span>
                    {ev.hypotheses}
                  </div>
                )}
              </div>
            </div>
          ))}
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
            className="saluve-btn-tactile inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-white text-[#16794E] text-sm font-bold disabled:opacity-50 whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            Novo objetivo
          </button>
        }
        meta={
          <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-white/90 tabular-nums">
            <span>{visible.length} objetivo(s)</span>
            <span aria-hidden="true">·</span>
            <span>Progresso médio: {avgProgress}%</span>
            <span aria-hidden="true">·</span>
            <span>{visible.filter((i) => i.status === 'achieved').length} alcançado(s)</span>
          </div>
        }
      />

      <div className="saluve-card rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center gap-3">
        <label className="text-xs font-semibold text-[#1F8A5B] shrink-0">Filtrar por paciente:</label>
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
        <form onSubmit={handleSave} className="saluve-card rounded-3xl p-6 sm:p-8 space-y-4">
          <div className="flex items-center justify-between border-b border-[#DCE8F2] pb-3">
            <h2 className="font-display text-xl font-bold text-[#152836]">
              {editing ? 'Editar objetivo de intervenção' : 'Novo objetivo de intervenção'}
            </h2>
            <button
              type="button"
              onClick={() => {
                setShowForm(false);
                setEditing(null);
              }}
              className="text-xs font-semibold text-[#506575] hover:text-[#152836]"
            >
              Fechar
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <label className="space-y-1.5 block">
              <span className="text-xs font-semibold text-[#506575]">Paciente *</span>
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
              <span className="text-xs font-semibold text-[#506575]">Área de desenvolvimento *</span>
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
              <span className="text-xs font-semibold text-[#506575]">Título do objetivo *</span>
              <input
                required
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                placeholder="Ex.: Ampliar atenção sustentada em tarefas visuais"
                className="saluve-input w-full px-3.5 py-2.5 text-sm"
              />
            </label>
            <label className="space-y-1.5 block">
              <span className="text-xs font-semibold text-[#506575]">Prazo-alvo (opcional)</span>
              <input
                type="date"
                value={form.targetDate}
                onChange={(e) => setForm({ ...form, targetDate: e.target.value })}
                className="saluve-input w-full px-3.5 py-2.5 text-sm"
              />
            </label>
            <label className="space-y-1.5 block">
              <span className="text-xs font-semibold text-[#506575]">Frequência semanal</span>
              <input
                value={form.weeklyFrequency}
                onChange={(e) => setForm({ ...form, weeklyFrequency: e.target.value })}
                placeholder="Ex.: 2x por semana + prática em casa"
                className="saluve-input w-full px-3.5 py-2.5 text-sm"
              />
            </label>
          </div>
          <label className="space-y-1.5 block">
            <span className="text-xs font-semibold text-[#506575]">Descrição do objetivo *</span>
            <textarea
              required
              rows={2}
              value={form.objective}
              onChange={(e) => setForm({ ...form, objective: e.target.value })}
              className="saluve-input w-full px-3.5 py-2.5 text-sm"
            />
          </label>
          <label className="space-y-1.5 block">
            <span className="text-xs font-semibold text-[#506575]">Estratégias e recursos</span>
            <textarea
              rows={2}
              value={form.strategies}
              onChange={(e) => setForm({ ...form, strategies: e.target.value })}
              className="saluve-input w-full px-3.5 py-2.5 text-sm"
            />
          </label>
          <label className="space-y-1.5 block">
            <span className="text-xs font-semibold text-[#506575]">Critério de revisão / alcance</span>
            <input
              value={form.reviewCriteria}
              onChange={(e) => setForm({ ...form, reviewCriteria: e.target.value })}
              placeholder="Ex.: 80% de acerto em 3 sessões consecutivas"
              className="saluve-input w-full px-3.5 py-2.5 text-sm"
            />
          </label>

          {suggestedMissions.length > 0 && (
            <div className="p-4 rounded-2xl bg-[#FFF6EE] space-y-2">
              <p className="text-xs font-bold text-[#C4550E]">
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
                      className={`px-3.5 py-2 rounded-xl border text-xs font-semibold transition-all ${
                        active
                          ? 'bg-gradient-to-r from-[#DC6819] to-[#F48B3B] border-[#DC6819] text-white'
                          : 'bg-white border-[#F3D2B6] text-[#152836]'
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
              className="saluve-btn-tactile px-6 py-2.5 rounded-xl bg-gradient-to-r from-[#1F8A5B] to-[#36AF73] text-white text-sm font-bold disabled:opacity-50"
            >
              {saving ? 'Salvando…' : editing ? 'Salvar alterações' : 'Salvar objetivo'}
            </button>
            <button
              type="button"
              onClick={() => {
                setShowForm(false);
                setEditing(null);
              }}
              className="px-4 py-2.5 rounded-xl border border-[#DCE8F2] bg-white text-sm font-medium text-[#506575]"
            >
              Cancelar
            </button>
          </div>
        </form>
      )}

      {visible.length === 0 ? (
        <div className="saluve-card rounded-3xl p-12 text-center">
          <div className="w-14 h-14 rounded-2xl bg-[#E8F7F0] text-[#1F8A5B] flex items-center justify-center mx-auto mb-3">
            <Target className="w-7 h-7" />
          </div>
          <p className="text-sm text-[#506575]">Nenhum plano de intervenção cadastrado.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {visible.map((item) => (
            <div
              key={item.id}
              className="saluve-card saluve-card-interactive rounded-3xl overflow-hidden flex flex-col"
            >
              <div className="px-5 py-3.5 bg-[#EFFAF4] border-b border-[#CBEAD9] flex items-center justify-between gap-2">
                <p className="text-xs font-bold text-[#16794E] truncate">
                  {item.domain} ·{' '}
                  {item.status === 'achieved'
                    ? 'Alcançado'
                    : item.status === 'paused'
                      ? 'Pausa'
                      : 'Ativo'}
                </p>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    onClick={() => openEdit(item)}
                    className="p-1.5 rounded-lg text-[#506575] hover:text-[#0B74B8] hover:bg-white/80"
                    title="Editar"
                  >
                    <Edit3 className="w-4 h-4" />
                  </button>
                  <button
                    onClick={async () => {
                      await deleteRecord('interventions', item.id);
                      await onRefresh();
                    }}
                    className="p-1.5 rounded-lg text-[#506575] hover:text-red-700 hover:bg-red-50"
                    title="Excluir"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="p-5 space-y-3.5 flex-1 flex flex-col justify-between">
                <div className="space-y-2">
                  <div>
                    <h3 className="font-display font-bold text-lg text-[#152836]">
                      {item.title}
                    </h3>
                    <p className="text-xs text-[#506575] mt-0.5 tabular-nums">
                      {patients.find((p) => p.id === item.patientId)?.name || 'Paciente'}
                      {item.weeklyFrequency ? ` · ${item.weeklyFrequency}` : ''}
                      {item.targetDate
                        ? ` · Meta: ${item.targetDate.split('-').reverse().join('/')}`
                        : ''}
                    </p>
                  </div>
                  <p className="text-sm text-[#506575] leading-relaxed">{item.objective}</p>
                  {item.reviewCriteria && (
                    <p className="text-xs text-[#152836]">
                      <span className="font-semibold text-[#16794E]">Critério:</span>{' '}
                      {item.reviewCriteria}
                    </p>
                  )}
                </div>

                <div className="space-y-3 pt-2">
                  <div className="rounded-2xl bg-[#F4F9FD] px-4 py-3 space-y-1.5">
                    <div className="flex justify-between text-xs tabular-nums">
                      <span className="font-medium text-[#506575]">Evolução do objetivo</span>
                      <span className="font-display font-bold text-base text-[#1F8A5B]">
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
                      className="w-full accent-[#1F8A5B] cursor-pointer"
                    />
                  </div>
                  <button
                    onClick={() => onOpenPlay(item.patientId)}
                    className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl bg-[#FFF3E8] text-[#C4550E] text-xs font-bold hover:bg-[#FFE6CF] transition-colors"
                  >
                    <Compass className="w-4 h-4" />
                    Abrir missões compatíveis no Saluve Play
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
