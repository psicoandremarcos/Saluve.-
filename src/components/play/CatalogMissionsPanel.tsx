import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  BarChart3,
  CheckCircle2,
  Clock,
  Copy,
  Edit3,
  Filter,
  Globe,
  PauseCircle,
  Play,
  PlayCircle,
  Plus,
  RotateCcw,
  Sparkles,
  Star,
  Target,
  Trash2,
  X,
} from 'lucide-react';
import type {
  ActivityCategoryId,
  ActivityDifficulty,
  ActivityItem,
  ActivityResult,
  FoodKey,
  MissionAssignment,
  MissionAssignmentStatus,
  Patient,
  PetSpecies,
} from '../../types/saluve';
import {
  ACTIVITY_CATEGORIES,
  ACTIVITY_SEED_TEMPLATES,
  getCategoryDef,
} from '../../lib/activitiesCatalog';
import {
  assignActivityToPatient, ensureContinuousMissions, ensureSeedCatalog,
  deleteMissionAssignment,
  listActivities,
  listActivityResults,
  listMissionAssignments,
  updateMissionAssignment,
  updateMissionAssignmentStatus,
} from '../../lib/activitiesService';
import {
  buildPlayableFromAssignment,
  decodeMissionNotes,
  encodeMissionNotes,
  isLanguageMission,
  nextDifficultyLevel,
  PAIR_THEME_PRESETS,
  PERIODICITY_LABELS,
  type MemoryPairTheme,
  type MissionPeriodicity,
} from '../../lib/missionParams';
import {
  LANGUAGE_META,
  LANGUAGE_THEMES,
  type LanguageCode,
  type LanguageThemeId,
} from '../../lib/languagesCurriculum';
import { difficultyLabel, SPECIES_FRIENDLY_NAME } from '../../lib/activityGameEngine';
import { foxAudio } from '../../lib/foxAudio';
import { ActivityGameRunner } from './ActivityGameRunner';
import { LanguagesHub } from './LanguagesHub';

interface CatalogMissionsPanelProps {
  ownerUid: string;
  patient: Patient | null;
  petName: string;
  species: PetSpecies;
  mascotImage: string;
  isChildLocked?: boolean;
  onAwardReward?: (xpDelta: number, foodKey: FoodKey) => void;
}

interface SourceOption {
  key: string;
  activityId: string;
  title: string;
  category: ActivityCategoryId;
  skillArea: string;
  difficulty: ActivityDifficulty;
  ageRange: string;
  objective: string;
  group: 'saved' | 'seed' | 'lang';
  langCode?: LanguageCode;
  langThemeId?: LanguageThemeId;
}

