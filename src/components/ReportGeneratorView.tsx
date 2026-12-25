import { useEffect, useState } from 'react';
import { FileCheck2, FilePlus2, Printer, RefreshCw, Save } from 'lucide-react';
import { calculateAgeYears } from '../lib/anamnesisSchema';
import { CLASSIFICATION_LEVELS, RESPONDENT_LABELS } from '../lib/dsmDomains';
import { saveEvolution } from '../lib/firestoreService';
import { ModuleHeader } from './ModuleHeader';
import { SaluveLogo } from './SaluveLogo';
import type {
  AbaProgram,
  AbaSession,
  Anamnesis,
  Evaluation,
  Evolution,
  Intervention,
  MissionLog,
  Patient,
  Screening,
} from '../types/saluve';

interface ReportGeneratorViewProps {
  ownerUid: string;
  professionalName: string;
  professionalSpecialty?: string;
  patients: Patient[];
  anamneses: Anamnesis[];
  evaluations: Evaluation[];
  interventions: Intervention[];
  abaPrograms: AbaProgram[];
  abaSessions: AbaSession[];
  missionLogs: MissionLog[];
  screenings: Screening[];
  evolutions: Evolution[];
  initialPatientId: string | null;
  onRefresh: () => Promise<void>;
}

function buildReportText(args: {
  patient: Patient;
  anamneses: Anamnesis[];
  evaluations: Evaluation[];
  interventions: Intervention[];
  abaPrograms: AbaProgram[];
  abaSessions: AbaSession[];
  missionLogs: MissionLog[];
  screenings: Screening[];
  evolutions: Evolution[];
  professionalName: string;
  professionalSpecialty?: string;
}): string {
  const {
    patient,
    anamneses,
    evaluations,
    interventions,
    abaPrograms,
    abaSessions,
    missionLogs,
    screenings,
    evolutions,
    professionalName,
    professionalSpecialty,
  } = args;

  const age = calculateAgeYears(patient.birthDate);
  const birthFmt = patient.birthDate
    ? patient.birthDate.split('-').reverse().join('/')
    : 'não informada';
  const latestAnam = [...anamneses].sort(
    (a, b) => (b.updatedAt?.toMillis() || 0) - (a.updatedAt?.toMillis() || 0)
  )[0];
  const onlyEvos = evolutions.filter((e) => e.type === 'evolution');

  const lines: string[] = [];

  lines.push('1. IDENTIFICAÇÃO');
  lines.push(`Nome: ${patient.name}`);
  lines.push(`Data de nascimento: ${birthFmt}${age !== null ? ` (${age} anos)` : ''}`);
  if (patient.guardianName) {
    lines.push(
      `Responsável principal: ${patient.guardianName}${
        patient.guardianPhone ? ` · Tel.: ${patient.guardianPhone}` : ''
      }`
    );
  }
  if (patient.school || patient.schoolStage) {
    lines.push(
      `Instituição escolar: ${patient.school || 'Não informada'}${
        patient.schoolStage ? ` · Etapa: ${patient.schoolStage}` : ''
      }${patient.shift ? ` · Turno: ${patient.shift}` : ''}`
    );
  }
  if (patient.teacherName) lines.push(`Docente de referência: ${patient.teacherName}`);
  if (patient.medicalTeam) lines.push(`Equipe de acompanhamento: ${patient.medicalTeam}`);
  if (patient.allergiesCare) lines.push(`Cuidados / alergias: ${patient.allergiesCare}`);
  lines.push(
    `Profissional responsável: ${professionalName}${
      professionalSpecialty ? ` — ${professionalSpecialty}` : ''
    }`
  );
  lines.push('');

  lines.push('2. DEMANDA INICIAL E ANAMNESE');
  if (!latestAnam) {
    lines.push(
      'Nenhuma anamnese estruturada registrada até o momento. Complementar manualmente antes da emissão.'
    );
  } else {
    lines.push(
      `Anamnese vinculada: ${latestAnam.completedStagesCount}/16 etapas preenchidas (${
        latestAnam.status === 'completed' ? 'Concluída' : 'Em rascunho'
      }).`
    );
    const stage1Notes = latestAnam.stages?.['1']?.notes?.trim();
    if (stage1Notes) lines.push(`Contexto e demanda (Etapa 1): ${stage1Notes}`);
    const stageNotes = Object.entries(latestAnam.stages || {})
      .filter(([k, v]) => k !== '1' && v?.notes?.trim())
      .slice(0, 6)
      .map(([k, v]) => `- Etapa ${k}: ${v.notes.trim()}`);
    if (stageNotes.length > 0) {
      lines.push('Destaques registrados nas etapas da anamnese:');
      lines.push(...stageNotes);
    }
    if (latestAnam.summary?.trim())
      lines.push(`Síntese final da anamnese: ${latestAnam.summary.trim()}`);
  }
  lines.push('');

  lines.push('3. SÍNTESE DAS AVALIAÇÕES PSICOPEDAGÓGICAS');
  if (evaluations.length === 0) {
    lines.push('Nenhuma avaliação psicopedagógica cadastrada neste prontuário.');
  } else {
    evaluations.forEach((ev) => {
      lines.push(
        `- ${ev.title} (${ev.area} · ${ev.date.split('-').reverse().join('/')} · ${
          ev.status === 'completed' ? 'Concluída' : 'Em andamento'
        })`
      );
      if (ev.instrument) lines.push(`  Recurso/instrumento: ${ev.instrument}`);
      if (ev.performanceLevel) lines.push(`  Desempenho observado: ${ev.performanceLevel}`);
      if (ev.summary) lines.push(`  Síntese: ${ev.summary}`);
      if (ev.hypotheses) lines.push(`  Hipóteses de aprendizagem: ${ev.hypotheses}`);
    });
  }
  lines.push('');

  lines.push('4. RASTREAMENTOS E REFERÊNCIAS TÉCNICAS (DSM-5-TR)');
  if (screenings.length === 0) {
    lines.push('Nenhum registro de rastreamento vinculado a este prontuário.');
  } else {
    screenings.forEach((s) => {
      const lvl =
        CLASSIFICATION_LEVELS.find((l) => l.id === s.classificationLevel)?.label ||
        s.classificationLevel;
      lines.push(
        `- ${s.domain}: ${s.instrumentName} [${lvl} · Respondente: ${
          RESPONDENT_LABELS[s.respondentType]
        } · ${s.appliedDate.split('-').reverse().join('/')}]`
      );
      if (s.attentionPoints) lines.push(`  Pontos de atenção: ${s.attentionPoints}`);
      if (s.observations) lines.push(`  Observações: ${s.observations}`);
    });
  }
  lines.push(
    'Nota: registros de rastreamento têm caráter descritivo e não constituem diagnóstico isolado.'
  );
  lines.push('');

  lines.push('5. PLANO DE INTERVENÇÃO E PROGRAMAS ABA');
  if (interventions.length === 0) {
    lines.push('Nenhum objetivo de intervenção registrado.');
  } else {
    interventions.forEach((i) => {
      lines.push(
        `- ${i.title} (${i.domain} · Progresso: ${i.progress}% · ${
          i.status === 'achieved' ? 'Alcançado' : i.status === 'paused' ? 'Em pausa' : 'Ativo'
        })`
      );
      lines.push(`  Objetivo: ${i.objective}`);
      if (i.strategies) lines.push(`  Estratégias: ${i.strategies}`);
    });
  }
  if (abaPrograms.length > 0) {
    const totalTrials = abaSessions.reduce((s, x) => s + x.trialsTotal, 0);
    const totalIndep = abaSessions.reduce((s, x) => s + x.independentCount, 0);
    const overallPct = totalTrials > 0 ? Math.round((totalIndep / totalTrials) * 100) : 0;
    lines.push(
      `Programas ABA ativos/registrados: ${abaPrograms.length} · Sessões detalhadas: ${
        abaSessions.length
      }${
        totalTrials > 0
          ? ` · Independência média nas sessões: ${overallPct}% (${totalIndep}/${totalTrials} tentativas)`
          : ''
      }.`
    );
    abaPrograms.forEach((p) => {
      const pct = p.trialsCount > 0 ? Math.round((p.independentCount / p.trialsCount) * 100) : 0;
      lines.push(
        `- ABA: ${p.programName} (${p.domain} · Ajuda: ${p.promptLevel} · ${pct}% independente / meta ${p.criterionPercent}%)`
      );
    });
  }
  lines.push('');

  lines.push('6. PARTICIPAÇÃO E DESEMPENHO NO SALUVE PLAY');
  if (missionLogs.length === 0) {
    lines.push('Nenhuma missão registrada no Saluve Play para este paciente até a presente data.');
  } else {
    const totalAttempts = missionLogs.reduce((s, m) => s + m.attempts, 0);
    const totalCorrect = missionLogs.reduce((s, m) => s + m.correctCount, 0);
    const avgPct = totalAttempts > 0 ? Math.round((totalCorrect / totalAttempts) * 100) : 0;
    lines.push(
      `Total de missões concluídas: ${missionLogs.length} · Acertos acumulados: ${totalCorrect}/${totalAttempts} (${avgPct}%).`
    );
    missionLogs.slice(0, 6).forEach((m) => {
      lines.push(
        `- ${m.missionTitle} (${m.domain} · ${m.difficulty} · ajuda: ${m.promptLevel}): ${m.correctCount}/${m.attempts} acertos em ${m.durationSec}s`
      );
    });
  }
  lines.push('');

  lines.push('7. EVOLUÇÕES, POTENCIALIDADES E BARREIRAS');
  if (onlyEvos.length === 0) {
    lines.push(
      'Complementar manualmente com potencialidades observadas, interesses e barreiras ambientais/pedagógicas.'
    );
  } else {
    onlyEvos.slice(0, 5).forEach((e) => {
      lines.push(
        `- ${e.date.split('-').reverse().join('/')} · ${e.title}: ${e.content.slice(0, 320)}`
      );
    });
  }
  lines.push('');

  lines.push('8. RECOMENDAÇÕES À FAMÍLIA E À ESCOLA');
  lines.push(
    '- À família: manter rotina previsível, reforço positivo das conquistas cotidianas e diálogo contínuo com a equipe.'
  );
  lines.push(
    '- À escola: considerar adaptações metodológicas e apoios visuais/mediados compatíveis com as estratégias descritas acima.'
  );
  lines.push('(Revisar e personalizar conforme o contexto real da criança/adolescente.)');
  lines.push('');

  lines.push('9. ENCAMINHAMENTOS E CONCLUSÃO TÉCNICA');
  lines.push(
    'Este parecer consolida exclusivamente os dados registrados no prontuário Saluve até a data de emissão e requer revisão, validação e assinatura do(a) profissional responsável. Não substitui avaliação multidisciplinar nem emite diagnóstico automático.'
  );

  return lines.join('\n').slice(0, 15800);
}

