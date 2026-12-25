import { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  Check,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  Download,
  FilePlus2,
  Printer,
  Save,
} from 'lucide-react';
import {
  ANAMNESIS_STAGES,
  calculateAgeYears,
  getSourceLabel,
} from '../lib/anamnesisSchema';
import { saveAnamnesis } from '../lib/firestoreService';
import { downloadJsonBackup } from '../lib/backupExport';
import { ModuleHeader } from './ModuleHeader';
import { SaluveLogo } from './SaluveLogo';
import type { Anamnesis, AnamnesisStageData, Patient } from '../types/saluve';

interface AnamnesisViewProps {
  ownerUid: string;
  patients: Patient[];
  anamneses: Anamnesis[];
  initialPatientId: string | null;
  onRefresh: () => Promise<void>;
}

function emptyStages(): Record<string, AnamnesisStageData> {
  const map: Record<string, AnamnesisStageData> = {};
  for (const s of ANAMNESIS_STAGES) {
    map[String(s.number)] = {
      source: s.defaultSource,
      answers: {},
      notes: '',
    };
  }
  return map;
}

export function AnamnesisView({
  ownerUid,
  patients,
  anamneses,
  initialPatientId,
  onRefresh,
}: AnamnesisViewProps) {
  const [selectedPatientId, setSelectedPatientId] = useState<string>(
    initialPatientId || patients[0]?.id || ''
  );
  const [activeId, setActiveId] = useState<string | undefined>(undefined);
  const [stages, setStages] = useState<Record<string, AnamnesisStageData>>(emptyStages());
  const [currentStage, setCurrentStage] = useState<number>(1);
  const [mode, setMode] = useState<'list' | 'wizard' | 'summary'>('list');
  const [status, setStatus] = useState<'draft' | 'completed'>('draft');
  const [saveState, setSaveState] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
  const autosaveTimer = useRef<number | null>(null);
  const dirtyRef = useRef(false);

  useEffect(() => {
    if (initialPatientId) setSelectedPatientId(initialPatientId);
  }, [initialPatientId]);

  const activePatient = patients.find((p) => p.id === selectedPatientId) || null;
  const patientAge = calculateAgeYears(activePatient?.birthDate);
  const patientRecords = anamneses.filter((a) => a.patientId === selectedPatientId);

  const countCompletedStages = (sMap: Record<string, AnamnesisStageData>): number => {
    return ANAMNESIS_STAGES.filter((st) => {
      const data = sMap[String(st.number)];
      if (!data) return false;
      const hasAnswer = Object.values(data.answers || {}).some((v) =>
        Array.isArray(v) ? v.length > 0 : Boolean(v)
      );
      return hasAnswer || Boolean(data.notes?.trim());
    }).length;
  };

  const persistDraft = async (
    nextStages: Record<string, AnamnesisStageData>,
    nextStageNum: number,
    nextStatus: 'draft' | 'completed' = status
  ) => {
    if (!selectedPatientId) return;
    setSaveState('saving');
    try {
      const savedId = await saveAnamnesis(
        ownerUid,
        {
          patientId: selectedPatientId,
          version: 'structured-v2',
          status: nextStatus,
          currentStage: nextStageNum,
          completedStagesCount: countCompletedStages(nextStages),
          stages: nextStages,
          informantType: nextStages['1']?.source || 'familia',
          summary: nextStages['16']?.notes || '',
        },
        activeId
      );
      setActiveId(savedId);
      setStatus(nextStatus);
      setSaveState('saved');
      dirtyRef.current = false;
      await onRefresh();
    } catch {
      setSaveState('error');
    }
  };

  // Debounced autosave (>= 1.5s) while editing wizard
  useEffect(() => {
    if (mode !== 'wizard' || !dirtyRef.current || !selectedPatientId) return;
    if (autosaveTimer.current) window.clearTimeout(autosaveTimer.current);
    autosaveTimer.current = window.setTimeout(() => {
      persistDraft(stages, currentStage, status);
    }, 1800);
    return () => {
      if (autosaveTimer.current) window.clearTimeout(autosaveTimer.current);
    };
  }, [stages, currentStage, mode]);

  const startNew = () => {
    if (!selectedPatientId) return;
    setActiveId(undefined);
    setStages(emptyStages());
    setCurrentStage(1);
    setStatus('draft');
    setSaveState('idle');
    dirtyRef.current = false;
    setMode('wizard');
  };

  const openExisting = (record: Anamnesis, viewSummary = false) => {
    const merged = emptyStages();
    for (const key of Object.keys(record.stages || {})) {
      merged[key] = record.stages[key];
    }
    setSelectedPatientId(record.patientId);
    setActiveId(record.id);
    setStages(merged);
    setCurrentStage(record.currentStage || 1);
    setStatus(record.status);
    setSaveState('idle');
    dirtyRef.current = false;
    setMode(viewSummary ? 'summary' : 'wizard');
  };

  const setSingleAnswer = (stageNum: number, qId: string, val: string) => {
    dirtyRef.current = true;
    const key = String(stageNum);
    setStages((prev) => ({
      ...prev,
      [key]: {
        ...prev[key],
        answers: {
          ...(prev[key]?.answers || {}),
          [qId]: prev[key]?.answers?.[qId] === val ? '' : val,
        },
      },
    }));
  };

  const toggleMultiAnswer = (stageNum: number, qId: string, val: string) => {
    dirtyRef.current = true;
    const key = String(stageNum);
    setStages((prev) => {
      const current = prev[key]?.answers?.[qId];
      const arr = Array.isArray(current) ? current : [];
      const next = arr.includes(val) ? arr.filter((i) => i !== val) : [...arr, val];
      return {
        ...prev,
        [key]: {
          ...prev[key],
          answers: { ...(prev[key]?.answers || {}), [qId]: next },
        },
      };
    });
  };

  const setStageNotes = (stageNum: number, notes: string) => {
    dirtyRef.current = true;
    const key = String(stageNum);
    setStages((prev) => ({
      ...prev,
      [key]: { ...prev[key], notes },
    }));
  };

  const setStageSource = (stageNum: number, source: AnamnesisStageData['source']) => {
    dirtyRef.current = true;
    const key = String(stageNum);
    setStages((prev) => ({
      ...prev,
      [key]: { ...prev[key], source },
    }));
  };

  if (patients.length === 0) {
    return (
      <div className="module-workspace module-workspace--anamnesis space-y-6 animate-soft-pop">
        <ModuleHeader
          theme="green"
          icon={ClipboardList}
          eyebrow="Escuta inicial"
          title="Anamnese psicopedagógica"
          description="Formulário estruturado em 16 etapas com salvamento automático e adaptação à faixa etária."
        />
        <div className="saluve-card rounded-3xl p-12 text-center">
          <div className="w-14 h-14 rounded-2xl bg-[#E8F7F0] text-[#1F8A5B] flex items-center justify-center mx-auto mb-3">
            <ClipboardList className="w-7 h-7" />
          </div>
          <h2 className="font-display text-lg font-bold text-[#152836]">
            Cadastre um paciente primeiro
          </h2>
          <p className="text-sm text-[#506575] mt-1">
            A anamnese estruturada em 16 etapas fica vinculada diretamente ao prontuário do paciente.
          </p>
        </div>
      </div>
    );
  }

  // LIST MODE
  if (mode === 'list') {
    return (
      <div className="module-workspace module-workspace--anamnesis space-y-6 animate-soft-pop">
        <ModuleHeader
          theme="green"
          icon={ClipboardList}
          eyebrow="Coleta estruturada"
          title="Anamnese psicopedagógica"
          description="Formulário em 16 etapas com salvamento automático, identificação da origem do relato e adaptação por faixa etária."
          actions={
            <button
              onClick={startNew}
              disabled={!selectedPatientId}
              className="saluve-btn-tactile inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-white text-[#16794E] text-sm font-bold disabled:opacity-50 whitespace-nowrap"
            >
              <FilePlus2 className="w-4 h-4" />
              Nova anamnese (16 etapas)
            </button>
          }
          meta={
            <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-white/90 tabular-nums">
              <span>{patientRecords.length} registro(s) deste paciente</span>
              <span aria-hidden="true">·</span>
              <span>Não gera diagnóstico automático</span>
            </div>
          }
        />

        <div className="saluve-card rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center gap-3">
          <label className="text-xs font-semibold text-[#1F8A5B] shrink-0">
            Paciente selecionado:
          </label>
          <select
            value={selectedPatientId}
            onChange={(e) => setSelectedPatientId(e.target.value)}
            className="saluve-input flex-1 px-3.5 py-2.5 text-sm"
          >
            {patients.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
                {p.schoolStage ? ` · ${p.schoolStage}` : ''}
              </option>
            ))}
          </select>
        </div>

        {patientRecords.length === 0 ? (
          <div className="saluve-card rounded-3xl p-12 text-center">
            <div className="w-14 h-14 rounded-2xl bg-[#E8F7F0] text-[#1F8A5B] flex items-center justify-center mx-auto mb-3">
              <ClipboardList className="w-7 h-7" />
            </div>
            <p className="text-sm text-[#506575]">
              Nenhuma anamnese registrada para{' '}
              <span className="font-semibold text-[#152836]">{activePatient?.name}</span>.
            </p>
            <button
              onClick={startNew}
              className="saluve-btn-tactile mt-5 px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#1F8A5B] to-[#36AF73] text-white text-xs font-bold"
            >
              Iniciar anamnese estruturada
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {patientRecords.map((rec) => {
              const pct = Math.round((rec.completedStagesCount / 16) * 100);
              return (
                <div
                  key={rec.id}
                  className="saluve-card saluve-card-interactive rounded-3xl p-5 flex flex-col justify-between gap-4"
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-xs font-semibold text-[#1F8A5B]">
                          {rec.status === 'completed' ? 'Concluída' : 'Rascunho em andamento'}
                        </p>
                        <h3 className="font-display font-bold text-lg text-[#152836] mt-0.5">
                          {rec.version === 'legacy'
                            ? 'Anamnese anterior (preservada)'
                            : 'Anamnese estruturada'}
                        </h3>
                      </div>
                      <span className="font-display text-2xl font-bold text-[#1F8A5B] tabular-nums">
                        {pct}%
                      </span>
                    </div>
                    <div className="space-y-1.5">
                      <p className="text-xs text-[#506575] tabular-nums">
                        {rec.completedStagesCount} de 16 etapas preenchidas
                      </p>
                      <div className="w-full h-2.5 rounded-full bg-[#DCEEE5] overflow-hidden">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-[#1F8A5B] to-[#3CC17E] transition-all"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 pt-2">
                    <button
                      onClick={() => openExisting(rec, false)}
                      className="saluve-btn-tactile flex-1 py-2.5 px-3 rounded-xl bg-gradient-to-r from-[#1F8A5B] to-[#36AF73] text-white text-xs font-bold"
                    >
                      {rec.status === 'completed' ? 'Editar respostas' : 'Continuar preenchimento'}
                    </button>
                    <button
                      onClick={() => openExisting(rec, true)}
                      className="py-2.5 px-3.5 rounded-xl border border-[#DCE8F2] bg-white text-xs font-semibold text-[#152836] hover:bg-[#F3F8FC]"
                    >
                      Resumo / PDF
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

  // SUMMARY / PRINT VIEW
  if (mode === 'summary') {
    return (
      <div className="module-workspace module-workspace--anamnesis space-y-6 animate-soft-pop">
        <div className="flex flex-wrap items-center justify-between gap-3 no-print">
          <button
            onClick={() => setMode('list')}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-sm font-medium text-[#506575] hover:text-[#152836] hover:bg-white/80"
          >
            <ChevronLeft className="w-4 h-4" />
            Voltar à lista
          </button>
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() =>
                downloadJsonBackup(`anamnese_${activePatient?.name || 'paciente'}`, {
                  exportedAt: new Date().toISOString(),
                  patient: activePatient,
                  status,
                  completedStagesCount: countCompletedStages(stages),
                  stages,
                })
              }
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-[#DCE8F2] bg-white text-xs font-semibold text-[#152836] hover:bg-[#F3F8FC]"
            >
              <Download className="w-3.5 h-3.5 text-[#0B74B8]" />
              Exportar JSON
            </button>
            <button
              onClick={() => setMode('wizard')}
              className="px-4 py-2 rounded-xl border border-[#DCE8F2] bg-white text-xs font-semibold text-[#152836] hover:bg-[#F3F8FC]"
            >
              Editar respostas
            </button>
            <button
              onClick={() => window.print()}
              className="saluve-btn-tactile inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-[#1F8A5B] to-[#36AF73] text-white text-xs font-bold"
            >
              <Printer className="w-3.5 h-3.5" />
              Imprimir / Salvar PDF
            </button>
          </div>
        </div>

        <div className="saluve-card rounded-3xl p-7 sm:p-10 space-y-6 bg-white">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#DCE8F2] pb-5">
            <div>
              <h1 className="font-display text-2xl font-bold text-[#152836]">
                Resumo da Anamnese Psicopedagógica
              </h1>
              <p className="text-sm text-[#506575] mt-1">
                {activePatient?.name}
                {patientAge !== null ? ` · ${patientAge} anos` : ''}
                {activePatient?.schoolStage ? ` · ${activePatient.schoolStage}` : ''}
                {' · '}
                {status === 'completed' ? 'Concluída' : 'Rascunho'}
              </p>
              <p className="text-xs text-[#506575] mt-2">
                Registro descritivo de coleta inicial. Não constitui diagnóstico nem instrumento
                psicométrico padronizado.
              </p>
            </div>
            <div className="shrink-0">
              <SaluveLogo size="sm" />
            </div>
          </div>

          {ANAMNESIS_STAGES.map((st) => {
            const stData = stages[String(st.number)];
            const answered = st.questions.filter((q) => {
              const v = stData?.answers?.[q.id];
              return Array.isArray(v) ? v.length > 0 : Boolean(v);
            });
            if (answered.length === 0 && !stData?.notes?.trim()) return null;
            return (
              <div
                key={st.number}
                className="space-y-2 border-b border-[#E9F1F7] pb-5 last:border-none"
              >
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h2 className="font-display text-base font-bold text-[#152836]">
                    {st.number}. {st.title}
                  </h2>
                  <span className="text-xs font-medium text-[#1F8A5B]">
                    {getSourceLabel(stData?.source)}
                  </span>
                </div>
                <div className="space-y-1.5 text-sm">
                  {answered.map((q) => {
                    const v = stData.answers[q.id];
                    return (
                      <p key={q.id} className="text-[#506575]">
                        <span className="font-semibold text-[#152836]">{q.label}:</span>{' '}
                        {Array.isArray(v) ? v.join('; ') : v}
                      </p>
                    );
                  })}
                  {stData?.notes?.trim() && (
                    <p className="text-[#506575] pt-1">
                      <span className="font-semibold text-[#152836]">Observações:</span>{' '}
                      {stData.notes}
                    </p>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  // WIZARD MODE (16 stages)
  const stageDef = ANAMNESIS_STAGES[currentStage - 1];
  const stageData = stages[String(currentStage)] || {
    source: stageDef.defaultSource,
    answers: {},
    notes: '',
  };
  const completedCount = countCompletedStages(stages);
  const progressPct = Math.round((completedCount / 16) * 100);

  const visibleQuestions = stageDef.questions.filter((q) => {
    if (q.minAgeYears && patientAge !== null && patientAge < q.minAgeYears) return false;
    return true;
  });

  return (
    <div className="space-y-5 animate-soft-pop">
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          onClick={async () => {
            if (dirtyRef.current) await persistDraft(stages, currentStage, status);
            setMode('list');
          }}
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-sm font-medium text-[#506575] hover:text-[#152836] hover:bg-white/80"
        >
          <ChevronLeft className="w-4 h-4" />
          Voltar para anamneses
        </button>

        <div className="flex items-center gap-3 text-xs">
          <span
            className={`font-medium ${
              saveState === 'error'
                ? 'text-red-700'
                : saveState === 'saved'
                  ? 'text-[#1F8A5B]'
                  : 'text-[#506575]'
            }`}
          >
            {saveState === 'saving'
              ? 'Salvando rascunho…'
              : saveState === 'saved'
                ? 'Rascunho salvo'
                : saveState === 'error'
                  ? 'Falha ao salvar'
                  : 'Salvamento automático ativo'}
          </span>
          <button
            onClick={() => persistDraft(stages, currentStage, status)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#DCE8F2] bg-white font-semibold text-[#152836] hover:bg-[#F3F8FC]"
          >
            <Save className="w-3.5 h-3.5 text-[#1F8A5B]" />
            Salvar agora
          </button>
        </div>
      </div>

      {/* Stepped Progress Banner */}
      <div className="saluve-card rounded-3xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs font-semibold text-[#1F8A5B]">
              {activePatient?.name}
              {patientAge !== null ? ` · ${patientAge} anos (adaptada à faixa etária)` : ''}
            </p>
            <p className="font-display text-lg font-bold text-[#152836] mt-0.5 tabular-nums">
              Etapa {currentStage} de 16 · {completedCount} preenchidas ({progressPct}%)
            </p>
          </div>
          <button
            onClick={() => setMode('summary')}
            className="px-3.5 py-2 rounded-xl bg-[#E8F7F0] text-xs font-bold text-[#16794E] hover:bg-[#D5EFE3] whitespace-nowrap"
          >
            Ver resumo geral
          </button>
        </div>

        <div className="w-full h-3 rounded-full bg-[#DCEEE5] overflow-hidden">
          <div
            className="h-full rounded-full bg-gradient-to-r from-[#1F8A5B] via-[#36AF73] to-[#E5A500] transition-all duration-300"
            style={{ width: `${Math.max(progressPct, 4)}%` }}
          />
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto pb-1.5">
          {ANAMNESIS_STAGES.map((st) => {
            const d = stages[String(st.number)];
            const hasContent =
              d &&
              (Object.values(d.answers || {}).some((v) =>
                Array.isArray(v) ? v.length > 0 : Boolean(v)
              ) ||
                Boolean(d.notes?.trim()));
            const isCurrent = st.number === currentStage;
            return (
              <button
                key={st.number}
                onClick={() => setCurrentStage(st.number)}
                className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 transition-all ${
                  isCurrent
                    ? 'bg-gradient-to-r from-[#1F8A5B] to-[#36AF73] text-white shadow-sm'
                    : hasContent
                      ? 'bg-[#E8F7F0] text-[#16794E] hover:bg-[#D3EEE2]'
                      : 'bg-[#F1F6FA] text-[#506575] hover:bg-[#E1ECF4]'
                }`}
              >
                {hasContent && !isCurrent && <Check className="w-3 h-3 shrink-0" />}
                <span className="tabular-nums">{st.number}.</span>
                <span>{st.shortTitle}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Stage Questions Card */}
      <div className="saluve-card rounded-3xl p-6 sm:p-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 border-b border-[#DCE8F2] pb-5">
          <div className="flex items-start gap-3.5">
            <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-[#1F8A5B] to-[#36AF73] text-white font-display font-bold text-lg flex items-center justify-center shrink-0 tabular-nums shadow-sm">
              {stageDef.number}
            </div>
            <div>
              <h2 className="font-display text-xl sm:text-2xl font-bold text-[#152836]">
                {stageDef.title}
              </h2>
              <p className="text-sm text-[#506575] mt-1">{stageDef.description}</p>
            </div>
          </div>
          <label className="block shrink-0 space-y-1">
            <span className="text-[11px] font-semibold text-[#506575]">Origem da informação</span>
            <select
              value={stageData.source || stageDef.defaultSource}
              onChange={(e) =>
                setStageSource(stageDef.number, e.target.value as AnamnesisStageData['source'])
              }
              className="saluve-input block px-3 py-2 text-xs"
            >
              <option value="familia">Relato da família / responsáveis</option>
              <option value="documento">Informação documental</option>
              <option value="observacao_profissional">Observação direta do profissional</option>
            </select>
          </label>
        </div>

        <div className="space-y-6">
          {visibleQuestions.length === 0 ? (
            <div className="flex items-start gap-2.5 p-4 rounded-2xl bg-[#F2F8FD] text-sm text-[#506575]">
              <AlertCircle className="w-4 h-4 text-[#0B74B8] mt-0.5 shrink-0" />
              <span>
                Algumas questões acadêmicas desta etapa são ocultadas automaticamente para a faixa
                etária cadastrada. Utilize o campo de observações se desejar complementar.
              </span>
            </div>
          ) : (
            visibleQuestions.map((q) => {
              const val = stageData.answers?.[q.id];
              return (
                <div key={q.id} className="space-y-2.5">
                  <p className="text-sm font-semibold text-[#152836]">
                    {q.label}
                    {q.type === 'multi' && (
                      <span className="ml-2 text-xs font-normal text-[#506575]">
                        (selecione uma ou mais)
                      </span>
                    )}
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {(q.options || []).map((opt) => {
                      const selected =
                        q.type === 'multi'
                          ? Array.isArray(val) && val.includes(opt)
                          : val === opt;
                      return (
                        <button
                          key={opt}
                          type="button"
                          onClick={() =>
                            q.type === 'multi'
                              ? toggleMultiAnswer(stageDef.number, q.id, opt)
                              : setSingleAnswer(stageDef.number, q.id, opt)
                          }
                          className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border text-xs font-semibold transition-all text-left ${
                            selected
                              ? 'bg-gradient-to-r from-[#0B74B8] to-[#259BE0] border-[#0B74B8] text-white shadow-sm'
                              : 'bg-[#F8FBFE] border-[#DCE8F2] text-[#152836] hover:border-[#0B74B8]/60 hover:bg-white'
                          }`}
                        >
                          {selected && <Check className="w-3.5 h-3.5 shrink-0" />}
                          <span>{opt}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })
          )}

          <label className="block space-y-1.5 pt-2">
            <span className="text-xs font-semibold text-[#152836]">
              Observações complementares desta etapa (opcional)
            </span>
            <textarea
              rows={3}
              value={stageData.notes || ''}
              onChange={(e) => setStageNotes(stageDef.number, e.target.value)}
              placeholder="Adicione detalhes relevantes, exemplos do cotidiano ou observações clínicas…"
              className="saluve-input w-full px-4 py-3 text-sm"
            />
          </label>
        </div>

        {/* Navigation Buttons */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-5 border-t border-[#DCE8F2]">
          <button
            type="button"
            disabled={currentStage === 1}
            onClick={() => setCurrentStage((s) => Math.max(1, s - 1))}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-[#DCE8F2] bg-white text-sm font-semibold text-[#152836] hover:bg-[#F3F8FC] disabled:opacity-40"
          >
            <ChevronLeft className="w-4 h-4" />
            Anterior
          </button>

          <div className="flex items-center gap-2.5">
            {currentStage < 16 ? (
              <button
                type="button"
                onClick={async () => {
                  const next = currentStage + 1;
                  setCurrentStage(next);
                  if (dirtyRef.current) await persistDraft(stages, next, status);
                }}
                className="saluve-btn-tactile inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#0B74B8] to-[#259BE0] text-white text-sm font-bold"
              >
                Avançar
                <ChevronRight className="w-4 h-4" />
              </button>
            ) : (
              <button
                type="button"
                onClick={async () => {
                  await persistDraft(stages, 16, 'completed');
                  setMode('summary');
                }}
                className="saluve-btn-tactile inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#1F8A5B] to-[#36AF73] text-white text-sm font-bold"
              >
                <Check className="w-4 h-4" />
                Concluir e ver resumo
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
