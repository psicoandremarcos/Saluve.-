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
            className="saluve-btn-tactile inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-white text-[#0B74B8] text-sm font-bold disabled:opacity-50 whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            Novo programa
          </button>
        }
        meta={
          <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-white/90 tabular-nums">
            <span>{visiblePrograms.length} programa(s)</span>
            <span aria-hidden="true">·</span>
            <span>{visibleSessions.length} sessão(ões) registrada(s)</span>
            <span aria-hidden="true">·</span>
            <span>
              {visiblePrograms.filter((p) => p.status === 'mastered').length} com critério atingido
            </span>
          </div>
        }
      />

      {/* Filters & Tabs */}
      <div className="saluve-card rounded-2xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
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

        <div className="inline-flex items-center gap-1 p-1 bg-[#E3EDF5] rounded-2xl self-start lg:self-auto">
          {[
            { id: 'programs' as const, label: `Programas (${visiblePrograms.length})` },
            { id: 'session' as const, label: 'Registrar sessão' },
            { id: 'evolution' as const, label: `Evolução (${visibleSessions.length})` },
          ].map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`px-3.5 py-2 text-xs font-semibold rounded-xl whitespace-nowrap transition-all ${
                tab === t.id
                  ? 'bg-white text-[#0B74B8] shadow-sm'
                  : 'text-[#506575] hover:text-[#152836]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* Program Form */}
      {showProgramForm && tab === 'programs' && (
        <form onSubmit={handleSaveProgram} className="saluve-card rounded-3xl p-6 sm:p-8 space-y-4">
          <div className="flex items-center justify-between border-b border-[#DCE8F2] pb-3">
            <h2 className="font-display text-xl font-bold text-[#152836]">
              {editingProgram ? 'Editar programa ABA' : 'Cadastrar programa ABA'}
            </h2>
            <button
              type="button"
              onClick={() => {
                setShowProgramForm(false);
                setEditingProgram(null);
              }}
              className="text-xs font-semibold text-[#506575]"
            >
              Fechar
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <label className="space-y-1.5 block">
              <span className="text-xs font-semibold text-[#506575]">Paciente *</span>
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
              <span className="text-xs font-semibold text-[#506575]">Nome do programa *</span>
              <input
                required
                value={progForm.programName}
                onChange={(e) => setProgForm({ ...progForm, programName: e.target.value })}
                placeholder="Ex.: Mando vocal / pedido funcional"
                className="saluve-input w-full px-3.5 py-2.5 text-sm"
              />
            </label>
            <label className="space-y-1.5 block">
              <span className="text-xs font-semibold text-[#506575]">Domínio</span>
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
              <span className="text-xs font-semibold text-[#506575]">Nível de ajuda inicial</span>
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
              <span className="text-xs font-semibold text-[#506575]">Critério de aquisição (%)</span>
              <input
                type="number"
                min={10}
                max={100}
                value={progForm.criterionPercent}
                onChange={(e) =>
                  setProgForm({ ...progForm, criterionPercent: Number(e.target.value) })
                }
                className="saluve-input w-full px-3.5 py-2.5 text-sm tabular-nums"
              />
            </label>
            <label className="space-y-1.5 block">
              <span className="text-xs font-semibold text-[#506575]">Status</span>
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
            <span className="text-xs font-semibold text-[#506575]">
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
            <span className="text-xs font-semibold text-[#506575]">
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
              className="saluve-btn-tactile px-6 py-2.5 rounded-xl bg-gradient-to-r from-[#0B74B8] to-[#259BE0] text-white text-sm font-bold disabled:opacity-50"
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
              className="px-4 py-2.5 rounded-xl border border-[#DCE8F2] bg-white text-sm font-medium text-[#506575]"
            >
              Cancelar
            </button>
          </div>
        </form>
      )}

      {/* TAB 1: PROGRAMS */}
      {tab === 'programs' &&
        (visiblePrograms.length === 0 ? (
          <div className="saluve-card rounded-3xl p-12 text-center">
            <div className="w-14 h-14 rounded-2xl bg-[#E8F4FC] text-[#0B74B8] flex items-center justify-center mx-auto mb-3">
              <Activity className="w-7 h-7" />
            </div>
            <p className="text-sm text-[#506575]">Nenhum programa ABA cadastrado.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {visiblePrograms.map((prog) => {
              const pct =
                prog.trialsCount > 0
                  ? Math.round((prog.independentCount / prog.trialsCount) * 100)
                  : 0;
              const progSessionsCount = sessions.filter((s) => s.programId === prog.id).length;
              return (
                <div
                  key={prog.id}
                  className="saluve-card saluve-card-interactive rounded-3xl overflow-hidden flex flex-col justify-between"
                >
                  <div className="px-5 py-3.5 bg-[#EFF7FD] border-b border-[#CFE3F4] flex items-center justify-between gap-2">
                    <p className="text-xs font-bold text-[#0B74B8] truncate">
                      {prog.domain} ·{' '}
                      {prog.status === 'mastered'
                        ? 'Critério atingido'
                        : prog.status === 'maintenance'
                          ? 'Manutenção'
                          : 'Ativo'}
                    </p>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        onClick={() => openEditProgram(prog)}
                        className="p-1.5 rounded-lg text-[#506575] hover:text-[#0B74B8] hover:bg-white/80"
                        title="Editar programa"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                      <button
                        onClick={async () => {
                          await deleteRecord('aba_programs', prog.id);
                          await onRefresh();
                        }}
                        className="p-1.5 rounded-lg text-[#506575] hover:text-red-700 hover:bg-red-50"
                        title="Excluir programa"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  <div className="p-5 space-y-4 flex-1 flex flex-col justify-between">
                    <div className="space-y-1.5">
                      <h3 className="font-display font-bold text-lg text-[#152836]">
                        {prog.programName}
                      </h3>
                      <p className="text-xs text-[#506575]">
                        {patients.find((p) => p.id === prog.patientId)?.name || 'Paciente'} · Ajuda:{' '}
                        {prog.promptLevel} · {progSessionsCount} sessão(ões)
                      </p>
                      {prog.targetBehavior && (
                        <p className="text-xs text-[#506575] leading-relaxed pt-1">
                          {prog.targetBehavior}
                        </p>
                      )}
                    </div>

                    <div className="space-y-3">
                      <div className="space-y-1.5">
                        <div className="flex justify-between text-xs tabular-nums">
                          <span className="text-[#506575]">
                            {prog.independentCount} independentes / {prog.trialsCount} tentativas
                          </span>
                          <span className="font-bold text-[#1F8A5B]">
                            {pct}% (meta {prog.criterionPercent}%)
                          </span>
                        </div>
                        <div className="w-full h-2.5 rounded-full bg-[#DCE8F2] overflow-hidden">
                          <div
                            className="h-full rounded-full bg-gradient-to-r from-[#0B74B8] to-[#36AF73] transition-all"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>

                      <div className="flex gap-2">
                        <button
                          onClick={() => startSessionFor(prog)}
                          className="saluve-btn-tactile flex-1 py-2.5 rounded-xl bg-gradient-to-r from-[#0B74B8] to-[#259BE0] text-white text-xs font-bold"
                        >
                          Iniciar sessão
                        </button>
                        <button
                          onClick={() => {
                            setSelectedProgramId(prog.id);
                            setTab('evolution');
                          }}
                          className="py-2.5 px-4 rounded-xl border border-[#DCE8F2] bg-white text-[#152836] text-xs font-semibold hover:bg-[#F3F8FC]"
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

      {/* TAB 2: DETAILED SESSION LOGGER */}
      {tab === 'session' &&
        (visiblePrograms.length === 0 ? (
          <div className="saluve-card rounded-3xl p-10 text-center text-sm text-[#506575]">
            Crie um programa ABA antes de registrar sessões detalhadas.
          </div>
        ) : (
          <form onSubmit={handleSaveSession} className="saluve-card rounded-3xl p-6 sm:p-8 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#DCE8F2] pb-5">
              <div>
                <h2 className="font-display text-xl sm:text-2xl font-bold text-[#152836]">
                  Registro estruturado de sessão ABA
                </h2>
                <p className="text-xs text-[#506575] mt-0.5">
                  Toque nos painéis coloridos para registrar tentativas, cronometrar e documentar ABC.
                </p>
              </div>
              <div className="rounded-2xl bg-[#EFFAF4] px-5 py-3 text-right shrink-0">
                <p className="text-[11px] font-semibold text-[#16794E]">
                  Independência nesta sessão
                </p>
                <p className="font-display text-3xl font-bold text-[#1F8A5B] tabular-nums leading-tight">
                  {sessionIndepPct}%
                  <span className="text-sm font-medium text-[#506575] ml-1.5">
                    ({sessionForm.independentCount}/{totalTrialsAll})
                  </span>
                </p>
              </div>
            </div>

            {sessionMsg && (
              <div className="px-4 py-3 rounded-2xl bg-[#EFFAF4] border border-[#CBEAD9] text-sm font-medium text-[#16794E]">
                {sessionMsg}
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <label className="space-y-1.5 block md:col-span-2">
                <span className="text-xs font-semibold text-[#506575]">Programa ABA *</span>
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
                <span className="text-xs font-semibold text-[#506575]">Data da sessão *</span>
                <input
                  required
                  type="date"
                  value={sessionForm.date}
                  onChange={(e) => setSessionForm({ ...sessionForm, date: e.target.value })}
                  className="saluve-input w-full px-3.5 py-2.5 text-sm"
                />
              </label>
            </div>

            {/* Tactile Oversized Trial Tally Pads */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
              {[
                {
                  key: 'independentCount' as const,
                  label: 'Independente',
                  bg: 'bg-gradient-to-br from-[#16794E] to-[#34B171] text-white',
                  btnText: 'text-[#16794E]',
                },
                {
                  key: 'promptedCount' as const,
                  label: 'Com ajuda',
                  bg: 'bg-gradient-to-br from-[#0B74B8] to-[#34A8E8] text-white',
                  btnText: 'text-[#0B74B8]',
                },
                {
                  key: 'errorCount' as const,
                  label: 'Erro',
                  bg: 'bg-gradient-to-br from-[#C4550E] to-[#F48B3B] text-white',
                  btnText: 'text-[#C4550E]',
                },
                {
                  key: 'noResponseCount' as const,
                  label: 'Sem resposta',
                  bg: 'bg-gradient-to-br from-[#475E70] to-[#6B8294] text-white',
                  btnText: 'text-[#475E70]',
                },
              ].map((t) => (
                <div
                  key={t.key}
                  className={`rounded-3xl p-4 sm:p-5 space-y-4 shadow-[0_5px_0_rgba(21,40,54,0.1)] ${t.bg}`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-xs font-bold leading-snug">{t.label}</span>
                    <span className="font-display text-4xl font-bold tabular-nums leading-none">
                      {sessionForm[t.key]}
                    </span>
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        setSessionForm((f) => ({ ...f, [t.key]: Math.max(0, f[t.key] - 1) }))
                      }
                      className="px-3 py-2 rounded-xl bg-white/25 hover:bg-white/35 text-xs font-bold text-white transition-colors"
                    >
                      −1
                    </button>
                    <button
                      type="button"
                      onClick={() => setSessionForm((f) => ({ ...f, [t.key]: f[t.key] + 1 }))}
                      className={`saluve-btn-tactile flex-1 py-2 rounded-xl bg-white text-xs font-bold ${t.btnText}`}
                    >
                      +1
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {/* Duration, Frequency & Prompt Level */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2 border-t border-[#DCE8F2]">
              <div className="rounded-2xl bg-[#F2F8FD] border border-[#CFE3F4] p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-[#0B74B8]">Duração (cronômetro)</span>
                  <span className="font-mono text-2xl font-bold text-[#152836] tabular-nums">
                    {formatSeconds(timerSec)}
                  </span>
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setTimerRunning((r) => !r)}
                    className="saluve-btn-tactile flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-[#0B74B8] text-white text-xs font-bold"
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
                    className="px-3 py-2.5 rounded-xl border border-[#DCE8F2] bg-white text-[#506575]"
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
                  className="saluve-input w-full px-3 py-1.5 text-xs tabular-nums"
                />
              </div>

              <div className="rounded-2xl bg-[#FFF9E6] border border-[#F3E2A6] p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-[#B88200]">Frequência observada</span>
                  <span className="font-display text-2xl font-bold text-[#152836] tabular-nums">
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
                    className="px-3 py-2.5 rounded-xl border border-[#F3E2A6] bg-white text-xs font-bold text-[#152836]"
                  >
                    −1
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setSessionForm((f) => ({ ...f, frequencyCount: f.frequencyCount + 1 }))
                    }
                    className="saluve-btn-tactile flex-1 py-2.5 rounded-xl bg-[#E5A500] text-[#152836] text-xs font-bold"
                  >
                    +1 Ocorrência
                  </button>
                </div>
                <p className="text-[11px] text-[#506575]">
                  Para comportamentos contínuos ou emissões espontâneas.
                </p>
              </div>

              <label className="rounded-2xl bg-[#EFFAF4] border border-[#CBEAD9] p-4 space-y-2.5 block">
                <span className="text-xs font-bold text-[#16794E]">Nível de ajuda predominante</span>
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
                <p className="text-[11px] text-[#506575]">
                  Atualiza automaticamente o programa ao salvar a sessão.
                </p>
              </label>
            </div>

            {/* ABC Record */}
            <div className="rounded-2xl bg-[#F8FBFE] border border-[#DCE8F2] p-4 sm:p-5 space-y-3">
              <p className="text-xs font-bold text-[#152836]">Registro funcional ABC (opcional)</p>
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
                className="saluve-btn-tactile px-6 py-3 rounded-xl bg-gradient-to-r from-[#1F8A5B] to-[#36AF73] text-white text-sm font-bold disabled:opacity-50"
              >
                {savingSession ? 'Salvando sessão…' : 'Salvar sessão e atualizar programa'}
              </button>
              <button
                type="button"
                onClick={() => setTab('programs')}
                className="px-4 py-3 rounded-xl border border-[#DCE8F2] bg-white text-sm font-medium text-[#506575]"
              >
                Voltar aos programas
              </button>
            </div>
          </form>
        ))}

      {/* TAB 3: EVOLUTION CHART & HISTORY */}
      {tab === 'evolution' && (
        <div className="space-y-6">
          <div className="saluve-card rounded-3xl p-6 sm:p-8 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-display text-xl font-bold text-[#152836] flex items-center gap-2">
                  <TrendingUp className="w-5 h-5 text-[#1F8A5B]" />
                  Curva de aquisição (% de independência)
                </h2>
                <p className="text-xs text-[#506575] mt-0.5">
                  A linha tracejada laranja indica o critério de aquisição do programa filtrado.
                </p>
              </div>
              <span className="text-xs font-semibold text-[#0B74B8] tabular-nums">
                {visibleSessions.length} sessão(ões) registrada(s)
              </span>
            </div>

            {chartData.length === 0 ? (
              <p className="text-sm text-[#506575] py-10 text-center">
                Registre sessões na aba “Registrar sessão” para visualizar a evolução gráfica real.
              </p>
            ) : (
              <div className="h-[270px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={chartData} margin={{ top: 10, right: 16, left: -16, bottom: 0 }}>
                    <defs>
                      <linearGradient id="abaGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#1F8A5B" stopOpacity={0.35} />
                        <stop offset="100%" stopColor="#0B74B8" stopOpacity={0.04} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#DCE8F2" />
                    <XAxis dataKey="sessao" tick={{ fill: '#506575', fontSize: 12 }} />
                    <YAxis domain={[0, 100]} tick={{ fill: '#506575', fontSize: 12 }} unit="%" />
                    <Tooltip
                      contentStyle={{
                        borderRadius: 16,
                        border: '1.5px solid #DCE8F2',
                        fontSize: 12,
                      }}
                    />
                    {selectedProgramId && (
                      <ReferenceLine
                        y={programs.find((p) => p.id === selectedProgramId)?.criterionPercent || 80}
                        stroke="#DC6819"
                        strokeDasharray="5 4"
                        strokeWidth={2}
                      />
                    )}
                    <Area
                      type="monotone"
                      dataKey="independencia"
                      name="Independência (%)"
                      stroke="#1F8A5B"
                      strokeWidth={3}
                      fill="url(#abaGrad)"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>

          <div className="saluve-card rounded-3xl p-6 overflow-x-auto">
            <h3 className="font-display text-lg font-bold text-[#152836] mb-4">
              Histórico de sessões ABA
            </h3>
            {visibleSessions.length === 0 ? (
              <p className="text-sm text-[#506575] py-6 text-center">
                Nenhuma sessão encontrada para este filtro.
              </p>
            ) : (
              <table className="w-full text-left border-collapse min-w-[780px]">
                <thead>
                  <tr className="border-b border-[#DCE8F2] text-xs font-semibold text-[#506575]">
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
                <tbody className="divide-y divide-[#E9F1F7] text-sm tabular-nums">
                  {[...visibleSessions].reverse().map((s) => {
                    const pct =
                      s.trialsTotal > 0 ? Math.round((s.independentCount / s.trialsTotal) * 100) : 0;
                    return (
                      <tr key={s.id} className="align-top hover:bg-[#F5FAFE]">
                        <td className="py-3 pr-3 whitespace-nowrap text-xs text-[#506575] font-mono">
                          {s.date.split('-').reverse().join('/')}
                        </td>
                        <td className="py-3 px-3">
                          <p className="font-semibold text-[#152836]">{s.programName}</p>
                          {(s.abcAntecedent || s.abcBehavior || s.abcConsequence) && (
                            <p className="text-xs text-[#506575] mt-0.5">
                              ABC: {s.abcAntecedent || '—'} → {s.abcBehavior || '—'} →{' '}
                              {s.abcConsequence || '—'}
                            </p>
                          )}
                          {s.notes && <p className="text-xs text-[#506575] mt-0.5">{s.notes}</p>}
                        </td>
                        <td className="py-3 px-3 text-xs text-[#506575]">{s.dominantPromptLevel}</td>
                        <td className="py-3 px-3 text-right font-bold text-[#1F8A5B]">
                          {s.independentCount}/{s.trialsTotal} ({pct}%)
                        </td>
                        <td className="py-3 px-3 text-right text-xs text-[#506575]">
                          {s.promptedCount} / {s.errorCount} / {s.noResponseCount}
                        </td>
                        <td className="py-3 px-3 text-right text-xs font-medium">
                          {s.frequencyCount}x
                        </td>
                        <td className="py-3 px-3 text-right text-xs text-[#506575] font-mono">
                          {formatSeconds(s.durationSec)}
                        </td>
                        <td className="py-3 pl-3 text-right">
                          <button
                            onClick={async () => {
                              await deleteRecord('aba_sessions', s.id);
                              await onRefresh();
                            }}
                            className="p-1.5 rounded-lg text-[#506575] hover:text-red-700 hover:bg-red-50"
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
