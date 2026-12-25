import { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  Edit3,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Trash2,
  TrendingUp,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  deleteRecord,
  saveAbaProgram,
  saveAbaSession,
} from '../lib/firestoreService';
import { ModuleHeader } from './ModuleHeader';
import type { AbaProgram, AbaSession, Patient } from '../types/saluve';

const PROMPT_LEVELS = [
  'Independente',
  'Dica gestual',
  'Dica verbal',
  'Dica visual',
  'Modelo / imitação',
  'Ajuda física parcial',
  'Ajuda física total',
];

const ABA_DOMAINS = [
  'Comunicação funcional',
  'Mando / pedidos',
  'Tato / nomeação',
  'Intraverbal',
  'Imitação motora',
  'Atenção compartilhada',
  'Habilidades sociais',
  'Autonomia e AVD',
  'Regulação emocional',
  'Brincar funcional',
  'Pré-acadêmico / acadêmico',
];

function formatSeconds(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function AbaView({
  ownerUid,
  patients,
  programs,
  sessions,
  initialPatientId,
  onRefresh,
}: {
  ownerUid: string;
  patients: Patient[];
  programs: AbaProgram[];
  sessions: AbaSession[];
  initialPatientId: string | null;
  onRefresh: () => Promise<void>;
}) {
  const [selectedPatientId, setSelectedPatientId] = useState(initialPatientId || '');
  const [selectedProgramId, setSelectedProgramId] = useState<string>('');
  const [tab, setTab] = useState<'programs' | 'session' | 'evolution'>('programs');

  // Program form
  const [showProgramForm, setShowProgramForm] = useState(false);
  const [editingProgram, setEditingProgram] = useState<AbaProgram | null>(null);
  const [savingProgram, setSavingProgram] = useState(false);
  const [progForm, setProgForm] = useState({
    patientId: initialPatientId || patients[0]?.id || '',
    programName: '',
    domain: ABA_DOMAINS[0],
    targetBehavior: '',
    promptLevel: 'Dica visual',
    criterionPercent: 80,
    trialsCount: 0,
    independentCount: 0,
    status: 'active' as AbaProgram['status'],
    notes: '',
  });

  // Detailed Session logger state
  const [savingSession, setSavingSession] = useState(false);
  const [sessionMsg, setSessionMsg] = useState<string | null>(null);
  const [timerRunning, setTimerRunning] = useState(false);
  const [timerSec, setTimerSec] = useState(0);
  const [sessionForm, setSessionForm] = useState({
    programId: '',
    date: new Date().toISOString().slice(0, 10),
    frequencyCount: 0,
    independentCount: 0,
    promptedCount: 0,
    errorCount: 0,
    noResponseCount: 0,
    dominantPromptLevel: 'Dica visual',
    abcAntecedent: '',
    abcBehavior: '',
    abcConsequence: '',
    notes: '',
  });

  useEffect(() => {
    if (initialPatientId) setSelectedPatientId(initialPatientId);
  }, [initialPatientId]);

  useEffect(() => {
    if (!timerRunning) return;
    const id = window.setInterval(() => setTimerSec((s) => s + 1), 1000);
    return () => window.clearInterval(id);
  }, [timerRunning]);

  const visiblePrograms = useMemo(
    () =>
      selectedPatientId
        ? programs.filter((p) => p.patientId === selectedPatientId)
        : programs,
    [programs, selectedPatientId]
  );

  const activeProgram =
    visiblePrograms.find((p) => p.id === (sessionForm.programId || selectedProgramId)) ||
    visiblePrograms[0] ||
    null;

  const visibleSessions = useMemo(() => {
    const base = selectedPatientId
      ? sessions.filter((s) => s.patientId === selectedPatientId)
      : sessions;
    const byProg = selectedProgramId
      ? base.filter((s) => s.programId === selectedProgramId)
      : base;
    return [...byProg].sort((a, b) => a.date.localeCompare(b.date));
  }, [sessions, selectedPatientId, selectedProgramId]);

  const chartData = useMemo(
    () =>
      visibleSessions.map((s, idx) => {
        const pct = s.trialsTotal > 0 ? Math.round((s.independentCount / s.trialsTotal) * 100) : 0;
        return {
          sessao: `S${idx + 1} (${s.date.split('-').reverse().slice(0, 2).join('/')})`,
          independencia: pct,
          tentativas: s.trialsTotal,
          frequencia: s.frequencyCount,
          duracaoMin: Number((s.durationSec / 60).toFixed(1)),
          programa: s.programName,
        };
      }),
    [visibleSessions]
  );

  const openNewProgram = () => {
    setEditingProgram(null);
    setProgForm({
      patientId: selectedPatientId || patients[0]?.id || '',
      programName: '',
      domain: ABA_DOMAINS[0],
      targetBehavior: '',
      promptLevel: 'Dica visual',
      criterionPercent: 80,
      trialsCount: 0,
      independentCount: 0,
      status: 'active',
      notes: '',
    });
    setShowProgramForm(true);
    setTab('programs');
  };

  const openEditProgram = (prog: AbaProgram) => {
    setEditingProgram(prog);
    setProgForm({
      patientId: prog.patientId,
      programName: prog.programName,
      domain: prog.domain,
      targetBehavior: prog.targetBehavior || '',
      promptLevel: prog.promptLevel,
      criterionPercent: prog.criterionPercent,
      trialsCount: prog.trialsCount,
      independentCount: prog.independentCount,
      status: prog.status,
      notes: prog.notes || '',
    });
    setShowProgramForm(true);
    setTab('programs');
  };

  const handleSaveProgram = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!progForm.patientId || !progForm.programName.trim()) return;
    setSavingProgram(true);
    try {
      await saveAbaProgram(ownerUid, progForm, editingProgram?.id);
      await onRefresh();
      setShowProgramForm(false);
      setEditingProgram(null);
    } finally {
      setSavingProgram(false);
    }
  };

  const startSessionFor = (prog: AbaProgram) => {
    setSessionForm((f) => ({
      ...f,
      programId: prog.id,
      dominantPromptLevel: prog.promptLevel,
      frequencyCount: 0,
      independentCount: 0,
      promptedCount: 0,
      errorCount: 0,
      noResponseCount: 0,
      abcAntecedent: '',
      abcBehavior: '',
      abcConsequence: '',
      notes: '',
    }));
    setTimerRunning(false);
    setTimerSec(0);
    setSessionMsg(null);
    setTab('session');
  };

  const handleSaveSession = async (e: React.FormEvent) => {
    e.preventDefault();
    const prog = programs.find((p) => p.id === (sessionForm.programId || activeProgram?.id));
    if (!prog) return;
    const totalTrials =
      sessionForm.independentCount +
      sessionForm.promptedCount +
      sessionForm.errorCount +
      sessionForm.noResponseCount;
    if (totalTrials === 0 && sessionForm.frequencyCount === 0 && timerSec === 0) {
      setSessionMsg(
        'Registre ao menos uma tentativa, contagem de frequência ou duração antes de salvar.'
      );
      return;
    }
    setSavingSession(true);
    setSessionMsg(null);
    setTimerRunning(false);
    try {
      await saveAbaSession(ownerUid, prog, {
        date: sessionForm.date,
        durationSec: timerSec,
        frequencyCount: sessionForm.frequencyCount,
        trialsTotal: totalTrials,
        independentCount: sessionForm.independentCount,
        promptedCount: sessionForm.promptedCount,
        errorCount: sessionForm.errorCount,
        noResponseCount: sessionForm.noResponseCount,
        dominantPromptLevel: sessionForm.dominantPromptLevel,
        abcAntecedent: sessionForm.abcAntecedent,
        abcBehavior: sessionForm.abcBehavior,
        abcConsequence: sessionForm.abcConsequence,
        notes: sessionForm.notes,
      });
      await onRefresh();
      setSessionMsg(
        `Sessão registrada em "${prog.programName}" com atualização automática do critério.`
      );
      setTimerSec(0);
      setSessionForm((f) => ({
        ...f,
        frequencyCount: 0,
        independentCount: 0,
        promptedCount: 0,
        errorCount: 0,
        noResponseCount: 0,
        abcAntecedent: '',
        abcBehavior: '',
        abcConsequence: '',
        notes: '',
      }));
      setSelectedProgramId(prog.id);
    } finally {
      setSavingSession(false);
    }
  };

  const totalTrialsAll =
    sessionForm.independentCount +
    sessionForm.promptedCount +
    sessionForm.errorCount +
    sessionForm.noResponseCount;
  const sessionIndepPct =
    totalTrialsAll > 0 ? Math.round((sessionForm.independentCount / totalTrialsAll) * 100) : 0;

  return (
    <div className="module-workspace module-workspace--aba space-y-6 animate-soft-pop">
      <ModuleHeader
        theme="blue"
        icon={Activity}
        eyebrow="Análise comportamental"
        title="Módulo ABA"
        description="Programas de ensino, registro interativo de tentativas discretas, ajudas, frequência, cronômetro, análise ABC e curva de aquisição."
        actions={
          <button
            onClick={openNewProgram}
            disabled={patients.length === 0}
            className="saluve-btn-tactile min-h-[44px] inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#0B74B8] hover:bg-[#09609A] text-white text-sm font-semibold disabled:opacity-50 whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            Novo programa
          </button>
        }
        meta={
          <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-[#475569] tabular-nums">
            <span>{visiblePrograms.length} programa(s)</span>
            <span aria-hidden="true">·</span>
            <span>{visibleSessions.length} sessão(ões) registrada(s)</span>
            <span aria-hidden="true">·</span>
            <span className="font-semibold text-[#158055]">
              {visiblePrograms.filter((p) => p.status === 'mastered').length} com critério atingido
            </span>
          </div>
        }
      />

      {/* Filters & Tabs */}
      <div className="bg-white border border-[#E2E8F0] rounded-2xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3 shadow-xs">
        <div className="flex flex-wrap gap-2 flex-1">
          <select
            value={selectedPatientId}
            onChange={(e) => {
              setSelectedPatientId(e.target.value);
              setSelectedProgramId('');
            }}
            className="saluve-input w-full sm:w-56 px-3.5 py-2 text-sm"
          >
            <option value="">Todos os pacientes</option>
            {patients.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
          <select
            value={selectedProgramId}
            onChange={(e) => setSelectedProgramId(e.target.value)}
            className="saluve-input w-full sm:w-64 px-3.5 py-2 text-sm"
          >
            <option value="">Todos os programas</option>
            {visiblePrograms.map((p) => (
              <option key={p.id} value={p.id}>
                {p.programName}
              </option>
            ))}
          </select>
        </div>

        <div className="inline-flex items-center gap-1 p-1 bg-[#F1F5F9] border border-[#E2E8F0] rounded-2xl self-start lg:self-auto">
          {[
            { id: 'programs' as const, label: `Programas (${visiblePrograms.length})` },
            { id: 'session' as const, label: 'Registrar sessão' },
            { id: 'evolution' as const, label: `Evolução (${visibleSessions.length})` },
          ].map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`min-h-[40px] px-3.5 py-2 text-xs font-semibold rounded-xl whitespace-nowrap transition-all ${
                tab === t.id
                  ? 'bg-white text-[#0B74B8] shadow-xs'
                  : 'text-[#475569] hover:text-[#0F172A]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* Program Form */}
      {showProgramForm && tab === 'programs' && (
        <form
          onSubmit={handleSaveProgram}
          className="bg-white border border-[#E2E8F0] rounded-2xl p-6 sm:p-8 space-y-5 shadow-xs"
        >
          <div className="flex items-center justify-between border-b border-[#F1F5F9] pb-3.5">
            <h2 className="font-display text-xl font-bold text-[#0F172A]">
              {editingProgram ? 'Editar programa ABA' : 'Cadastrar programa ABA'}
            </h2>
            <button
              type="button"
              onClick={() => {
                setShowProgramForm(false);
                setEditingProgram(null);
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
                value={progForm.patientId}
                onChange={(e) => setProgForm({ ...progForm, patientId: e.target.value })}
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
              <span className="text-xs font-semibold text-[#475569]">Nome do programa *</span>
              <input
                required
                value={progForm.programName}
                onChange={(e) => setProgForm({ ...progForm, programName: e.target.value })}
                placeholder="Ex.: Mando vocal / pedido funcional"
                className="saluve-input w-full px-3.5 py-2.5 text-sm"
              />
            </label>
            <label className="space-y-1.5 block">
              <span className="text-xs font-semibold text-[#475569]">Domínio</span>
              <select
                value={progForm.domain}
                onChange={(e) => setProgForm({ ...progForm, domain: e.target.value })}
                className="saluve-input w-full px-3.5 py-2.5 text-sm"
              >
                {ABA_DOMAINS.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </label>
            <label className="space-y-1.5 block">
              <span className="text-xs font-semibold text-[#475569]">Nível de ajuda inicial</span>
              <select
                value={progForm.promptLevel}
                onChange={(e) => setProgForm({ ...progForm, promptLevel: e.target.value })}
                className="saluve-input w-full px-3.5 py-2.5 text-sm"
              >
                {PROMPT_LEVELS.map((l) => (
                  <option key={l} value={l}>
                    {l}
                  </option>
                ))}
              </select>
            </label>
            <label className="space-y-1.5 block">
              <span className="text-xs font-semibold text-[#475569]">
                Critério de aquisição (%)
              </span>
              <input
                type="number"
                min={10}
                max={100}
                value={progForm.criterionPercent}
                onChange={(e) =>
                  setProgForm({ ...progForm, criterionPercent: Number(e.target.value) })
                }
                className="saluve-input w-full px-3.5 py-2.5 text-sm font-mono tabular-nums"
              />
            </label>
            <label className="space-y-1.5 block">
              <span className="text-xs font-semibold text-[#475569]">Status</span>
              <select
                value={progForm.status}
                onChange={(e) =>
                  setProgForm({ ...progForm, status: e.target.value as AbaProgram['status'] })
                }
                className="saluve-input w-full px-3.5 py-2.5 text-sm"
              >
                <option value="active">Ativo</option>
                <option value="mastered">Critério atingido</option>
                <option value="maintenance">Em manutenção</option>
              </select>
            </label>
          </div>
          <label className="space-y-1.5 block">
            <span className="text-xs font-semibold text-[#475569]">
              Comportamento-alvo / descrição operacional
            </span>
            <textarea
              rows={2}
              value={progForm.targetBehavior}
              onChange={(e) => setProgForm({ ...progForm, targetBehavior: e.target.value })}
              className="saluve-input w-full px-3.5 py-2.5 text-sm"
            />
          </label>
          <label className="space-y-1.5 block">
            <span className="text-xs font-semibold text-[#475569]">
              Observações e critérios de reforçamento
            </span>
            <textarea
              rows={2}
              value={progForm.notes}
              onChange={(e) => setProgForm({ ...progForm, notes: e.target.value })}
              className="saluve-input w-full px-3.5 py-2.5 text-sm"
            />
          </label>
          <div className="flex gap-3 pt-1">
            <button
              type="submit"
              disabled={savingProgram}
              className="saluve-btn-tactile min-h-[44px] px-6 py-2.5 rounded-xl bg-[#0B74B8] hover:bg-[#09609A] text-white text-sm font-semibold disabled:opacity-50"
            >
              {savingProgram
                ? 'Salvando…'
                : editingProgram
                  ? 'Salvar alterações'
                  : 'Criar programa'}
            </button>
            <button
              type="button"
              onClick={() => {
                setShowProgramForm(false);
                setEditingProgram(null);
              }}
              className="min-h-[44px] px-4 py-2.5 rounded-xl border border-[#CBD5E1] bg-white text-sm font-medium text-[#334155] hover:bg-[#F8FAFC]"
            >
              Cancelar
            </button>
          </div>
        </form>
      )}

      {/* TAB 1: PROGRAMS */}
      {tab === 'programs' &&
        (visiblePrograms.length === 0 ? (
          <div className="bg-white border border-[#E2E8F0] rounded-2xl p-12 text-center shadow-xs">
            <div className="w-14 h-14 rounded-2xl bg-[#F0F7FD] border border-[#CBE4F6] text-[#0B74B8] flex items-center justify-center mx-auto mb-3">
              <Activity className="w-7 h-7" />
            </div>
            <p className="font-display font-bold text-lg text-[#0F172A] mb-1">
              Nenhum programa ABA cadastrado
            </p>
            <p className="text-sm text-[#475569]">
              Adicione programas de ensino para registrar tentativas discretas e acompanhar a curva
              de aquisição.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {visiblePrograms.map((prog) => {
              const pct =
                prog.trialsCount > 0
                  ? Math.round((prog.independentCount / prog.trialsCount) * 100)
                  : 0;
              const progSessionsCount = sessions.filter((s) => s.programId === prog.id).length;
              const isMastered = prog.status === 'mastered';
              return (
                <div
                  key={prog.id}
                  className="bg-white border border-[#E2E8F0] hover:border-[#CBD5E1] rounded-2xl overflow-hidden flex flex-col justify-between shadow-xs transition-colors"
                >
                  <div className="px-5 py-3.5 bg-[#F8FAFC] border-b border-[#F1F5F9] flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className={`w-2 h-2 rounded-full shrink-0 ${
                          isMastered ? 'bg-[#158055]' : 'bg-[#0B74B8]'
                        }`}
                      />
                      <p className="text-xs font-semibold text-[#334155] truncate">
                        {prog.domain} ·{' '}
                        {isMastered
                          ? 'Critério atingido'
                          : prog.status === 'maintenance'
                            ? 'Manutenção'
                            : 'Ativo'}
                      </p>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        onClick={() => openEditProgram(prog)}
                        className="p-1.5 rounded-lg text-[#64748B] hover:text-[#0B74B8] hover:bg-white transition-colors"
                        title="Editar programa"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                      <button
                        onClick={async () => {
                          await deleteRecord('aba_programs', prog.id);
                          await onRefresh();
                        }}
                        className="p-1.5 rounded-lg text-[#64748B] hover:text-red-700 hover:bg-red-50 transition-colors"
                        title="Excluir programa"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  <div className="p-5 space-y-4 flex-1 flex flex-col justify-between">
                    <div className="space-y-1.5">
                      <h3 className="font-display font-bold text-lg text-[#0F172A] leading-snug">
                        {prog.programName}
                      </h3>
                      <p className="text-xs text-[#64748B]">
                        <span className="font-medium text-[#334155]">
                          {patients.find((p) => p.id === prog.patientId)?.name || 'Paciente'}
                        </span>
                        {' · Ajuda: '}
                        {prog.promptLevel} · <span className="font-mono tabular-nums">{progSessionsCount}</span>{' '}
                        sessão(ões)
                      </p>
                      {prog.targetBehavior && (
                        <p className="text-xs text-[#475569] leading-relaxed pt-1">
                          {prog.targetBehavior}
                        </p>
                      )}
                    </div>

                    <div className="space-y-3">
                      <div className="space-y-1.5">
                        <div className="flex justify-between text-xs tabular-nums">
                          <span className="text-[#475569] font-mono">
                            {prog.independentCount} independentes / {prog.trialsCount} tentativas
                          </span>
                          <span className="font-bold text-[#158055] font-mono">
                            {pct}% (meta {prog.criterionPercent}%)
                          </span>
                        </div>
                        <div className="w-full h-2 rounded-full bg-[#E2E8F0] overflow-hidden">
                          <div
                            className="h-full rounded-full bg-[#158055] transition-all"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>

                      <div className="flex gap-2">
                        <button
                          onClick={() => startSessionFor(prog)}
                          className="saluve-btn-tactile min-h-[44px] flex-1 py-2.5 rounded-xl bg-[#0B74B8] hover:bg-[#09609A] text-white text-xs font-semibold"
                        >
                          Iniciar sessão
                        </button>
                        <button
                          onClick={() => {
                            setSelectedProgramId(prog.id);
                            setTab('evolution');
                          }}
                          className="min-h-[44px] py-2.5 px-4 rounded-xl border border-[#CBD5E1] bg-white text-[#0F172A] text-xs font-semibold hover:bg-[#F8FAFC]"
                        >
                          Ver curva
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        ))}

      {/* TAB 2: DETAILED SESSION LOGGER — Tactile Behavior Data Studio */}
      {tab === 'session' &&
        (visiblePrograms.length === 0 ? (
          <div className="bg-white border border-[#E2E8F0] rounded-2xl p-10 text-center text-sm text-[#475569] shadow-xs">
            Crie um programa ABA antes de registrar sessões detalhadas.
          </div>
        ) : (
          <form
            onSubmit={handleSaveSession}
            className="bg-white border border-[#E2E8F0] rounded-2xl p-6 sm:p-8 space-y-6 shadow-xs"
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#F1F5F9] pb-5">
              <div>
                <h2 className="font-display text-xl sm:text-2xl font-bold text-[#0F172A]">
                  Registro estruturado de sessão ABA
                </h2>
                <p className="text-xs text-[#475569] mt-0.5">
                  Toque nos painéis de resposta para registrar tentativas, cronometrar e documentar
                  ABC.
                </p>
              </div>
              <div className="rounded-2xl bg-[#ECFDF5] border border-[#BBF7D0] px-5 py-3 text-right shrink-0">
                <p className="text-[11px] font-semibold text-[#158055]">
                  Independência nesta sessão
                </p>
                <p className="font-editorial text-3xl font-bold text-[#158055] tabular-nums leading-tight mt-0.5">
                  {sessionIndepPct}%
                  <span className="text-sm font-mono font-medium text-[#475569] ml-1.5">
                    ({sessionForm.independentCount}/{totalTrialsAll})
                  </span>
                </p>
              </div>
            </div>

            {sessionMsg && (
              <div className="px-4 py-3 rounded-xl bg-[#ECFDF5] border border-[#BBF7D0] text-sm font-medium text-[#158055]">
                {sessionMsg}
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <label className="space-y-1.5 block md:col-span-2">
                <span className="text-xs font-semibold text-[#475569]">Programa ABA *</span>
                <select
                  required
                  value={sessionForm.programId || activeProgram?.id || ''}
                  onChange={(e) => setSessionForm({ ...sessionForm, programId: e.target.value })}
                  className="saluve-input w-full px-3.5 py-2.5 text-sm"
                >
                  {visiblePrograms.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.programName} (
                      {patients.find((pt) => pt.id === p.patientId)?.name || 'Paciente'})
                    </option>
                  ))}
                </select>
              </label>
              <label className="space-y-1.5 block">
                <span className="text-xs font-semibold text-[#475569]">Data da sessão *</span>
                <input
                  required
                  type="date"
                  value={sessionForm.date}
                  onChange={(e) => setSessionForm({ ...sessionForm, date: e.target.value })}
                  className="saluve-input w-full px-3.5 py-2.5 text-sm font-mono tabular-nums"
                />
              </label>
            </div>

            {/* Crisp High-Contrast Tactile Trial Tally Pads */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
              {[
                {
                  key: 'independentCount' as const,
                  label: 'Independente',
                  surface: 'bg-[#158055] border-[#116845] text-white',
                  btnText: 'text-[#158055]',
                },
                {
                  key: 'promptedCount' as const,
                  label: 'Com ajuda',
                  surface: 'bg-[#0B74B8] border-[#095E96] text-white',
                  btnText: 'text-[#0B74B8]',
                },
                {
                  key: 'errorCount' as const,
                  label: 'Erro',
                  surface: 'bg-[#C95B12] border-[#A74A0D] text-white',
                  btnText: 'text-[#C95B12]',
                },
                {
                  key: 'noResponseCount' as const,
                  label: 'Sem resposta',
                  surface: 'bg-[#475569] border-[#334155] text-white',
                  btnText: 'text-[#334155]',
                },
              ].map((t) => (
                <div
                  key={t.key}
                  className={`rounded-2xl border p-4 sm:p-5 space-y-4 shadow-xs ${t.surface}`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-xs font-semibold leading-snug">{t.label}</span>
                    <span className="font-editorial text-4xl font-bold tabular-nums leading-none">
                      {sessionForm[t.key]}
                    </span>
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        setSessionForm((f) => ({ ...f, [t.key]: Math.max(0, f[t.key] - 1) }))
                      }
                      className="min-h-[40px] px-3 py-2 rounded-xl bg-white/20 hover:bg-white/30 text-xs font-bold text-white transition-colors"
                    >
                      −1
                    </button>
                    <button
                      type="button"
                      onClick={() => setSessionForm((f) => ({ ...f, [t.key]: f[t.key] + 1 }))}
                      className={`saluve-btn-tactile min-h-[40px] flex-1 py-2 rounded-xl bg-white text-xs font-bold ${t.btnText}`}
                    >
                      +1
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {/* Duration, Frequency & Prompt Level */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2 border-t border-[#F1F5F9]">
              <div className="rounded-2xl bg-[#F8FAFC] border border-[#E2E8F0] p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-[#0B74B8]">
                    Duração (cronômetro)
                  </span>
                  <span className="font-mono text-2xl font-bold text-[#0F172A] tabular-nums">
                    {formatSeconds(timerSec)}
                  </span>
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setTimerRunning((r) => !r)}
                    className="saluve-btn-tactile min-h-[40px] flex-1 inline-flex items-center justify-center gap-1.5 py-2 rounded-xl bg-[#0B74B8] text-white text-xs font-semibold"
                  >
                    {timerRunning ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                    {timerRunning ? 'Pausar' : 'Iniciar'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setTimerRunning(false);
                      setTimerSec(0);
                    }}
                    className="min-h-[40px] px-3 py-2 rounded-xl border border-[#CBD5E1] bg-white text-[#475569] hover:text-[#0F172A]"
                    title="Zerar cronômetro"
                  >
                    <RotateCcw className="w-4 h-4" />
                  </button>
                </div>
                <input
                  type="number"
                  min={0}
                  max={28800}
                  value={timerSec}
                  onChange={(e) => setTimerSec(Math.max(0, Number(e.target.value)))}
                  placeholder="Segundos manuais"
                  className="saluve-input w-full px-3 py-1.5 text-xs font-mono tabular-nums"
                />
              </div>

              <div className="rounded-2xl bg-[#FFFBEB] border border-[#FDE68A] p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-[#B45309]">
                    Frequência observada
                  </span>
                  <span className="font-editorial text-2xl font-bold text-[#0F172A] tabular-nums">
                    {sessionForm.frequencyCount}x
                  </span>
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      setSessionForm((f) => ({
                        ...f,
                        frequencyCount: Math.max(0, f.frequencyCount - 1),
                      }))
                    }
                    className="min-h-[40px] px-3 py-2 rounded-xl border border-[#FCD34D] bg-white text-xs font-bold text-[#0F172A]"
                  >
                    −1
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setSessionForm((f) => ({ ...f, frequencyCount: f.frequencyCount + 1 }))
                    }
                    className="saluve-btn-tactile min-h-[40px] flex-1 py-2 rounded-xl bg-[#D97706] hover:bg-[#B45309] text-white text-xs font-semibold"
                  >
                    +1 Ocorrência
                  </button>
                </div>
                <p className="text-[11px] text-[#78350F]">
                  Para comportamentos contínuos ou emissões espontâneas.
                </p>
              </div>

              <label className="rounded-2xl bg-[#ECFDF5] border border-[#BBF7D0] p-4 space-y-2.5 block">
                <span className="text-xs font-semibold text-[#158055]">
                  Nível de ajuda predominante
                </span>
                <select
                  value={sessionForm.dominantPromptLevel}
                  onChange={(e) =>
                    setSessionForm({ ...sessionForm, dominantPromptLevel: e.target.value })
                  }
                  className="saluve-input w-full px-3 py-2.5 text-sm"
                >
                  {PROMPT_LEVELS.map((l) => (
                    <option key={l} value={l}>
                      {l}
                    </option>
                  ))}
                </select>
                <p className="text-[11px] text-[#14532D]">
                  Atualiza automaticamente o programa ao salvar a sessão.
                </p>
              </label>
            </div>

            {/* ABC Record */}
            <div className="rounded-2xl bg-[#F8FAFC] border border-[#E2E8F0] p-4 sm:p-5 space-y-3">
              <p className="text-xs font-semibold text-[#0F172A]">
                Registro funcional ABC (opcional)
              </p>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <input
                  value={sessionForm.abcAntecedent}
                  onChange={(e) =>
                    setSessionForm({ ...sessionForm, abcAntecedent: e.target.value })
                  }
                  placeholder="A — Antecedente (antes)"
                  className="saluve-input w-full px-3.5 py-2.5 text-sm"
                />
                <input
                  value={sessionForm.abcBehavior}
                  onChange={(e) => setSessionForm({ ...sessionForm, abcBehavior: e.target.value })}
                  placeholder="B — Comportamento observado"
                  className="saluve-input w-full px-3.5 py-2.5 text-sm"
                />
                <input
                  value={sessionForm.abcConsequence}
                  onChange={(e) =>
                    setSessionForm({ ...sessionForm, abcConsequence: e.target.value })
                  }
                  placeholder="C — Consequência / manejo"
                  className="saluve-input w-full px-3.5 py-2.5 text-sm"
                />
              </div>
              <textarea
                rows={2}
                value={sessionForm.notes}
                onChange={(e) => setSessionForm({ ...sessionForm, notes: e.target.value })}
                placeholder="Observações da sessão, reforçadores utilizados e recomendações…"
                className="saluve-input w-full px-3.5 py-2.5 text-sm"
              />
            </div>

            <div className="flex flex-wrap gap-3">
              <button
                type="submit"
                disabled={savingSession}
                className="saluve-btn-tactile min-h-[44px] px-6 py-3 rounded-xl bg-[#158055] hover:bg-[#116845] text-white text-sm font-semibold disabled:opacity-50"
              >
                {savingSession ? 'Salvando sessão…' : 'Salvar sessão e atualizar programa'}
              </button>
              <button
                type="button"
                onClick={() => setTab('programs')}
                className="min-h-[44px] px-4 py-3 rounded-xl border border-[#CBD5E1] bg-white text-sm font-medium text-[#334155] hover:bg-[#F8FAFC]"
              >
                Voltar aos programas
              </button>
            </div>
          </form>
        ))}

      {/* TAB 3: EVOLUTION CHART & HISTORY */}
      {tab === 'evolution' && (
        <div className="space-y-6">
          <div className="bg-white border border-[#E2E8F0] rounded-2xl p-6 sm:p-8 space-y-4 shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-display text-xl font-bold text-[#0F172A] flex items-center gap-2">
                  <TrendingUp className="w-5 h-5 text-[#158055]" />
                  Curva de aquisição (% de independência)
                </h2>
                <p className="text-xs text-[#64748B] mt-0.5">
                  A linha tracejada laranja indica o critério de aquisição do programa filtrado.
                </p>
              </div>
              <span className="text-xs font-semibold text-[#0B74B8] font-mono tabular-nums">
                {visibleSessions.length} sessão(ões) registrada(s)
              </span>
            </div>

            {chartData.length === 0 ? (
              <p className="text-sm text-[#475569] py-10 text-center">
                Registre sessões na aba “Registrar sessão” para visualizar a evolução gráfica real.
              </p>
            ) : (
              <div className="h-[270px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={chartData} margin={{ top: 10, right: 16, left: -16, bottom: 0 }}>
                    <defs>
                      <linearGradient id="abaGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#158055" stopOpacity={0.28} />
                        <stop offset="100%" stopColor="#0B74B8" stopOpacity={0.02} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                    <XAxis dataKey="sessao" tick={{ fill: '#64748B', fontSize: 12 }} />
                    <YAxis domain={[0, 100]} tick={{ fill: '#64748B', fontSize: 12 }} unit="%" />
                    <Tooltip
                      contentStyle={{
                        borderRadius: 12,
                        border: '1px solid #E2E8F0',
                        fontSize: 12,
                      }}
                    />
                    {selectedProgramId && (
                      <ReferenceLine
                        y={programs.find((p) => p.id === selectedProgramId)?.criterionPercent || 80}
                        stroke="#C95B12"
                        strokeDasharray="5 4"
                        strokeWidth={2}
                      />
                    )}
                    <Area
                      type="monotone"
                      dataKey="independencia"
                      name="Independência (%)"
                      stroke="#158055"
                      strokeWidth={2.5}
                      fill="url(#abaGrad)"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>

          <div className="bg-white border border-[#E2E8F0] rounded-2xl p-6 overflow-x-auto shadow-xs">
            <h3 className="font-display text-lg font-bold text-[#0F172A] mb-4">
              Histórico de sessões ABA
            </h3>
            {visibleSessions.length === 0 ? (
              <p className="text-sm text-[#475569] py-6 text-center">
                Nenhuma sessão encontrada para este filtro.
              </p>
            ) : (
              <table className="w-full text-left border-collapse min-w-[780px]">
                <thead>
                  <tr className="border-b border-[#E2E8F0] text-xs font-semibold text-[#475569]">
                    <th className="py-2.5 pr-3">Data</th>
                    <th className="py-2.5 px-3">Programa</th>
                    <th className="py-2.5 px-3">Ajuda</th>
                    <th className="py-2.5 px-3 text-right">Indep.</th>
                    <th className="py-2.5 px-3 text-right">Ajuda / Erro / SR</th>
                    <th className="py-2.5 px-3 text-right">Freq.</th>
                    <th className="py-2.5 px-3 text-right">Duração</th>
                    <th className="py-2.5 pl-3 text-right">Ações</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F1F5F9] text-sm tabular-nums">
                  {[...visibleSessions].reverse().map((s) => {
                    const pct =
                      s.trialsTotal > 0 ? Math.round((s.independentCount / s.trialsTotal) * 100) : 0;
                    return (
                      <tr key={s.id} className="align-top hover:bg-[#F8FAFC]">
                        <td className="py-3 pr-3 whitespace-nowrap text-xs text-[#64748B] font-mono">
                          {s.date.split('-').reverse().join('/')}
                        </td>
                        <td className="py-3 px-3">
                          <p className="font-semibold text-[#0F172A]">{s.programName}</p>
                          {(s.abcAntecedent || s.abcBehavior || s.abcConsequence) && (
                            <p className="text-xs text-[#64748B] mt-0.5">
                              ABC: {s.abcAntecedent || '—'} → {s.abcBehavior || '—'} →{' '}
                              {s.abcConsequence || '—'}
                            </p>
                          )}
                          {s.notes && <p className="text-xs text-[#475569] mt-0.5">{s.notes}</p>}
                        </td>
                        <td className="py-3 px-3 text-xs text-[#475569]">{s.dominantPromptLevel}</td>
                        <td className="py-3 px-3 text-right font-bold text-[#158055] font-mono">
                          {s.independentCount}/{s.trialsTotal} ({pct}%)
                        </td>
                        <td className="py-3 px-3 text-right text-xs text-[#64748B] font-mono">
                          {s.promptedCount} / {s.errorCount} / {s.noResponseCount}
                        </td>
                        <td className="py-3 px-3 text-right text-xs font-medium font-mono">
                          {s.frequencyCount}x
                        </td>
                        <td className="py-3 px-3 text-right text-xs text-[#64748B] font-mono">
                          {formatSeconds(s.durationSec)}
                        </td>
                        <td className="py-3 pl-3 text-right">
                          <button
                            onClick={async () => {
                              await deleteRecord('aba_sessions', s.id);
                              await onRefresh();
                            }}
                            className="p-1.5 rounded-lg text-[#64748B] hover:text-red-700 hover:bg-red-50"
                            title="Excluir sessão"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