function formatDatePt(ts: ActivityResult['createdAt'] | null | undefined): string {
  if (!ts || typeof ts.toDate !== 'function') return '—';
  try {
    return ts.toDate().toLocaleString('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return '—';
  }
}

function statusMeta(status: MissionAssignmentStatus): {
  label: string;
  bg: string;
  color: string;
} {
  if (status === 'completed') return { label: 'Concluída', bg: '#E4F8F5', color: '#155B52' };
  if (status === 'in_progress') return { label: 'Em andamento', bg: '#EFF6FF', color: '#1D4ED8' };
  if (status === 'paused') return { label: 'Pausada', bg: '#EEF4F2', color: '#5D7B7E' };
  return { label: 'Pendente', bg: '#FFF4E8', color: '#C2410C' };
}

export function CatalogMissionsPanel({
  ownerUid,
  patient,
  petName,
  species,
  mascotImage,
  isChildLocked = false,
  onAwardReward,
}: CatalogMissionsPanelProps) {
  const [viewMode, setViewMode] = useState<'child' | 'pro'>(isChildLocked ? 'child' : 'child');
  const effectiveMode: 'child' | 'pro' = isChildLocked ? 'child' : viewMode;

  const [activities, setActivities] = useState<ActivityItem[]>([]);
  const [assignments, setAssignments] = useState<MissionAssignment[]>([]);
  const [results, setResults] = useState<ActivityResult[]>([]);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  // Filters
  const [statusFilter, setStatusFilter] = useState<'all' | MissionAssignmentStatus>('all');
  const [categoryFilter, setCategoryFilter] = useState<'all' | ActivityCategoryId>('all');

  // Active runners
  const [playingGameAsg, setPlayingGameAsg] = useState<MissionAssignment | null>(null);
  const [playingLangAsg, setPlayingLangAsg] = useState<{
    asg: MissionAssignment;
    lang: LanguageCode;
    themeId: LanguageThemeId;
  } | null>(null);

  // Inline delete confirmation (never window.confirm)
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  // Builder modal (create or edit)
  const [modalOpen, setModalOpen] = useState(false);
  const [editingAsg, setEditingAsg] = useState<MissionAssignment | null>(null);
  const [saving, setSaving] = useState(false);

  const [sourceKey, setSourceKey] = useState('');
  const [formTitle, setFormTitle] = useState('');
  const [formDifficulty, setFormDifficulty] = useState<ActivityDifficulty>('facil');
  const [formAgeRange, setFormAgeRange] = useState('4 a 8 anos');
  const [formObjective, setFormObjective] = useState('');
  const [formPeriodicity, setFormPeriodicity] = useState<MissionPeriodicity>('semanal');
  const [formTargetTrials, setFormTargetTrials] = useState(3);
  const [formDueDate, setFormDueDate] = useState('');
  const [formPairTheme, setFormPairTheme] = useState<MemoryPairTheme>('padrao');
  const [formPairCount, setFormPairCount] = useState(3);
  const [formCustomItems, setFormCustomItems] = useState('');
  const [formUserNote, setFormUserNote] = useState('');

  const flash = useCallback((type: 'ok' | 'err', text: string) => {
    setFeedback({ type, text });
    window.setTimeout(() => {
      setFeedback((curr) => (curr?.text === text ? null : curr));
    }, 4500);
  }, []);

  const refresh = useCallback(async () => {
    if (!ownerUid) return;
    setLoading(true);
    try {
      const [acts, asgs, res] = await Promise.all([
        listActivities(ownerUid),
        patient ? listMissionAssignments(ownerUid, patient.id) : Promise.resolve([]),
        patient ? listActivityResults(ownerUid, patient.id) : Promise.resolve([]),
      ]);
      let allActs = acts; let allAsgs = asgs;

      try { const seeded = await ensureSeedCatalog(ownerUid, ACTIVITY_SEED_TEMPLATES, allActs); if (seeded > 0) allActs = await listActivities(ownerUid);

        const made = await ensureContinuousMissions({ ownerUid, patientId: patient!.id, activities: allActs, assignments: allAsgs, results: res.filter((r) => r.patientId === patient!.id) });

        if (made > 0) allAsgs = await listMissionAssignments(ownerUid, patient!.id); } catch { /* mantém dados já carregados */ }

      setActivities(allActs); setAssignments(allAsgs);
      setResults(res);
    } catch {
      flash('err', 'Não foi possível carregar as missões no momento. Tente novamente.');
    } finally {
      setLoading(false);
    }
  }, [ownerUid, patient, flash]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  useEffect(() => {
    if (isChildLocked) setViewMode('child');
  }, [isChildLocked]);

  // All selectable sources (saved catalog + 21 seed templates + 18 EN/ES language tracks)
  const sourceOptions = useMemo<SourceOption[]>(() => {
    const saved: SourceOption[] = activities
      .filter((a) => a.active !== false)
      .map((a) => ({
        key: `saved:${a.id}`,
        activityId: a.id,
        title: a.title,
        category: a.category,
        skillArea: a.skillArea,
        difficulty: a.difficulty,
        ageRange: a.ageRange || 'Livre',
        objective: a.objective || '',
        group: 'saved',
      }));

    const seeds: SourceOption[] = ACTIVITY_SEED_TEMPLATES.map((t) => ({
      key: `seed:${t.templateId}`,
      activityId: t.templateId,
      title: t.title,
      category: t.category,
      skillArea: t.skillArea,
      difficulty: t.difficulty,
      ageRange: t.ageRange,
      objective: t.objective,
      group: 'seed',
    }));

    const langs: SourceOption[] = [];
    (['en', 'es'] as LanguageCode[]).forEach((lang) => {
      const meta = LANGUAGE_META[lang];
      LANGUAGE_THEMES.forEach((theme) => {
        langs.push({
          key: `lang:${lang}:${theme.id}`,
          activityId: `lang_${lang}_${theme.id}`,
          title: `${meta.assistantTitle}: ${theme.label}`,
          category: 'linguagem_alfabetizacao',
          skillArea: `Idiomas (${meta.shortLabel}) · ${theme.label}`,
          difficulty: 'facil',
          ageRange: '4 a 10 anos',
          objective: theme.description,
          group: 'lang',
          langCode: lang,
          langThemeId: theme.id,
        });
      });
    });

    return [...saved, ...seeds, ...langs];
  }, [activities]);

  const selectedSource = useMemo(
    () => sourceOptions.find((s) => s.key === sourceKey) || sourceOptions[0],
    [sourceOptions, sourceKey]
  );

  const openCreateModal = () => {
    const def = sourceOptions[0];
    setEditingAsg(null);
    setSourceKey(def?.key || '');
    setFormTitle(def?.title || '');
    setFormDifficulty(def?.difficulty || 'facil');
    setFormAgeRange(def?.ageRange || '4 a 8 anos');
    setFormObjective(def?.objective || '');
    setFormPeriodicity('semanal');
    setFormTargetTrials(3);
    setFormDueDate('');
    setFormPairTheme('padrao');
    setFormPairCount(3);
    setFormCustomItems('');
    setFormUserNote('');
    setModalOpen(true);
  };

  const openEditModal = (asg: MissionAssignment) => {
    const params = decodeMissionNotes(asg.notes);
    const matchingSource = sourceOptions.find((s) => s.activityId === asg.activityId);
    setEditingAsg(asg);
    setSourceKey(matchingSource?.key || '');
    setFormTitle(asg.activityTitle);
    setFormDifficulty(asg.difficulty);
    setFormAgeRange(params.ageRange || matchingSource?.ageRange || 'Livre');
    setFormObjective(params.objective || matchingSource?.objective || '');
    setFormPeriodicity(params.periodicity || 'semanal');
    setFormTargetTrials(asg.targetTrials || 1);
    setFormDueDate(asg.dueDate || '');
    setFormPairTheme(params.pairTheme || 'padrao');
    setFormPairCount(params.pairCount || 3);
    setFormCustomItems((params.customItems || []).join(', '));
    setFormUserNote(params.userNote || '');
    setModalOpen(true);
  };

  const handleSelectSource = (key: string) => {
    setSourceKey(key);
    const opt = sourceOptions.find((s) => s.key === key);
    if (opt && !editingAsg) {
      setFormTitle(opt.title);
      setFormDifficulty(opt.difficulty);
      setFormAgeRange(opt.ageRange);
      setFormObjective(opt.objective);
    }
  };

  const handleSaveMission = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!patient) {
      flash('err', 'Selecione um paciente antes de criar uma missão.');
      return;
    }
    const cleanItems = formCustomItems
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, 8);

    const langInfo = editingAsg
      ? isLanguageMission(editingAsg)
      : selectedSource?.group === 'lang' && selectedSource.langCode && selectedSource.langThemeId
        ? { lang: selectedSource.langCode, themeId: selectedSource.langThemeId }
        : null;

    const encodedNotes = encodeMissionNotes({
      objective: formObjective,
      ageRange: formAgeRange,
      periodicity: formPeriodicity,
      pairTheme: langInfo ? 'padrao' : formPairTheme,
      pairCount: langInfo ? undefined : formPairCount,
      customItems: langInfo ? undefined : cleanItems,
      langCode: langInfo?.lang,
      langThemeId: langInfo?.themeId,
      userNote: formUserNote,
    });

    setSaving(true);
    try {
      if (editingAsg) {
        await updateMissionAssignment(editingAsg.id, {
          activityTitle: formTitle.trim() || editingAsg.activityTitle,
          difficulty: formDifficulty,
          dueDate: formDueDate.trim(),
          notes: encodedNotes,
          targetTrials: Math.max(1, Math.min(20, formTargetTrials)),
        });
        flash('ok', 'Missão atualizada com sucesso.');
      } else {
        if (!selectedSource) {
          flash('err', 'Escolha uma atividade base do catálogo.');
          setSaving(false);
          return;
        }
        await assignActivityToPatient(ownerUid, {
          patientId: patient.id,
          activityId: selectedSource.activityId,
          activityTitle: formTitle.trim() || selectedSource.title,
          category: selectedSource.category,
          skillArea: selectedSource.skillArea,
          difficulty: formDifficulty,
          dueDate: formDueDate.trim() || undefined,
          notes: encodedNotes,
          targetTrials: Math.max(1, Math.min(20, formTargetTrials)),
        });
        flash('ok', `Missão criada e associada a ${patient.name}.`);
      }
      setModalOpen(false);
      await refresh();
    } catch {
      flash('err', 'Não foi possível salvar a missão no Firestore.');
    } finally {
      setSaving(false);
    }
  };

  const handleTogglePause = async (asg: MissionAssignment) => {
    const nextStatus: MissionAssignmentStatus =
      asg.status === 'paused'
        ? (asg.completedCount || 0) > 0
          ? 'in_progress'
          : 'assigned'
        : 'paused';
    try {
      await updateMissionAssignmentStatus(asg.id, nextStatus);
      flash('ok', nextStatus === 'paused' ? 'Missão pausada.' : 'Missão retomada.');
      await refresh();
    } catch {
      flash('err', 'Não foi possível atualizar o status da missão.');
    }
  };

  const handleDuplicateNextLevel = async (asg: MissionAssignment) => {
    if (!patient) return;
    const nextDiff = nextDifficultyLevel(asg.difficulty);
    const params = decodeMissionNotes(asg.notes);
    try {
      await assignActivityToPatient(ownerUid, {
        patientId: patient.id,
        activityId: asg.activityId,
        activityTitle: `${asg.activityTitle} (${difficultyLabel(nextDiff)})`.slice(0, 120),
        category: asg.category,
        skillArea: asg.skillArea,
        difficulty: nextDiff,
        dueDate: asg.dueDate || undefined,
        notes: encodeMissionNotes({
          ...params,
          pairCount:
            params.pairCount && params.pairCount < 6 && nextDiff !== 'facil'
              ? params.pairCount + 1
              : params.pairCount,
        }),
        targetTrials: asg.targetTrials || 3,
      });
      flash('ok', `Missão duplicada no nível ${difficultyLabel(nextDiff)}.`);
      await refresh();
    } catch {
      flash('err', 'Não foi possível duplicar a missão.');
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteMissionAssignment(id);
      setConfirmDeleteId(null);
      flash('ok', 'Missão removida da lista do paciente.');
      await refresh();
    } catch {
      flash('err', 'Não foi possível remover a missão.');
    }
  };

  const handleLaunchMission = (asg: MissionAssignment) => {
    foxAudio.play('click');
    const langInfo = isLanguageMission(asg);
    if (langInfo) {
      setPlayingLangAsg({ asg, lang: langInfo.lang, themeId: langInfo.themeId });
    } else {
      setPlayingGameAsg(asg);
    }
  };

  // Real metrics per assignment derived strictly from activity_results
  const statsByAssignment = useMemo(() => {
    const map = new Map<
      string,
      { runs: number; bestScore: number; totalStars: number; lastRun: ActivityResult | null }
    >();
    assignments.forEach((asg) => {
      const matched = results.filter(
        (r) => r.assignmentId === asg.id || (!r.assignmentId && r.activityId === asg.activityId)
      );
      const bestScore = matched.reduce((m, r) => Math.max(m, r.score || 0), 0);
      const totalStars = matched.reduce((s, r) => s + (r.stars || 0), 0);
      map.set(asg.id, {
        runs: matched.length,
        bestScore,
        totalStars,
        lastRun: matched[0] || null,
      });
    });
    return map;
  }, [assignments, results]);

  // Real progress by category
  const progressByCategory = useMemo(() => {
    return ACTIVITY_CATEGORIES.map((cat) => {
      const catAsgs = assignments.filter((a) => a.category === cat.id);
      const catRes = results.filter((r) => r.category === cat.id);
      const doneCount = catAsgs.filter((a) => a.status === 'completed').length;
      const avgScore =
        catRes.length > 0
          ? Math.round(catRes.reduce((s, r) => s + (r.score || 0), 0) / catRes.length)
          : 0;
      const stars = catRes.reduce((s, r) => s + (r.stars || 0), 0);
      return { cat, assigned: catAsgs.length, doneCount, runs: catRes.length, avgScore, stars };
    }).filter((row) => row.assigned > 0 || row.runs > 0);
  }, [assignments, results]);

  // Filtered missions
  const visibleAssignments = useMemo(() => {
    return assignments.filter((a) => {
      if (effectiveMode === 'child' && a.status === 'paused') return false;
      if (statusFilter !== 'all' && a.status !== statusFilter) return false;
      if (categoryFilter !== 'all' && a.category !== categoryFilter) return false;
      return true;
    });
  }, [assignments, effectiveMode, statusFilter, categoryFilter]);

  const counts = useMemo(
    () => ({
      pending: assignments.filter((a) => a.status === 'assigned').length,
      inProgress: assignments.filter((a) => a.status === 'in_progress').length,
      completed: assignments.filter((a) => a.status === 'completed').length,
    }),
    [assignments]
  );

  // Active Game Runner overlay (Etapa 4 engine with mission params)
  if (playingGameAsg) {
    const playable = buildPlayableFromAssignment(playingGameAsg, activities);
    return (
      <ActivityGameRunner
        ownerUid={ownerUid}
        patient={patient}
        activity={playable}
        assignment={playingGameAsg}
        petName={petName}
        species={species}
        mascotImage={mascotImage}
        onAwardReward={onAwardReward}
        onResultSaved={() => {
          void refresh();
        }}
        onClose={() => {
          setPlayingGameAsg(null);
          void refresh();
        }}
      />
    );
  }

  // Active Language Runner overlay (Etapa 5 engine launched directly from mission)
  if (playingLangAsg) {
    return (
      <LanguagesHub
        ownerUid={ownerUid}
        patient={patient}
        petName={petName}
        species={species}
        mascotImage={mascotImage}
        initialLang={playingLangAsg.lang}
        initialThemeId={playingLangAsg.themeId}
        initialDifficulty={playingLangAsg.asg.difficulty}
        assignment={playingLangAsg.asg}
        onAwardReward={onAwardReward}
        onMissionUpdated={() => {
          void refresh();
        }}
        onExit={() => {
          setPlayingLangAsg(null);
          void refresh();
        }}
      />
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="rounded-3xl bg-[#123F46] text-white p-5 sm:p-6 shadow-sm flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#21B8A8]">
            <Target className="w-4 h-4" />
            <span>Trilha personalizada por paciente</span>
          </div>
          <h2 className="font-display text-xl sm:text-2xl font-bold">
            Missões do catálogo{patient ? ` — ${patient.name}` : ''}
          </h2>
          <p className="text-xs sm:text-sm text-white/80 max-w-2xl">
            Atividades e trilhas de idiomas transformadas em missões com parâmetros, dificuldade e
            acompanhamento real em <span className="font-semibold">mission_assignments</span> e{' '}
            <span className="font-semibold">activity_results</span>.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {!isChildLocked && (
            <div className="inline-flex p-1 bg-black/20 rounded-2xl">
              <button
                type="button"
                onClick={() => setViewMode('child')}
                className={`min-h-[36px] px-3.5 py-1.5 rounded-xl text-xs font-bold cursor-pointer ${
                  effectiveMode === 'child' ? 'bg-white text-[#123F46]' : 'text-white/85'
                }`}
              >
                Visão criança
              </button>
              <button
                type="button"
                onClick={() => setViewMode('pro')}
                className={`min-h-[36px] px-3.5 py-1.5 rounded-xl text-xs font-bold cursor-pointer ${
                  effectiveMode === 'pro' ? 'bg-white text-[#123F46]' : 'text-white/85'
                }`}
              >
                Visão profissional
              </button>
            </div>
          )}

          {effectiveMode === 'pro' && patient && (
            <button
              type="button"
              onClick={openCreateModal}
              className="min-h-[40px] inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#21B8A8] hover:bg-[#1BA596] text-white text-xs font-bold shadow-sm cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Nova missão</span>
            </button>
          )}
        </div>
      </div>

      {/* Feedback Banner */}
      {feedback && (
        <div
          className={`px-4 py-3 rounded-2xl text-xs sm:text-sm font-semibold border flex items-center justify-between gap-3 ${
            feedback.type === 'ok'
              ? 'bg-[#E4F8F5] border-[#21B8A8] text-[#155B52]'
              : 'bg-[#FFF0EB] border-[#FF6F61] text-[#9A3412]'
          }`}
        >
          <span>{feedback.text}</span>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            aria-label="Fechar aviso"
            className="cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {!patient && (
        <div className="bg-white border border-[#CFE0DC] rounded-3xl p-8 text-center text-sm text-[#385558]">
          Selecione um paciente no topo da tela para visualizar ou criar missões do catálogo.
        </div>
      )}

      {/* Mascot Presentation Banner (Child View) */}
      {patient && effectiveMode === 'child' && (
        <div className="bg-white border border-[#CFE0DC] rounded-3xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center gap-4">
          <img
            src={mascotImage}
            alt={`${petName} (${SPECIES_FRIENDLY_NAME[species]})`}
            className="w-16 h-16 sm:w-20 sm:h-20 object-contain rounded-2xl border border-[#CFE0DC] bg-[#F7FBFA] p-1.5 shrink-0"
          />
          <div className="flex-1 space-y-1">
            <p className="text-xs font-bold uppercase tracking-wider text-[#21B8A8]">
              {petName} te acompanha em cada missão
            </p>
            <p className="text-sm font-semibold text-[#123F46]">
              {assignments.filter((a) => a.status !== 'paused').length === 0
                ? 'Ainda não há missões preparadas para hoje. Quando uma missão aparecer aqui, vamos jogar juntos!'
                : `Você tem ${counts.pending} pendente(s), ${counts.inProgress} em andamento e ${counts.completed} concluída(s). Escolha uma para brincar — você pode repetir quantas vezes quiser!`}
            </p>
          </div>
          <div className="flex items-center gap-3 text-xs font-bold text-[#385558] shrink-0">
            <span className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#FFF6D6] text-[#92400E]">
              <Star className="w-3.5 h-3.5 fill-[#FFD34E] text-[#D97706]" />
              {results.reduce((s, r) => s + (r.stars || 0), 0)}
            </span>
          </div>
        </div>
      )}

      {/* Filters */}
      {patient && (
        <div className="bg-white border border-[#CFE0DC] rounded-2xl p-4 flex flex-col md:flex-row md:items-center md:justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            <Filter className="w-4 h-4 text-[#5D7B7E] mr-1" />
            {(
              [
                { id: 'all', label: 'Todas' },
                { id: 'assigned', label: `Pendentes (${counts.pending})` },
                { id: 'in_progress', label: `Em andamento (${counts.inProgress})` },
                { id: 'completed', label: `Concluídas (${counts.completed})` },
                ...(effectiveMode === 'pro' ? [{ id: 'paused', label: 'Pausadas' }] : []),
              ] as { id: 'all' | MissionAssignmentStatus; label: string }[]
            ).map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setStatusFilter(f.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer ${
                  statusFilter === f.id
                    ? 'bg-[#123F46] text-white'
                    : 'bg-[#EEF4F2] text-[#385558] hover:bg-[#DFE9E6]'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value as 'all' | ActivityCategoryId)}
            aria-label="Filtrar por categoria"
            className="min-h-[38px] px-3 py-1.5 rounded-xl border border-[#CFE0DC] bg-[#F7FBFA] text-xs font-bold text-[#123F46]"
          >
            <option value="all">Todas as habilidades</option>
            {ACTIVITY_CATEGORIES.map((c) => (
              <option key={c.id} value={c.id}>
                {c.label}
              </option>
            ))}
          </select>
        </div>
      )}

      {/* Missions Grid */}
      {patient && (
        loading ? (
          <div className="bg-white border border-[#CFE0DC] rounded-3xl p-8 text-center text-sm text-[#5D7B7E]">
            Carregando missões do catálogo...
          </div>
        ) : visibleAssignments.length === 0 ? (
          <div className="bg-white border border-[#CFE0DC] rounded-3xl p-8 text-center space-y-3">
            <p className="text-sm font-semibold text-[#123F46]">
              Nenhuma missão encontrada com os filtros atuais.
            </p>
            <p className="text-xs text-[#5D7B7E]">
              {effectiveMode === 'pro'
                ? 'Clique em "Nova missão" para selecionar uma atividade do catálogo ou uma trilha de idiomas e associar a este paciente.'
                : 'Peça ao profissional para associar missões na visão profissional.'}
            </p>
            {effectiveMode === 'pro' && (
              <button
                type="button"
                onClick={openCreateModal}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#21B8A8] text-white text-xs font-bold cursor-pointer"
              >
                <Plus className="w-4 h-4" /> Criar primeira missão
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {visibleAssignments.map((asg) => {
              const cat = getCategoryDef(asg.category);
              const params = decodeMissionNotes(asg.notes);
              const st = statusMeta(asg.status);
              const langInfo = isLanguageMission(asg);
              const stat = statsByAssignment.get(asg.id) || {
                runs: 0,
                bestScore: 0,
                totalStars: 0,
                lastRun: null,
              };
              const goal = Math.max(1, asg.targetTrials || 1);
              const done = asg.completedCount || 0;
              const pct = Math.min(100, Math.round((done / goal) * 100));

              return (
                <div
                  key={asg.id}
                  className="bg-white border border-[#CFE0DC] rounded-3xl p-5 flex flex-col justify-between gap-4 hover:shadow-md transition-all"
                >
                  <div className="space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span
                        className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg text-[11px] font-bold"
                        style={{ backgroundColor: cat.bg, color: cat.color }}
                      >
                        {langInfo && <Globe className="w-3 h-3" />}
                        {cat.shortLabel}
                      </span>
                      <span
                        className="px-2.5 py-0.5 rounded-lg text-[11px] font-bold"
                        style={{ backgroundColor: st.bg, color: st.color }}
                      >
                        {st.label}
                      </span>
                    </div>

                    <div>
                      <h3 className="font-display text-base font-bold text-[#123F46] leading-snug">
                        {asg.activityTitle}
                      </h3>
                      <p className="text-[11px] font-semibold text-[#5D7B7E] mt-0.5">
                        {asg.skillArea} · {difficultyLabel(asg.difficulty)}
                        {params.ageRange ? ` · ${params.ageRange}` : ''}
                      </p>
                    </div>

                    {params.objective && (
                      <p className="text-xs text-[#385558] line-clamp-2">{params.objective}</p>
                    )}

                    {/* Parameters summary tags */}
                    <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-bold text-[#385558]">
                      {params.periodicity && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#EEF4F2]">
                          <Clock className="w-3 h-3" />
                          {PERIODICITY_LABELS[params.periodicity]}
                        </span>
                      )}
                      {params.pairTheme && params.pairTheme !== 'padrao' && (
                        <span className="px-2 py-0.5 rounded-md bg-[#F4F0FF] text-[#6D28D9] capitalize">
                          Tema: {params.pairTheme}
                        </span>
                      )}
                      {params.pairCount && (
                        <span className="px-2 py-0.5 rounded-md bg-[#EFF6FF] text-[#1D4ED8]">
                          {params.pairCount} itens/pares
                        </span>
                      )}
                      {params.customItems && params.customItems.length > 0 && (
                        <span className="px-2 py-0.5 rounded-md bg-[#FFF4E8] text-[#C2410C]">
                          {params.customItems.length} personalizados
                        </span>
                      )}
                      {asg.dueDate && (
                        <span className="px-2 py-0.5 rounded-md bg-[#EEF4F2]">
                          Prazo: {asg.dueDate}
                        </span>
                      )}
                    </div>

                    {/* Progress bar */}
                    <div className="space-y-1">
                      <div className="flex items-center justify-between text-[11px] font-bold text-[#385558] tabular-nums">
                        <span>
                          Progresso: {done}/{goal}
                        </span>
                        <span>{pct}%</span>
                      </div>
                      <div className="h-2 rounded-full bg-[#E3ECE9] overflow-hidden">
                        <div
                          className="h-full rounded-full transition-all"
                          style={{
                            width: `${pct}%`,
                            backgroundColor: asg.status === 'completed' ? '#21B8A8' : cat.color,
                          }}
                        />
                      </div>
                    </div>

                    {/* Real metrics summary */}
                    <div className="flex items-center justify-between text-[11px] font-bold text-[#5D7B7E] tabular-nums">
                      <span>{stat.runs} execuções</span>
                      <span>Melhor: {stat.runs > 0 ? `${stat.bestScore}%` : '—'}</span>
                      <span className="inline-flex items-center gap-0.5 text-[#D97706]">
                        <Star className="w-3 h-3 fill-[#FFD34E] text-[#D97706]" />
                        {stat.totalStars}
                      </span>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="space-y-2 pt-2 border-t border-[#E3ECE9]">
                    <button
                      type="button"
                      disabled={asg.status === 'paused' && effectiveMode === 'child'}
                      onClick={() => handleLaunchMission(asg)}
                      className="min-h-[42px] w-full inline-flex items-center justify-center gap-1.5 rounded-xl text-white text-xs font-bold shadow-sm cursor-pointer disabled:opacity-50"
                      style={{
                        backgroundColor: langInfo
                          ? LANGUAGE_META[langInfo.lang].accent
                          : cat.color,
                      }}
                    >
                      {asg.status === 'completed' ? (
                        <>
                          <RotateCcw className="w-3.5 h-3.5" />
                          <span>Repetir missão</span>
                        </>
                      ) : (
                        <>
                          <Play className="w-3.5 h-3.5 fill-current" />
                          <span>Jogar missão</span>
                        </>
                      )}
                    </button>

                    {effectiveMode === 'pro' && (
                      <div className="flex flex-wrap items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => openEditModal(asg)}
                          aria-label={`Editar missão ${asg.activityTitle}`}
                          className="flex-1 min-h-[34px] inline-flex items-center justify-center gap-1 px-2 py-1 rounded-lg bg-[#EEF4F2] hover:bg-[#DFE9E6] text-[#123F46] text-[11px] font-bold cursor-pointer"
                        >
                          <Edit3 className="w-3 h-3" /> Editar
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleTogglePause(asg)}
                          aria-label={asg.status === 'paused' ? 'Retomar missão' : 'Pausar missão'}
                          className="flex-1 min-h-[34px] inline-flex items-center justify-center gap-1 px-2 py-1 rounded-lg bg-[#EEF4F2] hover:bg-[#DFE9E6] text-[#123F46] text-[11px] font-bold cursor-pointer"
                        >
                          {asg.status === 'paused' ? (
                            <>
                              <PlayCircle className="w-3 h-3" /> Retomar
                            </>
                          ) : (
                            <>
                              <PauseCircle className="w-3 h-3" /> Pausar
                            </>
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleDuplicateNextLevel(asg)}
                          title="Duplicar no próximo nível de dificuldade"
                          aria-label={`Duplicar ${asg.activityTitle} em nova dificuldade`}
                          className="min-h-[34px] inline-flex items-center justify-center gap-1 px-2 py-1 rounded-lg bg-[#EFF6FF] hover:bg-[#DBEAFE] text-[#1D4ED8] text-[11px] font-bold cursor-pointer"
                        >
                          <Copy className="w-3 h-3" /> +Nível
                        </button>

                        {confirmDeleteId === asg.id ? (
                          <div className="w-full flex items-center gap-1.5 pt-1">
                            <button
                              type="button"
                              onClick={() => void handleDelete(asg.id)}
                              className="flex-1 min-h-[32px] rounded-lg bg-[#FF6F61] text-white text-[11px] font-bold cursor-pointer"
                            >
                              Confirmar remoção
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="min-h-[32px] px-3 rounded-lg bg-[#EEF4F2] text-[#385558] text-[11px] font-bold cursor-pointer"
                            >
                              Cancelar
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(asg.id)}
                            aria-label={`Remover missão ${asg.activityTitle}`}
                            className="min-h-[34px] px-2 rounded-lg bg-[#FFF0EB] hover:bg-[#FFE0D6] text-[#C2410C] text-[11px] font-bold cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )
      )}

      {/* Professional-only Progress by Category & Real History */}
      {patient && effectiveMode === 'pro' && (
        <div className="space-y-6">
          {/* Progress by skill/category */}
          <div className="bg-white border border-[#CFE0DC] rounded-3xl p-5 sm:p-6 space-y-4">
            <div className="flex items-center gap-2">
              <BarChart3 className="w-5 h-5 text-[#21B8A8]" />
              <h3 className="font-display text-lg font-bold text-[#123F46]">
                Progresso por categoria e habilidade
              </h3>
            </div>
            {progressByCategory.length === 0 ? (
              <p className="text-xs text-[#5D7B7E]">
                Ainda não há missões ou execuções registradas para consolidar o progresso por
                habilidade.
              </p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {progressByCategory.map((row) => {
                  const pct =
                    row.assigned > 0
                      ? Math.round((row.doneCount / row.assigned) * 100)
                      : row.runs > 0
                        ? row.avgScore
                        : 0;
                  return (
                    <div
                      key={row.cat.id}
                      className="rounded-2xl border border-[#E3ECE9] p-3.5 space-y-2"
                    >
                      <div className="flex items-center justify-between gap-2 text-xs font-bold">
                        <span style={{ color: row.cat.color }}>{row.cat.label}</span>
                        <span className="text-[#385558] tabular-nums">
                          {row.doneCount}/{row.assigned} missões · média {row.avgScore}%
                        </span>
                      </div>
                      <div className="h-2 rounded-full bg-[#E3ECE9] overflow-hidden">
                        <div
                          className="h-full rounded-full"
                          style={{ width: `${pct}%`, backgroundColor: row.cat.color }}
                        />
                      </div>
                      <div className="flex items-center justify-between text-[11px] text-[#5D7B7E] tabular-nums">
                        <span>{row.runs} execuções registradas</span>
                        <span className="inline-flex items-center gap-0.5 text-[#D97706] font-bold">
                          <Star className="w-3 h-3 fill-[#FFD34E] text-[#D97706]" />
                          {row.stars} estrelas
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Real results history */}
          <div className="bg-white border border-[#CFE0DC] rounded-3xl p-5 sm:p-6 space-y-4">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-5 h-5 text-[#21B8A8]" />
              <h3 className="font-display text-lg font-bold text-[#123F46]">
                Histórico real de resultados ({results.length})
              </h3>
            </div>
            {results.length === 0 ? (
              <p className="text-xs text-[#5D7B7E] py-4 text-center">
                Nenhuma execução gravada ainda em activity_results para este paciente.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse min-w-[720px]">
                  <thead>
                    <tr className="border-b border-[#CFE0DC] text-xs font-bold text-[#385558]">
                      <th className="py-2.5 pr-3">Data</th>
                      <th className="py-2.5 px-3">Missão / Atividade</th>
                      <th className="py-2.5 px-3">Categoria</th>
                      <th className="py-2.5 px-3 text-right">Pontuação</th>
                      <th className="py-2.5 px-3 text-right">Tentativas</th>
                      <th className="py-2.5 px-3">Ajuda</th>
                      <th className="py-2.5 px-3 text-right">Duração</th>
                      <th className="py-2.5 pl-3 text-right">Estrelas</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E3ECE9] text-xs tabular-nums">
                    {results.map((r) => {
                      const cat = getCategoryDef(r.category);
                      return (
                        <tr key={r.id} className="hover:bg-[#F7FBFA]">
                          <td className="py-2.5 pr-3 text-[#5D7B7E] whitespace-nowrap">
                            {formatDatePt(r.createdAt)}
                          </td>
                          <td className="py-2.5 px-3 font-bold text-[#123F46]">
                            {r.activityTitle}
                          </td>
                          <td className="py-2.5 px-3">
                            <span
                              className="px-2 py-0.5 rounded-md font-bold text-[10px]"
                              style={{ backgroundColor: cat.bg, color: cat.color }}
                            >
                              {cat.shortLabel}
                            </span>
                          </td>
                          <td className="py-2.5 px-3 text-right font-bold text-[#155B52]">
                            {r.score}%
                          </td>
                          <td className="py-2.5 px-3 text-right">{r.attempts}</td>
                          <td className="py-2.5 px-3 text-[#385558]">{r.promptLevel}</td>
                          <td className="py-2.5 px-3 text-right text-[#5D7B7E]">
                            {r.durationSec}s
                          </td>
                          <td className="py-2.5 pl-3 text-right font-bold text-[#D97706]">
                            {r.stars}/3
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Mission Builder Modal (Create / Edit with Parameters) */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4 overflow-y-auto"
          role="dialog"
          aria-modal="true"
          aria-label={editingAsg ? 'Editar missão' : 'Nova missão'}
        >
          <form
            onSubmit={handleSaveMission}
            className="bg-white rounded-3xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto p-6 space-y-5"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-[#21B8A8]">
                  <Sparkles className="w-3.5 h-3.5" /> Construtor parametrizado
                </span>
                <h3 className="font-display text-xl font-bold text-[#123F46] mt-0.5">
                  {editingAsg ? 'Editar missão do paciente' : 'Nova missão do catálogo'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label="Fechar modal"
                className="w-9 h-9 rounded-xl bg-[#EEF4F2] flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4 text-[#123F46]" />
              </button>
            </div>

            {!editingAsg && (
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-[#123F46]">
                  Atividade base (catálogo, sementes ou idiomas)
                </label>
                <select
                  value={sourceKey}
                  onChange={(e) => handleSelectSource(e.target.value)}
                  className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-[#CFE0DC] bg-[#F7FBFA] text-xs font-semibold text-[#123F46]"
                >
                  {sourceOptions.some((s) => s.group === 'saved') && (
                    <optgroup label="Atividades salvas no catálogo">
                      {sourceOptions
                        .filter((s) => s.group === 'saved')
                        .map((s) => (
                          <option key={s.key} value={s.key}>
                            {s.title} ({getCategoryDef(s.category).shortLabel})
                          </option>
                        ))}
                    </optgroup>
                  )}
                  <optgroup label="Atividades-semente do catálogo">
                    {sourceOptions
                      .filter((s) => s.group === 'seed')
                      .map((s) => (
                        <option key={s.key} value={s.key}>
                          {s.title} ({getCategoryDef(s.category).shortLabel})
                        </option>
                      ))}
                  </optgroup>
                  <optgroup label="Idiomas (Inglês e Espanhol)">
                    {sourceOptions
                      .filter((s) => s.group === 'lang')
                      .map((s) => (
                        <option key={s.key} value={s.key}>
                          {s.title}
                        </option>
                      ))}
                  </optgroup>
                </select>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2 space-y-1">
                <label className="text-xs font-bold text-[#123F46]">Título da missão</label>
                <input
                  type="text"
                  required
                  maxLength={120}
                  value={formTitle}
                  onChange={(e) => setFormTitle(e.target.value)}
                  placeholder="Ex.: Memória com 3 pares de frutas"
                  className="w-full min-h-[40px] px-3 py-2 rounded-xl border border-[#CFE0DC] text-sm text-[#123F46]"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-[#123F46]">Dificuldade</label>
                <select
                  value={formDifficulty}
                  onChange={(e) => setFormDifficulty(e.target.value as ActivityDifficulty)}
                  className="w-full min-h-[40px] px-3 py-2 rounded-xl border border-[#CFE0DC] text-xs font-semibold text-[#123F46]"
                >
                  <option value="facil">Fácil</option>
                  <option value="medio">Médio</option>
                  <option value="desafiador">Desafiador</option>
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-[#123F46]">
                  Idade / faixa de desenvolvimento
                </label>
                <input
                  type="text"
                  maxLength={24}
                  value={formAgeRange}
                  onChange={(e) => setFormAgeRange(e.target.value)}
                  placeholder="Ex.: 4 a 6 anos"
                  className="w-full min-h-[40px] px-3 py-2 rounded-xl border border-[#CFE0DC] text-xs text-[#123F46]"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-[#123F46]">Repetições (meta)</label>
                <input
                  type="number"
                  min={1}
                  max={20}
                  value={formTargetTrials}
                  onChange={(e) => setFormTargetTrials(Number(e.target.value) || 1)}
                  className="w-full min-h-[40px] px-3 py-2 rounded-xl border border-[#CFE0DC] text-xs text-[#123F46]"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-[#123F46]">Periodicidade</label>
                <select
                  value={formPeriodicity}
                  onChange={(e) => setFormPeriodicity(e.target.value as MissionPeriodicity)}
                  className="w-full min-h-[40px] px-3 py-2 rounded-xl border border-[#CFE0DC] text-xs font-semibold text-[#123F46]"
                >
                  {(Object.keys(PERIODICITY_LABELS) as MissionPeriodicity[]).map((p) => (
                    <option key={p} value={p}>
                      {PERIODICITY_LABELS[p]}
                    </option>
                  ))}
                </select>
              </div>

              <div className="sm:col-span-2 space-y-1">
                <label className="text-xs font-bold text-[#123F46]">Objetivo da missão</label>
                <input
                  type="text"
                  maxLength={120}
                  value={formObjective}
                  onChange={(e) => setFormObjective(e.target.value)}
                  placeholder="Ex.: Reconhecer pares visuais com atenção sustentada"
                  className="w-full min-h-[40px] px-3 py-2 rounded-xl border border-[#CFE0DC] text-xs text-[#123F46]"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-[#123F46]">Prazo opcional</label>
                <input
                  type="date"
                  value={formDueDate}
                  onChange={(e) => setFormDueDate(e.target.value)}
                  className="w-full min-h-[40px] px-3 py-2 rounded-xl border border-[#CFE0DC] text-xs text-[#123F46]"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-[#123F46]">Observação curta</label>
                <input
                  type="text"
                  maxLength={120}
                  value={formUserNote}
                  onChange={(e) => setFormUserNote(e.target.value)}
                  placeholder="Ex.: Incentivar nomear em voz alta"
                  className="w-full min-h-[40px] px-3 py-2 rounded-xl border border-[#CFE0DC] text-xs text-[#123F46]"
                />
              </div>
            </div>

            {/* Game Variation Parameters (non-language missions) */}
            {!(editingAsg ? isLanguageMission(editingAsg) : selectedSource?.group === 'lang') && (
              <div className="rounded-2xl bg-[#F2FBF9] border border-[#21B8A8]/35 p-4 space-y-3">
                <p className="text-xs font-bold text-[#123F46]">
                  Parâmetros de variação (aplicados automaticamente ao executar o jogo)
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="text-[11px] font-bold text-[#385558]">
                      Tema de itens / pares
                    </label>
                    <select
                      value={formPairTheme}
                      onChange={(e) => setFormPairTheme(e.target.value as MemoryPairTheme)}
                      className="w-full min-h-[38px] px-3 py-1.5 rounded-xl border border-[#CFE0DC] bg-white text-xs font-semibold text-[#123F46]"
                    >
                      <option value="padrao">Padrão da atividade</option>
                      <option value="animais">Animais</option>
                      <option value="frutas">Frutas</option>
                      <option value="formas">Formas geométricas</option>
                      <option value="natureza">Natureza</option>
                    </select>
                  </div>
                  <div className="space-y-1">
                    <label className="text-[11px] font-bold text-[#385558]">
                      Quantidade de pares / itens (2 a 6)
                    </label>
                    <input
                      type="number"
                      min={2}
                      max={6}
                      value={formPairCount}
                      onChange={(e) =>
                        setFormPairCount(Math.max(2, Math.min(6, Number(e.target.value) || 2)))
                      }
                      className="w-full min-h-[38px] px-3 py-1.5 rounded-xl border border-[#CFE0DC] bg-white text-xs text-[#123F46]"
                    />
                  </div>
                </div>
                {formPairTheme !== 'padrao' && (
                  <p className="text-[11px] text-[#155B52]">
                    Prévia: {PAIR_THEME_PRESETS[formPairTheme].slice(0, formPairCount).join(', ')}
                  </p>
                )}
                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-[#385558]">
                    Itens personalizados (opcional, separados por vírgula — substitui o tema)
                  </label>
                  <input
                    type="text"
                    value={formCustomItems}
                    onChange={(e) => setFormCustomItems(e.target.value)}
                    placeholder="Ex.: Bola, Casa, Sol, Árvore"
                    className="w-full min-h-[38px] px-3 py-1.5 rounded-xl border border-[#CFE0DC] bg-white text-xs text-[#123F46]"
                  />
                </div>
              </div>
            )}

            <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-[#E3ECE9]">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="min-h-[40px] px-4 py-2 rounded-xl border border-[#CFE0DC] text-xs font-bold text-[#385558] cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={saving}
                className="min-h-[40px] px-5 py-2 rounded-xl bg-[#123F46] hover:bg-[#1A535C] text-white text-xs font-bold cursor-pointer disabled:opacity-60"
              >
                {saving ? 'Salvando...' : editingAsg ? 'Salvar alterações' : 'Criar missão'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