export function ReportGeneratorView({
  ownerUid,
  professionalName,
  professionalSpecialty,
  patients,
  anamneses,
  evaluations,
  interventions,
  abaPrograms,
  abaSessions,
  missionLogs,
  screenings,
  evolutions,
  initialPatientId,
  onRefresh,
}: ReportGeneratorViewProps) {
  const [selectedPatientId, setSelectedPatientId] = useState(
    initialPatientId || patients[0]?.id || ''
  );
  const [editingReportId, setEditingReportId] = useState<string | undefined>(undefined);
  const [title, setTitle] = useState('');
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [status, setStatus] = useState<Evolution['status']>('draft');
  const [content, setContent] = useState('');
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [previewPrint, setPreviewPrint] = useState(false);

  useEffect(() => {
    if (initialPatientId) setSelectedPatientId(initialPatientId);
  }, [initialPatientId]);

  const activePatient = patients.find((p) => p.id === selectedPatientId) || null;
  const patientReports = evolutions.filter(
    (e) => e.patientId === selectedPatientId && e.type === 'report'
  );

  const pAnam = anamneses.filter((a) => a.patientId === selectedPatientId);
  const pEval = evaluations.filter((e) => e.patientId === selectedPatientId);
  const pInt = interventions.filter((i) => i.patientId === selectedPatientId);
  const pAba = abaPrograms.filter((p) => p.patientId === selectedPatientId);
  const pAbaSessions = abaSessions.filter((s) => s.patientId === selectedPatientId);
  const pMissions = missionLogs.filter((m) => m.patientId === selectedPatientId);
  const pScreenings = screenings.filter((s) => s.patientId === selectedPatientId);
  const pEvos = evolutions.filter((e) => e.patientId === selectedPatientId);

  const generateDraft = () => {
    if (!activePatient) return;
    const text = buildReportText({
      patient: activePatient,
      anamneses: pAnam,
      evaluations: pEval,
      interventions: pInt,
      abaPrograms: pAba,
      abaSessions: pAbaSessions,
      missionLogs: pMissions,
      screenings: pScreenings,
      evolutions: pEvos,
      professionalName,
      professionalSpecialty,
    });
    setEditingReportId(undefined);
    setTitle(`Parecer Técnico-Psicopedagógico — ${activePatient.name}`);
    setDate(new Date().toISOString().slice(0, 10));
    setStatus('draft');
    setContent(text);
    setFeedback(
      'Rascunho gerado com os dados reais do prontuário. Revise e edite antes de finalizar.'
    );
    setPreviewPrint(false);
  };

  const loadExistingReport = (rep: Evolution) => {
    setEditingReportId(rep.id);
    setTitle(rep.title);
    setDate(rep.date);
    setStatus(rep.status);
    setContent(rep.content);
    setFeedback(null);
    setPreviewPrint(false);
  };

  const handleSave = async (nextStatus: Evolution['status'] = status) => {
    if (!selectedPatientId || !title.trim() || !content.trim()) {
      setFeedback('Gere ou preencha o título e o texto do parecer antes de salvar.');
      return;
    }
    setSaving(true);
    setFeedback(null);
    try {
      const savedId = await saveEvolution(
        ownerUid,
        {
          patientId: selectedPatientId,
          type: 'report',
          title: title.trim(),
          date,
          content: content.trim(),
          status: nextStatus,
        },
        editingReportId
      );
      setEditingReportId(savedId);
      setStatus(nextStatus);
      await onRefresh();
      setFeedback(
        nextStatus === 'finalized'
          ? 'Parecer técnico finalizado e salvo no prontuário.'
          : 'Rascunho do parecer salvo no prontuário.'
      );
    } finally {
      setSaving(false);
    }
  };

  if (patients.length === 0) {
    return (
      <div className="module-workspace module-workspace--reports space-y-6 animate-soft-pop">
        <ModuleHeader
          theme="teal"
          icon={FileCheck2}
          eyebrow="Estúdio documental"
          title="Gerador de pareceres técnicos"
          description="Consolida automaticamente os registros reais do prontuário em 9 seções prontas para revisão e impressão."
        />
        <div className="bg-white border border-[#E2E8F0] rounded-2xl p-12 text-center shadow-xs">
          <div className="w-14 h-14 rounded-2xl bg-[#EBF8FB] border border-[#C6E8F0] text-[#0E7A9D] flex items-center justify-center mx-auto mb-3">
            <FileCheck2 className="w-7 h-7" />
          </div>
          <p className="text-sm text-[#475569]">
            Cadastre um paciente e preencha seus módulos para gerar pareceres técnico-psicopedagógicos.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="module-workspace module-workspace--reports space-y-6 animate-soft-pop">
      <ModuleHeader
        theme="teal"
        icon={FileCheck2}
        eyebrow="Estúdio documental"
        title="Gerador de pareceres técnicos"
        description="Monta automaticamente um rascunho de 9 seções a partir dos registros reais do prontuário, com revisão profissional e pré-visualização para PDF."
        actions={
          <button
            onClick={generateDraft}
            className="saluve-btn-tactile min-h-[44px] inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#0E7A9D] hover:bg-[#0B6380] text-white text-sm font-semibold whitespace-nowrap"
          >
            <FilePlus2 className="w-4 h-4" />
            Gerar rascunho com dados reais
          </button>
        }
        meta={
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[#475569] tabular-nums">
            <span>Anamneses: {pAnam.length}</span>
            <span aria-hidden="true">·</span>
            <span>Avaliações: {pEval.length}</span>
            <span aria-hidden="true">·</span>
            <span>Intervenções: {pInt.length}</span>
            <span aria-hidden="true">·</span>
            <span>
              ABA: {pAba.length} ({pAbaSessions.length} sessões)
            </span>
            <span aria-hidden="true">·</span>
            <span>Rastreamentos: {pScreenings.length}</span>
            <span aria-hidden="true">·</span>
            <span>Play: {pMissions.length}</span>
          </div>
        }
      />

      {/* Patient Picker & Saved Reports */}
      <div className="bg-white border border-[#E2E8F0] rounded-2xl p-4 sm:p-5 space-y-3 no-print shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center gap-3">
          <label className="text-xs font-semibold text-[#475569] shrink-0">Paciente:</label>
          <select
            value={selectedPatientId}
            onChange={(e) => {
              setSelectedPatientId(e.target.value);
              setEditingReportId(undefined);
              setContent('');
              setTitle('');
              setFeedback(null);
            }}
            className="saluve-input flex-1 px-3.5 py-2.5 text-sm"
          >
            {patients.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        </div>

        {patientReports.length > 0 && (
          <div className="pt-3 border-t border-[#F1F5F9] flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold text-[#64748B]">Pareceres salvos:</span>
            {patientReports.map((rep) => (
              <button
                key={rep.id}
                onClick={() => loadExistingReport(rep)}
                className={`px-3 py-1.5 rounded-xl border text-xs font-semibold transition-colors ${
                  editingReportId === rep.id
                    ? 'bg-[#0F172A] border-[#0F172A] text-white'
                    : 'border-[#E2E8F0] text-[#334155] bg-[#F8FAFC] hover:bg-white'
                }`}
              >
                <span className="font-mono tabular-nums">
                  {rep.date.split('-').reverse().join('/')}
                </span>
                {' · '}
                {rep.status === 'finalized'
                  ? 'Finalizado'
                  : rep.status === 'pending_review'
                    ? 'Em revisão'
                    : 'Rascunho'}
              </button>
            ))}
          </div>
        )}
      </div>

      {feedback && (
        <div className="px-4 py-3 rounded-xl bg-[#ECFDF5] border border-[#BBF7D0] text-sm font-medium text-[#158055] no-print">
          {feedback}
        </div>
      )}

      {/* Editor vs Editorial Printable Preview */}
      {!content ? (
        <div className="bg-white border border-[#E2E8F0] rounded-2xl p-12 text-center space-y-3 no-print shadow-xs">
          <div className="w-14 h-14 rounded-2xl bg-[#EBF8FB] border border-[#C6E8F0] text-[#0E7A9D] flex items-center justify-center mx-auto">
            <FileCheck2 className="w-7 h-7" />
          </div>
          <p className="font-display text-lg font-bold text-[#0F172A]">
            Pronto para compilar o parecer
          </p>
          <p className="text-sm text-[#475569] max-w-md mx-auto">
            Clique em <strong className="text-[#0E7A9D]">“Gerar rascunho com dados reais”</strong>{' '}
            para reunir automaticamente as informações registradas de {activePatient?.name}.
          </p>
        </div>
      ) : previewPrint ? (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2 no-print">
            <button
              onClick={() => setPreviewPrint(false)}
              className="min-h-[44px] px-4 py-2.5 rounded-xl border border-[#CBD5E1] bg-white text-xs font-semibold text-[#0F172A] hover:bg-[#F8FAFC]"
            >
              Voltar à edição
            </button>
            <button
              onClick={() => window.print()}
              className="saluve-btn-tactile min-h-[44px] inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#0F172A] hover:bg-[#1E293B] text-white text-xs font-semibold"
            >
              <Printer className="w-4 h-4" />
              Imprimir / Salvar PDF
            </button>
          </div>

          <article className="bg-white border border-[#E2E8F0] rounded-2xl p-8 sm:p-12 space-y-6 shadow-xs">
            <header className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 border-b border-[#E2E8F0] pb-6">
              <div>
                <p className="text-[11px] font-bold text-[#0E7A9D] uppercase tracking-wider">
                  Documento Técnico para Revisão Profissional
                </p>
                <h2 className="font-editorial text-2xl sm:text-3xl font-bold text-[#0F172A] mt-1.5 leading-tight">
                  {title}
                </h2>
                <p className="text-xs text-[#64748B] mt-2 tabular-nums font-mono">
                  Emissão: {date.split('-').reverse().join('/')} · Status:{' '}
                  {status === 'finalized'
                    ? 'Finalizado'
                    : status === 'pending_review'
                      ? 'Em revisão'
                      : 'Rascunho'}
                </p>
              </div>
              <div className="shrink-0">
                <SaluveLogo size="sm" />
              </div>
            </header>

            <div className="text-sm text-[#1E293B] whitespace-pre-wrap leading-relaxed">
              {content}
            </div>

            <footer className="pt-10 border-t border-[#E2E8F0] grid grid-cols-1 sm:grid-cols-2 gap-8 text-xs text-[#475569]">
              <div>
                <div className="border-t border-[#0F172A] pt-2.5 mt-8">
                  <p className="font-bold text-[#0F172A]">{professionalName}</p>
                  <p>{professionalSpecialty || 'Profissional responsável'}</p>
                </div>
              </div>
              <div className="flex items-end">
                <p>
                  Documento elaborado a partir de dados registrados no prontuário Saluve. Não
                  substitui avaliação diagnóstica multidisciplinar.
                </p>
              </div>
            </footer>
          </article>
        </div>
      ) : (
        <div className="bg-white border border-[#E2E8F0] rounded-2xl p-6 sm:p-8 space-y-5 no-print shadow-xs">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <label className="space-y-1.5 block md:col-span-2">
              <span className="text-xs font-semibold text-[#475569]">Título do parecer *</span>
              <input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="saluve-input w-full px-3.5 py-2.5 text-sm"
              />
            </label>
            <label className="space-y-1.5 block">
              <span className="text-xs font-semibold text-[#475569]">Data</span>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="saluve-input w-full px-3.5 py-2.5 text-sm font-mono tabular-nums"
              />
            </label>
            <label className="space-y-1.5 block">
              <span className="text-xs font-semibold text-[#475569]">Status</span>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as Evolution['status'])}
                className="saluve-input w-full px-3.5 py-2.5 text-sm"
              >
                <option value="draft">Rascunho</option>
                <option value="pending_review">Em revisão</option>
                <option value="finalized">Finalizado</option>
              </select>
            </label>
          </div>

          <label className="space-y-1.5 block">
            <div className="flex items-center justify-between text-xs text-[#475569]">
              <span className="font-semibold">
                Corpo do parecer (editável — 9 seções estruturadas)
              </span>
              <span className="tabular-nums font-mono text-[#64748B]">{content.length}/16000</span>
            </div>
            <textarea
              rows={20}
              maxLength={16000}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              className="saluve-input w-full px-4 py-3.5 text-sm leading-relaxed font-sans"
            />
          </label>

          <div className="flex flex-wrap items-center gap-3">
            <button
              onClick={() => handleSave(status)}
              disabled={saving}
              className="saluve-btn-tactile min-h-[44px] inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#0B74B8] hover:bg-[#09609A] text-white text-sm font-semibold disabled:opacity-50"
            >
              <Save className="w-4 h-4" />
              {saving ? 'Salvando…' : editingReportId ? 'Atualizar parecer' : 'Salvar rascunho'}
            </button>
            <button
              onClick={() => handleSave('finalized')}
              disabled={saving}
              className="saluve-btn-tactile min-h-[44px] inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#158055] hover:bg-[#116845] text-white text-sm font-semibold disabled:opacity-50"
            >
              <FileCheck2 className="w-4 h-4" />
              Finalizar parecer
            </button>
            <button
              onClick={() => setPreviewPrint(true)}
              className="min-h-[44px] inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-[#CBD5E1] bg-white text-sm font-semibold text-[#0F172A] hover:bg-[#F8FAFC]"
            >
              <Printer className="w-4 h-4 text-[#0E7A9D]" />
              Visualizar / PDF
            </button>
            <button
              onClick={generateDraft}
              className="min-h-[44px] inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-[#CBD5E1] bg-white text-xs font-semibold text-[#475569] hover:bg-[#F8FAFC]"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Recarregar dados
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
