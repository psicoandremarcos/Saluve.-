import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  BarChart3,
  BookOpen,
  Check,
  CheckCircle2,
  ClipboardList,
  Edit3,
  Layers,
  Play,
  Plus,
  Power,
  RefreshCw,
  Search,
  Sparkles,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import type {
  ActivityCategoryId,
  ActivityContent,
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
  fromSavedActivity,
  fromSeedTemplate,
  GAME_KIND_META,
  resolveGameKind,
  type PlayableActivity,
} from '../../lib/activityGameEngine';
import { ActivityGameRunner } from './ActivityGameRunner';
import {
  ACTIVITY_CATEGORIES,
  ACTIVITY_SEED_TEMPLATES,
  AGE_RANGE_OPTIONS,
  DIFFICULTY_META,
  getCategoryDef,
  type ActivitySeedTemplate,
} from '../../lib/activitiesCatalog';
import {
  assignActivityToPatient,
  createActivity,
  deleteMissionAssignment,
  listActivities, ensureSeedCatalog,
  listActivityResults,
  listMissionAssignments,
  setActivityActive,
  updateActivity,
  updateMissionAssignmentStatus,
  type ActivityInput,
} from '../../lib/activitiesService';

interface ActivityCatalogPanelProps {
  ownerUid: string;
  patient: Patient | null;
  petName?: string;
  species?: PetSpecies;
  mascotImage?: string;
  onAwardReward?: (xpDelta: number, foodKey: FoodKey) => void;
}

type CatalogSubView = 'catalog' | 'assignments' | 'results' | 'progress';

const ASSIGNMENT_STATUS_META: Record<
  MissionAssignmentStatus,
  { label: string; color: string; bg: string }
> = {
  assigned: { label: 'Atribuída', color: '#155B52', bg: '#E4F8F5' },
  in_progress: { label: 'Em andamento', color: '#1D4ED8', bg: '#EFF6FF' },
  completed: { label: 'Concluída', color: '#3F6212', bg: '#F4FCE3' },
  paused: { label: 'Pausada', color: '#8A530C', bg: '#FFF6D6' },
};

const FORMAT_LABELS: Record<ActivityContent['format'], string> = {
  choice: 'Múltipla escolha',
  pair: 'Associação / pares',
  sequence: 'Sequência',
  build: 'Montagem',
  guided: 'Guiada',
};

const FOOD_OPTIONS: { value: FoodKey; label: string }[] = [
  { value: 'apple', label: 'Maçã' },
  { value: 'banana', label: 'Banana' },
  { value: 'carrot', label: 'Cenoura' },
  { value: 'melon', label: 'Melancia' },
  { value: 'strawberry', label: 'Morango' },
  { value: 'seed', label: 'Semente' },
];

interface FormState {
  id: string | null;
  title: string;
  category: ActivityCategoryId;
  skillArea: string;
  difficulty: ActivityDifficulty;
  ageRange: string;
  theme: string;
  objective: string;
  instructions: string;
  format: ActivityContent['format'];
  prompt: string;
  itemsText: string;
  answer: string;
  rewardCoins: number;
  rewardFood: FoodKey;
  lowStimulus: boolean;
  reduceSounds: boolean;
  visualSupport: boolean;
  shortInstructions: boolean;
  conditionsText: string;
  notes: string;
}

function emptyForm(category: ActivityCategoryId = 'linguagem_alfabetizacao'): FormState {
  const catDef = getCategoryDef(category);
  return {
    id: null,
    title: '',
    category,
    skillArea: catDef.subareas[0] || 'Geral',
    difficulty: 'facil',
    ageRange: '6-8 anos',
    theme: 'Sala',
    objective: '',
    instructions: '',
    format: 'choice',
    prompt: '',
    itemsText: '',
    answer: '',
    rewardCoins: 5,
    rewardFood: 'apple',
    lowStimulus: false,
    reduceSounds: false,
    visualSupport: true,
    shortInstructions: true,
    conditionsText: '',
    notes: '',
  };
}

function formFromActivity(a: ActivityItem): FormState {
  return {
    id: a.id,
    title: a.title,
    category: a.category,
    skillArea: a.skillArea,
    difficulty: a.difficulty,
    ageRange: a.ageRange,
    theme: a.theme,
    objective: a.objective,
    instructions: a.instructions,
    format: a.content?.format || 'choice',
    prompt: a.content?.prompt || '',
    itemsText: (a.content?.items || []).join(', '),
    answer: a.content?.answer || '',
    rewardCoins: a.content?.rewardCoins ?? 5,
    rewardFood: a.content?.rewardFood || 'apple',
    lowStimulus: Boolean(a.sensoryProfile?.lowStimulus),
    reduceSounds: Boolean(a.sensoryProfile?.reduceSounds),
    visualSupport: a.sensoryProfile?.visualSupport !== false,
    shortInstructions: a.sensoryProfile?.shortInstructions !== false,
    conditionsText: (a.targetConditions || []).join(', '),
    notes: a.notes || '',
  };
}

function formatDate(ts: { toDate?: () => Date } | null): string {
  if (!ts || typeof ts.toDate !== 'function') return '—';
  try {
    return ts.toDate().toLocaleDateString('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    });
  } catch {
    return '—';
  }
}

export function ActivityCatalogPanel({
  ownerUid,
  patient,
  petName,
  species,
  mascotImage,
  onAwardReward,
}: ActivityCatalogPanelProps) {
  const [subView, setSubView] = useState<CatalogSubView>('catalog');
  const [activities, setActivities] = useState<ActivityItem[]>([]);
  const [assignments, setAssignments] = useState<MissionAssignment[]>([]);
  const [results, setResults] = useState<ActivityResult[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  // Filters
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'all' | ActivityCategoryId>('all');
  const [subareaFilter, setSubareaFilter] = useState<string>('all');
  const [difficultyFilter, setDifficultyFilter] = useState<'all' | ActivityDifficulty>('all');
  const [ageFilter, setAgeFilter] = useState<string>('all');
  const [showInactive, setShowInactive] = useState(false);

  // Modal editor
  const [editorOpen, setEditorOpen] = useState(false);
  const [savingForm, setSavingForm] = useState(false);
  const [form, setForm] = useState<FormState>(() => emptyForm());

  // Playable activity runner (Etapa 4)
  const [playingItem, setPlayingItem] = useState<{
    activity: PlayableActivity;
    assignment?: MissionAssignment | null;
  } | null>(null);

  const flash = (type: 'ok' | 'err', text: string) => {
    setNotice({ type, text });
  };

  const loadData = useCallback(async () => {
    if (!ownerUid) return;
    setLoading(true);
    try {
      let acts = await listActivities(ownerUid);
        const seeded = await ensureSeedCatalog(ownerUid, ACTIVITY_SEED_TEMPLATES, acts).catch(() => 0);
        if (seeded > 0) acts = await listActivities(ownerUid);
        const [asgs, res] = await Promise.all([
        listMissionAssignments(ownerUid, patient?.id),
        listActivityResults(ownerUid, patient?.id),
      ]);
      setActivities(acts);
      setAssignments(asgs);
      setResults(res);
    } catch {
      flash('err', 'Não foi possível carregar o catálogo no Firestore. Verifique a conexão.');
    } finally {
      setLoading(false);
    }
  }, [ownerUid, patient?.id]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const importedTemplateIds = useMemo(() => {
    const set = new Set<string>();
    for (const a of activities) {
      if (a.sourceTemplateId) set.add(a.sourceTemplateId);
    }
    return set;
  }, [activities]);

  const assignedActivityIds = useMemo(() => {
    const set = new Set<string>();
    for (const asg of assignments) {
      set.add(asg.activityId);
    }
    return set;
  }, [assignments]);

  const activeCategoryDef =
    categoryFilter === 'all' ? null : getCategoryDef(categoryFilter);

  const normalizedSearch = search.trim().toLowerCase();

  const matchesFilters = useCallback(
    (item: {
      title: string;
      category: ActivityCategoryId;
      skillArea: string;
      difficulty: ActivityDifficulty;
      ageRange: string;
      objective: string;
      theme: string;
    }) => {
      if (categoryFilter !== 'all' && item.category !== categoryFilter) return false;
      if (subareaFilter !== 'all' && item.skillArea !== subareaFilter) return false;
      if (difficultyFilter !== 'all' && item.difficulty !== difficultyFilter) return false;
      if (ageFilter !== 'all' && item.ageRange !== ageFilter) return false;
      if (normalizedSearch) {
        const hay = `${item.title} ${item.skillArea} ${item.objective} ${item.theme}`.toLowerCase();
        if (!hay.includes(normalizedSearch)) return false;
      }
      return true;
    },
    [categoryFilter, subareaFilter, difficultyFilter, ageFilter, normalizedSearch]
  );

  const filteredActivities = useMemo(
    () =>
      activities.filter((a) => {
        if (!showInactive && !a.active) return false;
        return matchesFilters(a);
      }),
    [activities, showInactive, matchesFilters]
  );

  const filteredTemplates = useMemo(
    () =>
      ACTIVITY_SEED_TEMPLATES.filter(
        (t) => !importedTemplateIds.has(t.templateId) && matchesFilters(t)
      ),
    [importedTemplateIds, matchesFilters]
  );

  const progressStats = useMemo(() => {
    const totalExecutions = results.length;
    const totalStars = results.reduce((acc, r) => acc + (r.stars || 0), 0);
    const avgScore =
      totalExecutions > 0
        ? Math.round(results.reduce((acc, r) => acc + (r.score || 0), 0) / totalExecutions)
        : 0;
    const byCategory = ACTIVITY_CATEGORIES.map((cat) => {
      const catResults = results.filter((r) => r.category === cat.id);
      const count = catResults.length;
      const catAvg =
        count > 0
          ? Math.round(catResults.reduce((acc, r) => acc + (r.score || 0), 0) / count)
          : 0;
      return { cat, count, avgScore: catAvg };
    });
    return { totalExecutions, totalStars, avgScore, byCategory };
  }, [results]);

  const handleImportTemplate = async (tpl: ActivitySeedTemplate) => {
    setBusyId(tpl.templateId);
    try {
      await createActivity(ownerUid, {
        title: tpl.title,
        category: tpl.category,
        skillArea: tpl.skillArea,
        difficulty: tpl.difficulty,
        ageRange: tpl.ageRange,
        theme: tpl.theme,
        objective: tpl.objective,
        instructions: tpl.instructions,
        content: tpl.content,
        sensoryProfile: tpl.sensoryProfile,
        targetConditions: tpl.targetConditions,
        active: true,
        sourceTemplateId: tpl.templateId,
      });
      await loadData();
      flash('ok', `Modelo "${tpl.title}" salvo no catálogo.`);
    } catch {
      flash('err', 'Erro ao salvar o modelo no catálogo.');
    } finally {
      setBusyId(null);
    }
  };

  const handleImportAllTemplates = async () => {
    const missing = ACTIVITY_SEED_TEMPLATES.filter((t) => !importedTemplateIds.has(t.templateId));
    if (missing.length === 0) {
      flash('ok', 'Todos os modelos-semente já estão no catálogo.');
      return;
    }
    setBusyId('import_all');
    try {
      for (const tpl of missing) {
        await createActivity(ownerUid, {
          title: tpl.title,
          category: tpl.category,
          skillArea: tpl.skillArea,
          difficulty: tpl.difficulty,
          ageRange: tpl.ageRange,
          theme: tpl.theme,
          objective: tpl.objective,
          instructions: tpl.instructions,
          content: tpl.content,
          sensoryProfile: tpl.sensoryProfile,
          targetConditions: tpl.targetConditions,
          active: true,
          sourceTemplateId: tpl.templateId,
        });
      }
      await loadData();
      flash('ok', `${missing.length} modelos salvos no catálogo reutilizável.`);
    } catch {
      flash('err', 'Não foi possível importar todos os modelos.');
    } finally {
      setBusyId(null);
    }
  };

  const handleAssignActivity = async (item: {
    id: string;
    title: string;
    category: ActivityCategoryId;
    skillArea: string;
    difficulty: ActivityDifficulty;
  }) => {
    if (!patient) {
      flash('err', 'Selecione um paciente no topo para atribuir atividades.');
      return;
    }
    setBusyId(`assign_${item.id}`);
    try {
      await assignActivityToPatient(ownerUid, {
        patientId: patient.id,
        activityId: item.id,
        activityTitle: item.title,
        category: item.category,
        skillArea: item.skillArea,
        difficulty: item.difficulty,
        targetTrials: 3,
      });
      await loadData();
      flash('ok', `"${item.title}" selecionada para ${patient.name}.`);
    } catch {
      flash('err', 'Erro ao selecionar atividade para o paciente.');
    } finally {
      setBusyId(null);
    }
  };

  const handleToggleActive = async (a: ActivityItem) => {
    setBusyId(`toggle_${a.id}`);
    try {
      await setActivityActive(a.id, !a.active);
      await loadData();
      flash('ok', a.active ? `"${a.title}" desativada.` : `"${a.title}" reativada.`);
    } catch {
      flash('err', 'Erro ao atualizar status da atividade.');
    } finally {
      setBusyId(null);
    }
  };

  const handleStatusChange = async (id: string, status: MissionAssignmentStatus) => {
    setBusyId(`status_${id}`);
    try {
      await updateMissionAssignmentStatus(id, status);
      await loadData();
    } catch {
      flash('err', 'Erro ao atualizar status da atribuição.');
    } finally {
      setBusyId(null);
    }
  };

  const handleDeleteAssignment = async (id: string) => {
    setBusyId(`del_${id}`);
    try {
      await deleteMissionAssignment(id);
      setConfirmDeleteId(null);
      await loadData();
      flash('ok', 'Atividade removida da seleção do paciente.');
    } catch {
      flash('err', 'Erro ao remover atribuição.');
    } finally {
      setBusyId(null);
    }
  };

  const openNewEditor = () => {
    setForm(emptyForm(categoryFilter === 'all' ? 'linguagem_alfabetizacao' : categoryFilter));
    setEditorOpen(true);
  };

  const openEditEditor = (a: ActivityItem) => {
    setForm(formFromActivity(a));
    setEditorOpen(true);
  };

  const handleSaveForm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim() || !form.objective.trim() || !form.instructions.trim()) {
      flash('err', 'Preencha título, objetivo e instruções.');
      return;
    }
    const items = form.itemsText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const conditions = form.conditionsText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    const payload: ActivityInput = {
      title: form.title,
      category: form.category,
      skillArea: form.skillArea || getCategoryDef(form.category).subareas[0],
      difficulty: form.difficulty,
      ageRange: form.ageRange,
      theme: form.theme || 'Sala',
      objective: form.objective,
      instructions: form.instructions,
      content: {
        format: form.format,
        prompt: form.prompt || form.title,
        items,
        answer: form.answer || undefined,
        rewardCoins: Number.isFinite(form.rewardCoins) ? form.rewardCoins : 5,
        rewardFood: form.rewardFood,
      },
      sensoryProfile: {
        lowStimulus: form.lowStimulus,
        reduceSounds: form.reduceSounds,
        visualSupport: form.visualSupport,
        shortInstructions: form.shortInstructions,
      },
      targetConditions: conditions,
      active: true,
      notes: form.notes || undefined,
    };

    setSavingForm(true);
    try {
      if (form.id) {
        await updateActivity(form.id, payload);
        flash('ok', `Atividade "${form.title.trim()}" atualizada.`);
      } else {
        await createActivity(ownerUid, payload);
        flash('ok', `Atividade "${form.title.trim()}" criada no catálogo.`);
      }
      setEditorOpen(false);
      await loadData();
    } catch {
      flash('err', 'Não foi possível salvar a atividade no Firestore.');
    } finally {
      setSavingForm(false);
    }
  };

  const missingTemplateCount = ACTIVITY_SEED_TEMPLATES.filter(
    (t) => !importedTemplateIds.has(t.templateId)
  ).length;

  return (
    <div className="space-y-5">
      {/* Header Banner */}
      <div className="rounded-3xl bg-[#123F46] text-white p-5 sm:p-6 shadow-sm flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#21B8A8]">
            <Layers className="w-4 h-4" />
            <span>Catálogo expansível Saluve Play</span>
          </div>
          <h2 className="font-display text-xl sm:text-2xl font-bold">
            Atividades, missões selecionadas e progresso
          </h2>
          <p className="text-xs sm:text-sm text-white/80 max-w-2xl">
            Estrutura sem limite fixo: cadastre atividades reutilizáveis em 7 categorias, selecione
            por paciente e acompanhe resultados reais.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={loadData}
            disabled={loading}
            className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/12 hover:bg-white/20 text-white text-xs font-bold cursor-pointer disabled:opacity-60"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Atualizar</span>
          </button>
          <button
            type="button"
            onClick={openNewEditor}
            className="min-h-[40px] inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#21B8A8] hover:bg-[#1AA193] text-white text-xs font-bold shadow-sm cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Nova atividade</span>
          </button>
        </div>
      </div>

      {/* Inline Feedback Notice */}
      {notice && (
        <div
          className={`px-4 py-3 rounded-2xl border text-xs sm:text-sm font-semibold flex items-center justify-between gap-3 ${
            notice.type === 'ok'
              ? 'bg-[#E4F8F5] border-[#21B8A8] text-[#123F46]'
              : 'bg-[#FFF0EB] border-[#FF6F61] text-[#9A2A1F]'
          }`}
        >
          <span>{notice.text}</span>
          <button
            type="button"
            onClick={() => setNotice(null)}
            className="text-xs font-bold opacity-80 hover:opacity-100 cursor-pointer"
          >
            Fechar
          </button>
        </div>
      )}

      {/* Sub-navigation separating Catalog, Selected, Results, Progress */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white border border-[#CFE0DC] rounded-2xl p-2">
        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              { id: 'catalog', label: `Catálogo (${activities.length})`, icon: BookOpen },
              {
                id: 'assignments',
                label: `Selecionadas (${assignments.length})`,
                icon: ClipboardList,
              },
              { id: 'results', label: `Resultados (${results.length})`, icon: CheckCircle2 },
              { id: 'progress', label: 'Progresso individual', icon: BarChart3 },
            ] as const
          ).map((tab) => {
            const Icon = tab.icon;
            const active = subView === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setSubView(tab.id)}
                className={`min-h-[38px] inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  active
                    ? 'bg-[#123F46] text-white shadow-sm'
                    : 'text-[#385558] hover:bg-[#EEF4F2]'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
        <span className="text-xs font-semibold text-[#385558] px-2">
          Paciente: <strong className="text-[#123F46]">{patient?.name || 'Nenhum'}</strong>
        </span>
      </div>

      {/* ==================== CATALOG VIEW ==================== */}
      {subView === 'catalog' && (
        <div className="space-y-4">
          {/* Category Pills + Subareas */}
          <div className="bg-white border border-[#CFE0DC] rounded-2xl p-4 space-y-3">
            <div className="flex flex-col md:flex-row md:items-center gap-3">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-[#5D7B7E] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Buscar por título, habilidade, tema ou objetivo..."
                  className="w-full min-h-[40px] pl-9 pr-3 py-2 rounded-xl border border-[#CFE0DC] bg-[#F7FBFA] text-xs sm:text-sm text-[#123F46] focus:outline-none focus:border-[#21B8A8]"
                />
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={difficultyFilter}
                  onChange={(e) =>
                    setDifficultyFilter(e.target.value as 'all' | ActivityDifficulty)
                  }
                  className="min-h-[40px] px-3 py-2 rounded-xl border border-[#CFE0DC] bg-[#F7FBFA] text-xs font-semibold text-[#123F46]"
                >
                  <option value="all">Todas dificuldades</option>
                  <option value="facil">Fácil</option>
                  <option value="medio">Médio</option>
                  <option value="desafiador">Desafiador</option>
                </select>
                <select
                  value={ageFilter}
                  onChange={(e) => setAgeFilter(e.target.value)}
                  className="min-h-[40px] px-3 py-2 rounded-xl border border-[#CFE0DC] bg-[#F7FBFA] text-xs font-semibold text-[#123F46]"
                >
                  <option value="all">Todas faixas</option>
                  {AGE_RANGE_OPTIONS.map((age) => (
                    <option key={age} value={age}>
                      {age}
                    </option>
                  ))}
                </select>
                <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#385558] px-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={showInactive}
                    onChange={(e) => setShowInactive(e.target.checked)}
                    className="accent-[#123F46]"
                  />
                  Incluir inativas
                </label>
              </div>
            </div>

            {/* 7 Categories */}
            <div className="flex items-center gap-2 overflow-x-auto saluve-scroll-x pb-1">
              <button
                type="button"
                onClick={() => {
                  setCategoryFilter('all');
                  setSubareaFilter('all');
                }}
                className={`min-h-[36px] px-3.5 py-1.5 rounded-xl border text-xs font-bold whitespace-nowrap cursor-pointer ${
                  categoryFilter === 'all'
                    ? 'bg-[#123F46] text-white border-[#123F46]'
                    : 'bg-[#EEF4F2] text-[#385558] border-[#CFE0DC]'
                }`}
              >
                Todas (7 categorias)
              </button>
              {ACTIVITY_CATEGORIES.map((cat) => {
                const selected = categoryFilter === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => {
                      setCategoryFilter(cat.id);
                      setSubareaFilter('all');
                    }}
                    className={`min-h-[36px] px-3.5 py-1.5 rounded-xl border text-xs font-bold whitespace-nowrap cursor-pointer transition-all ${
                      selected
                        ? 'text-white border-transparent shadow-sm'
                        : 'bg-[#EEF4F2] text-[#123F46] border-[#CFE0DC]'
                    }`}
                    style={selected ? { backgroundColor: cat.color } : undefined}
                  >
                    {cat.label}
                  </button>
                );
              })}
            </div>

            {/* Subareas for the selected category */}
            {activeCategoryDef && (
              <div className="pt-2 border-t border-[#E3ECE9] space-y-2">
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#385558]">
                  Subáreas de {activeCategoryDef.label}
                </p>
                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() => setSubareaFilter('all')}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border cursor-pointer ${
                      subareaFilter === 'all'
                        ? 'bg-[#123F46] text-white border-[#123F46]'
                        : 'bg-white text-[#385558] border-[#CFE0DC]'
                    }`}
                  >
                    Todas
                  </button>
                  {activeCategoryDef.subareas.map((sub) => {
                    const active = subareaFilter === sub;
                    return (
                      <button
                        key={sub}
                        type="button"
                        onClick={() => setSubareaFilter(sub)}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border cursor-pointer ${
                          active
                            ? 'text-white border-transparent'
                            : 'bg-white text-[#123F46] border-[#CFE0DC] hover:border-[#21B8A8]'
                        }`}
                        style={active ? { backgroundColor: activeCategoryDef.color } : undefined}
                      >
                        {sub}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Saved Activities */}
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-display text-sm font-bold text-[#123F46]">
                Atividades salvas no seu catálogo ({filteredActivities.length})
              </h3>
              {missingTemplateCount > 0 && (
                <button
                  type="button"
                  onClick={handleImportAllTemplates}
                  disabled={busyId === 'import_all'}
                  className="text-xs font-bold text-[#155B52] hover:text-[#21B8A8] inline-flex items-center gap-1 cursor-pointer disabled:opacity-60"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>
                    {busyId === 'import_all'
                      ? 'Importando...'
                      : `Salvar todos os modelos (${missingTemplateCount})`}
                  </span>
                </button>
              )}
            </div>

            {loading ? (
              <div className="bg-white border border-[#CFE0DC] rounded-2xl p-8 text-center text-sm text-[#385558]">
                Carregando atividades...
              </div>
            ) : filteredActivities.length === 0 ? (
              <div className="bg-white border border-dashed border-[#A6C4BF] rounded-2xl p-6 text-center space-y-2">
                <p className="text-sm font-semibold text-[#123F46]">
                  Nenhuma atividade salva corresponde aos filtros atuais.
                </p>
                <p className="text-xs text-[#385558]">
                  Crie uma nova atividade reutilizável ou salve um dos modelos-semente abaixo.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {filteredActivities.map((a) => {
                  const catDef = getCategoryDef(a.category);
                  const diff = DIFFICULTY_META[a.difficulty];
                  const isAssigned = assignedActivityIds.has(a.id);
                  return (
                    <div
                      key={a.id}
                      className={`bg-white border rounded-2xl p-4 flex flex-col justify-between gap-3 ${
                        a.active ? 'border-[#CFE0DC]' : 'border-[#D5DFDC] opacity-65'
                      }`}
                    >
                      <div className="space-y-2">
                        <div className="flex items-center justify-between gap-2 text-[11px] font-bold">
                          <span
                            className="px-2 py-0.5 rounded-lg"
                            style={{ backgroundColor: catDef.bg, color: catDef.color }}
                          >
                            {catDef.shortLabel} · {a.skillArea}
                          </span>
                          <span
                            className="px-2 py-0.5 rounded-lg"
                            style={{ backgroundColor: diff.bg, color: diff.color }}
                          >
                            {diff.label}
                          </span>
                        </div>
                        <h4 className="font-display font-bold text-sm text-[#123F46] leading-snug">
                          {a.title}
                        </h4>
                        <p className="text-xs text-[#385558] leading-relaxed">{a.objective}</p>
                        <div className="flex flex-wrap gap-1.5 text-[10px] font-bold text-[#385558]">
                          <span className="px-2 py-0.5 rounded bg-[#EEF4F2]">{a.ageRange}</span>
                          <span className="px-2 py-0.5 rounded bg-[#EEF4F2]">{a.theme}</span>
                          <span className="px-2 py-0.5 rounded bg-[#EEF4F2]">
                            {GAME_KIND_META[resolveGameKind(fromSavedActivity(a))].shortLabel}
                          </span>
                          <span className="px-2 py-0.5 rounded bg-[#EEF4F2]">
                            {FORMAT_LABELS[a.content?.format || 'choice']}
                          </span>
                          {!a.active && (
                            <span className="px-2 py-0.5 rounded bg-[#FFF0EB] text-[#B42318]">
                              Inativa
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="pt-3 border-t border-[#E3ECE9] flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => openEditEditor(a)}
                            className="p-2 rounded-lg border border-[#CFE0DC] text-[#123F46] hover:bg-[#EEF4F2] cursor-pointer"
                            title="Editar atividade"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleToggleActive(a)}
                            disabled={busyId === `toggle_${a.id}`}
                            className="p-2 rounded-lg border border-[#CFE0DC] text-[#123F46] hover:bg-[#EEF4F2] cursor-pointer disabled:opacity-50"
                            title={a.active ? 'Desativar atividade' : 'Reativar atividade'}
                          >
                            <Power className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        <div className="flex items-center gap-1.5">
                          {a.active && (
                            <button
                              type="button"
                              onClick={() =>
                                setPlayingItem({ activity: fromSavedActivity(a), assignment: null })
                              }
                              aria-label={`Jogar ${a.title}`}
                              className="min-h-[34px] inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#21B8A8] hover:bg-[#1AA193] text-white text-xs font-bold cursor-pointer"
                            >
                              <Play className="w-3.5 h-3.5 fill-current" />
                              <span>Jogar</span>
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => handleAssignActivity(a)}
                            disabled={!a.active || busyId === `assign_${a.id}`}
                            className={`min-h-[34px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer disabled:opacity-50 ${
                              isAssigned
                                ? 'bg-[#E4F8F5] text-[#155B52] border border-[#21B8A8]'
                                : 'bg-[#123F46] text-white hover:bg-[#1A5861]'
                            }`}
                          >
                            {isAssigned ? (
                              <>
                                <Check className="w-3.5 h-3.5" />
                                <span>Selecionar</span>
                              </>
                            ) : (
                              <span>Selecionar</span>
                            )}
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Seed Templates (Catalog templates ONLY — not fake results) */}
          {filteredTemplates.length > 0 && (
            <div className="space-y-3 pt-2">
              <div>
                <h3 className="font-display text-sm font-bold text-[#123F46]">
                  Modelos-semente disponíveis ({filteredTemplates.length})
                </h3>
                <p className="text-xs text-[#385558]">
                  Templates estruturados prontos para salvar no seu catálogo e adaptar (não são
                  resultados de execução).
                </p>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {filteredTemplates.map((tpl) => {
                  const catDef = getCategoryDef(tpl.category);
                  const diff = DIFFICULTY_META[tpl.difficulty];
                  return (
                    <div
                      key={tpl.templateId}
                      className="bg-[#F7FBFA] border border-dashed border-[#9BC1BA] rounded-2xl p-4 flex flex-col justify-between gap-3"
                    >
                      <div className="space-y-2">
                        <div className="flex items-center justify-between gap-2 text-[11px] font-bold">
                          <span
                            className="px-2 py-0.5 rounded-lg"
                            style={{ backgroundColor: catDef.bg, color: catDef.color }}
                          >
                            {catDef.shortLabel} · {tpl.skillArea}
                          </span>
                          <span className="px-2 py-0.5 rounded-lg bg-[#123F46] text-white">
                            Modelo
                          </span>
                        </div>
                        <h4 className="font-display font-bold text-sm text-[#123F46] leading-snug">
                          {tpl.title}
                        </h4>
                        <p className="text-xs text-[#385558] leading-relaxed">{tpl.objective}</p>
                        <div className="flex flex-wrap gap-1.5 text-[10px] font-bold">
                          <span
                            className="px-2 py-0.5 rounded"
                            style={{ backgroundColor: diff.bg, color: diff.color }}
                          >
                            {diff.label}
                          </span>
                          <span className="px-2 py-0.5 rounded bg-white text-[#385558] border border-[#CFE0DC]">
                            {tpl.ageRange}
                          </span>
                          <span className="px-2 py-0.5 rounded bg-white text-[#123F46] border border-[#CFE0DC]">
                            {GAME_KIND_META[resolveGameKind(fromSeedTemplate(tpl))].shortLabel}
                          </span>
                          <span className="px-2 py-0.5 rounded bg-white text-[#385558] border border-[#CFE0DC]">
                            {tpl.theme}
                          </span>
                        </div>
                      </div>

                      <div className="pt-3 border-t border-[#CFE0DC] flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            setPlayingItem({ activity: fromSeedTemplate(tpl), assignment: null })
                          }
                          aria-label={`Jogar modelo ${tpl.title}`}
                          className="min-h-[34px] inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#123F46] hover:bg-[#1A5861] text-white text-xs font-bold cursor-pointer"
                        >
                          <Play className="w-3.5 h-3.5 fill-current" />
                          <span>Jogar</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleImportTemplate(tpl)}
                          disabled={busyId === tpl.templateId}
                          className="flex-1 min-h-[34px] px-3 py-1.5 rounded-xl bg-[#21B8A8] hover:bg-[#1AA193] text-white text-xs font-bold cursor-pointer disabled:opacity-60"
                        >
                          {busyId === tpl.templateId ? 'Salvando...' : 'Salvar'}
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            handleAssignActivity({
                              id: tpl.templateId,
                              title: tpl.title,
                              category: tpl.category,
                              skillArea: tpl.skillArea,
                              difficulty: tpl.difficulty,
                            })
                          }
                          disabled={busyId === `assign_${tpl.templateId}`}
                          className="min-h-[34px] px-3 py-1.5 rounded-xl bg-white border border-[#123F46] text-[#123F46] hover:bg-[#EEF4F2] text-xs font-bold cursor-pointer disabled:opacity-60"
                        >
                          Selecionar
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {/* ==================== ASSIGNMENTS VIEW ==================== */}
      {subView === 'assignments' && (
        <div className="bg-white border border-[#CFE0DC] rounded-2xl p-5 space-y-4">
          <div>
            <h3 className="font-display text-base font-bold text-[#123F46]">
              Atividades selecionadas — {patient?.name || 'Selecione um paciente'}
            </h3>
            <p className="text-xs text-[#385558]">
              Planejamento individual separado do catálogo geral. Clique em <strong>Jogar</strong>{' '}
              para executar a atividade com o mascote e gravar o resultado real.
            </p>
          </div>

          {assignments.length === 0 ? (
            <div className="py-10 text-center border border-dashed border-[#A6C4BF] rounded-2xl space-y-2">
              <p className="text-sm font-semibold text-[#123F46]">
                Nenhuma atividade selecionada ainda para este paciente.
              </p>
              <button
                type="button"
                onClick={() => setSubView('catalog')}
                className="text-xs font-bold text-[#21B8A8] hover:underline cursor-pointer"
              >
                Ir para o catálogo e selecionar atividades
              </button>
            </div>
          ) : (
            <div className="divide-y divide-[#E3ECE9]">
              {assignments.map((asg) => {
                const catDef = getCategoryDef(asg.category);
                const diff = DIFFICULTY_META[asg.difficulty];
                const st = ASSIGNMENT_STATUS_META[asg.status];
                return (
                  <div
                    key={asg.id}
                    className="py-3.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
                  >
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-bold">
                        <span
                          className="px-2 py-0.5 rounded-lg"
                          style={{ backgroundColor: catDef.bg, color: catDef.color }}
                        >
                          {catDef.shortLabel} · {asg.skillArea}
                        </span>
                        <span
                          className="px-2 py-0.5 rounded-lg"
                          style={{ backgroundColor: diff.bg, color: diff.color }}
                        >
                          {diff.label}
                        </span>
                        <span
                          className="px-2 py-0.5 rounded-lg"
                          style={{ backgroundColor: st.bg, color: st.color }}
                        >
                          {st.label}
                        </span>
                      </div>
                      <p className="font-display font-bold text-sm text-[#123F46]">
                        {asg.activityTitle}
                      </p>
                      <p className="text-[11px] text-[#5D7B7E]">
                        Selecionada em {formatDate(asg.updatedAt)}
                        {asg.targetTrials ? ` · Meta: ${asg.targetTrials} tentativas` : ''}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          const saved = activities.find((a) => a.id === asg.activityId);
                          const tpl = ACTIVITY_SEED_TEMPLATES.find(
                            (t) => t.templateId === asg.activityId
                          );
                          const playable: PlayableActivity = saved
                            ? fromSavedActivity(saved, asg.id)
                            : tpl
                              ? fromSeedTemplate(tpl, asg.id)
                              : {
                                  id: asg.activityId,
                                  title: asg.activityTitle,
                                  category: asg.category,
                                  skillArea: asg.skillArea,
                                  difficulty: asg.difficulty,
                                  ageRange: 'Livre',
                                  theme: 'Sala',
                                  objective: asg.notes || 'Atividade selecionada para o paciente.',
                                  instructions: 'Complete a atividade com calma e atenção!',
                                  content: {
                                    format: 'choice',
                                    prompt: asg.activityTitle,
                                    items: ['Continuar', 'Revisar', 'Concluir'],
                                  },
                                  sensoryProfile: {
                                    lowStimulus: false,
                                    reduceSounds: false,
                                    visualSupport: true,
                                    shortInstructions: true,
                                  },
                                  targetConditions: [],
                                  assignmentId: asg.id,
                                };
                          setPlayingItem({ activity: playable, assignment: asg });
                        }}
                        aria-label={`Jogar atividade selecionada: ${asg.activityTitle}`}
                        className="min-h-[36px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#21B8A8] hover:bg-[#1AA193] text-white text-xs font-bold cursor-pointer"
                      >
                        <Play className="w-3.5 h-3.5 fill-current" />
                        <span>Jogar</span>
                      </button>
                      <select
                        value={asg.status}
                        onChange={(e) =>
                          handleStatusChange(asg.id, e.target.value as MissionAssignmentStatus)
                        }
                        disabled={busyId === `status_${asg.id}`}
                        className="min-h-[36px] px-2.5 py-1.5 rounded-xl border border-[#CFE0DC] bg-[#F7FBFA] text-xs font-bold text-[#123F46]"
                      >
                        <option value="assigned">Atribuída</option>
                        <option value="in_progress">Em andamento</option>
                        <option value="completed">Concluída</option>
                        <option value="paused">Pausada</option>
                      </select>

                      {confirmDeleteId === asg.id ? (
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => handleDeleteAssignment(asg.id)}
                            disabled={busyId === `del_${asg.id}`}
                            className="min-h-[36px] px-2.5 py-1.5 rounded-xl bg-[#FF6F61] text-white text-xs font-bold cursor-pointer"
                          >
                            Confirmar
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="min-h-[36px] px-2 py-1.5 rounded-xl border border-[#CFE0DC] text-[#385558] text-xs font-bold cursor-pointer"
                          >
                            Não
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(asg.id)}
                          className="p-2 rounded-xl border border-[#CFE0DC] text-[#B42318] hover:bg-[#FFF0EB] cursor-pointer"
                          title="Remover seleção"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ==================== RESULTS VIEW (REAL ONLY) ==================== */}
      {subView === 'results' && (
        <div className="bg-white border border-[#CFE0DC] rounded-2xl p-5 space-y-4">
          <div>
            <h3 className="font-display text-base font-bold text-[#123F46]">
              Resultados reais registrados — {patient?.name || 'Selecione um paciente'}
            </h3>
            <p className="text-xs text-[#385558]">
              Registros imutáveis de execuções reais na coleção <code>activity_results</code>.
              Nenhum resultado fictício é exibido.
            </p>
          </div>

          {results.length === 0 ? (
            <div className="py-10 text-center border border-dashed border-[#A6C4BF] rounded-2xl space-y-1.5 px-4">
              <p className="text-sm font-semibold text-[#123F46]">
                Nenhuma execução registrada ainda para este paciente.
              </p>
              <p className="text-xs text-[#385558] max-w-md mx-auto">
                Clique em <strong>Jogar</strong> em qualquer atividade do Catálogo ou de
                Selecionadas para executar com o mascote e gravar o resultado real aqui.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse min-w-[640px]">
                <thead>
                  <tr className="border-b border-[#CFE0DC] text-xs font-bold text-[#385558]">
                    <th className="py-2.5 pr-3">Atividade</th>
                    <th className="py-2.5 px-2">Categoria</th>
                    <th className="py-2.5 px-2">Ajuda</th>
                    <th className="py-2.5 px-2 text-right">Pontuação</th>
                    <th className="py-2.5 px-2 text-right">Estrelas</th>
                    <th className="py-2.5 px-2 text-right">Tempo</th>
                    <th className="py-2.5 pl-2 text-right">Data</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E3ECE9] text-xs tabular-nums">
                  {results.map((r) => {
                    const catDef = getCategoryDef(r.category);
                    return (
                      <tr key={r.id}>
                        <td className="py-3 pr-3 font-semibold text-[#123F46]">
                          {r.activityTitle}
                        </td>
                        <td className="py-3 px-2">
                          <span
                            className="px-2 py-0.5 rounded font-bold text-[11px]"
                            style={{ backgroundColor: catDef.bg, color: catDef.color }}
                          >
                            {catDef.shortLabel}
                          </span>
                        </td>
                        <td className="py-3 px-2 text-[#385558]">{r.promptLevel}</td>
                        <td className="py-3 px-2 text-right font-bold text-[#123F46]">
                          {r.score}
                        </td>
                        <td className="py-3 px-2 text-right text-[#D97706] font-bold">
                          <span className="inline-flex items-center gap-0.5">
                            <Star className="w-3.5 h-3.5 fill-[#FFD34E] text-[#D97706]" />
                            {r.stars}
                          </span>
                        </td>
                        <td className="py-3 px-2 text-right text-[#385558]">{r.durationSec}s</td>
                        <td className="py-3 pl-2 text-right text-[#385558]">
                          {formatDate(r.createdAt)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* ==================== PROGRESS VIEW ==================== */}
      {subView === 'progress' && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            {[
              { label: 'Execuções reais', value: progressStats.totalExecutions, color: '#123F46' },
              { label: 'Estrelas ganhas', value: progressStats.totalStars, color: '#FF9848' },
              { label: 'Pontuação média', value: progressStats.avgScore, color: '#21B8A8' },
              { label: 'Selecionadas', value: assignments.length, color: '#3978F6' },
            ].map((kpi) => (
              <div
                key={kpi.label}
                className="bg-white border border-[#CFE0DC] rounded-2xl p-4 space-y-1"
              >
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#5D7B7E]">
                  {kpi.label}
                </p>
                <p
                  className="font-display text-2xl font-bold tabular-nums"
                  style={{ color: kpi.color }}
                >
                  {kpi.value}
                </p>
              </div>
            ))}
          </div>

          <div className="bg-white border border-[#CFE0DC] rounded-2xl p-5 space-y-3">
            <h3 className="font-display text-base font-bold text-[#123F46]">
              Desempenho por categoria ({patient?.name || 'Paciente'})
            </h3>
            <div className="space-y-3">
              {progressStats.byCategory.map(({ cat, count, avgScore }) => {
                const widthPct = count > 0 ? Math.min(100, Math.max(8, avgScore)) : 0;
                return (
                  <div key={cat.id} className="space-y-1">
                    <div className="flex items-center justify-between text-xs font-bold">
                      <span className="text-[#123F46]">{cat.label}</span>
                      <span className="text-[#385558] tabular-nums">
                        {count === 0 ? 'Sem execuções' : `${count}x · média ${avgScore}`}
                      </span>
                    </div>
                    <div className="h-2.5 rounded-full bg-[#EEF4F2] overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all"
                        style={{ width: `${widthPct}%`, backgroundColor: cat.color }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* ==================== CREATE / EDIT MODAL ==================== */}
      {editorOpen && (
        <div className="fixed inset-0 z-50 bg-[#123F46]/65 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl w-full max-w-2xl max-h-[90vh] overflow-y-auto shadow-2xl border border-[#CFE0DC]">
            <div className="sticky top-0 bg-white px-6 py-4 border-b border-[#E3ECE9] flex items-center justify-between">
              <h3 className="font-display text-lg font-bold text-[#123F46]">
                {form.id ? 'Editar atividade do catálogo' : 'Nova atividade reutilizável'}
              </h3>
              <button
                type="button"
                onClick={() => setEditorOpen(false)}
                className="p-2 rounded-xl hover:bg-[#EEF4F2] text-[#385558] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveForm} className="p-6 space-y-4 text-xs sm:text-sm">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="space-y-1 sm:col-span-2">
                  <span className="font-bold text-[#123F46]">Título *</span>
                  <input
                    required
                    maxLength={120}
                    value={form.title}
                    onChange={(e) => setForm({ ...form, title: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-[#CFE0DC]"
                  />
                </label>

                <label className="space-y-1">
                  <span className="font-bold text-[#123F46]">Categoria *</span>
                  <select
                    value={form.category}
                    onChange={(e) => {
                      const nextCat = e.target.value as ActivityCategoryId;
                      setForm({
                        ...form,
                        category: nextCat,
                        skillArea: getCategoryDef(nextCat).subareas[0] || '',
                      });
                    }}
                    className="w-full px-3 py-2 rounded-xl border border-[#CFE0DC]"
                  >
                    {ACTIVITY_CATEGORIES.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.label}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="space-y-1">
                  <span className="font-bold text-[#123F46]">Subárea / habilidade *</span>
                  <select
                    value={form.skillArea}
                    onChange={(e) => setForm({ ...form, skillArea: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-[#CFE0DC]"
                  >
                    {getCategoryDef(form.category).subareas.map((sub) => (
                      <option key={sub} value={sub}>
                        {sub}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="space-y-1">
                  <span className="font-bold text-[#123F46]">Dificuldade *</span>
                  <select
                    value={form.difficulty}
                    onChange={(e) =>
                      setForm({ ...form, difficulty: e.target.value as ActivityDifficulty })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-[#CFE0DC]"
                  >
                    <option value="facil">Fácil</option>
                    <option value="medio">Médio</option>
                    <option value="desafiador">Desafiador</option>
                  </select>
                </label>

                <label className="space-y-1">
                  <span className="font-bold text-[#123F46]">Faixa etária *</span>
                  <select
                    value={form.ageRange}
                    onChange={(e) => setForm({ ...form, ageRange: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-[#CFE0DC]"
                  >
                    {AGE_RANGE_OPTIONS.map((age) => (
                      <option key={age} value={age}>
                        {age}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="space-y-1">
                  <span className="font-bold text-[#123F46]">Tema / ambiente</span>
                  <input
                    maxLength={60}
                    value={form.theme}
                    onChange={(e) => setForm({ ...form, theme: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-[#CFE0DC]"
                  />
                </label>

                <label className="space-y-1">
                  <span className="font-bold text-[#123F46]">Formato</span>
                  <select
                    value={form.format}
                    onChange={(e) =>
                      setForm({ ...form, format: e.target.value as ActivityContent['format'] })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-[#CFE0DC]"
                  >
                    {Object.entries(FORMAT_LABELS).map(([k, v]) => (
                      <option key={k} value={k}>
                        {v}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              <label className="block space-y-1">
                <span className="font-bold text-[#123F46]">Objetivo pedagógico/clínico *</span>
                <textarea
                  required
                  maxLength={600}
                  rows={2}
                  value={form.objective}
                  onChange={(e) => setForm({ ...form, objective: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-[#CFE0DC]"
                />
              </label>

              <label className="block space-y-1">
                <span className="font-bold text-[#123F46]">Instruções para a criança *</span>
                <textarea
                  required
                  maxLength={800}
                  rows={2}
                  value={form.instructions}
                  onChange={(e) => setForm({ ...form, instructions: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-[#CFE0DC]"
                />
              </label>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="space-y-1 sm:col-span-2">
                  <span className="font-bold text-[#123F46]">Comando / pergunta</span>
                  <input
                    maxLength={400}
                    value={form.prompt}
                    onChange={(e) => setForm({ ...form, prompt: e.target.value })}
                    placeholder="Ex.: Com qual letra começa CASA?"
                    className="w-full px-3 py-2 rounded-xl border border-[#CFE0DC]"
                  />
                </label>
                <label className="space-y-1">
                  <span className="font-bold text-[#123F46]">Itens / opções (vírgula)</span>
                  <input
                    value={form.itemsText}
                    onChange={(e) => setForm({ ...form, itemsText: e.target.value })}
                    placeholder="C, M, P, T"
                    className="w-full px-3 py-2 rounded-xl border border-[#CFE0DC]"
                  />
                </label>
                <label className="space-y-1">
                  <span className="font-bold text-[#123F46]">Resposta esperada</span>
                  <input
                    maxLength={120}
                    value={form.answer}
                    onChange={(e) => setForm({ ...form, answer: e.target.value })}
                    placeholder="C"
                    className="w-full px-3 py-2 rounded-xl border border-[#CFE0DC]"
                  />
                </label>
                <label className="space-y-1">
                  <span className="font-bold text-[#123F46]">Moedas de recompensa</span>
                  <input
                    type="number"
                    min={0}
                    max={50}
                    value={form.rewardCoins}
                    onChange={(e) =>
                      setForm({ ...form, rewardCoins: Number(e.target.value) || 0 })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-[#CFE0DC]"
                  />
                </label>
                <label className="space-y-1">
                  <span className="font-bold text-[#123F46]">Alimento de recompensa</span>
                  <select
                    value={form.rewardFood}
                    onChange={(e) =>
                      setForm({ ...form, rewardFood: e.target.value as FoodKey })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-[#CFE0DC]"
                  >
                    {FOOD_OPTIONS.map((f) => (
                      <option key={f.value} value={f.value}>
                        {f.label}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              <div className="bg-[#F7FBFA] border border-[#CFE0DC] rounded-2xl p-3 space-y-2">
                <p className="text-xs font-bold text-[#123F46]">Perfil sensorial</p>
                <div className="grid grid-cols-2 gap-2 text-xs font-semibold text-[#385558]">
                  <label className="inline-flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={form.lowStimulus}
                      onChange={(e) => setForm({ ...form, lowStimulus: e.target.checked })}
                      className="accent-[#123F46]"
                    />
                    Estímulo reduzido
                  </label>
                  <label className="inline-flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={form.reduceSounds}
                      onChange={(e) => setForm({ ...form, reduceSounds: e.target.checked })}
                      className="accent-[#123F46]"
                    />
                    Som reduzido
                  </label>
                  <label className="inline-flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={form.visualSupport}
                      onChange={(e) => setForm({ ...form, visualSupport: e.target.checked })}
                      className="accent-[#123F46]"
                    />
                    Apoio visual
                  </label>
                  <label className="inline-flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={form.shortInstructions}
                      onChange={(e) => setForm({ ...form, shortInstructions: e.target.checked })}
                      className="accent-[#123F46]"
                    />
                    Instruções curtas
                  </label>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="space-y-1">
                  <span className="font-bold text-[#123F46]">Perfis/público (vírgula)</span>
                  <input
                    value={form.conditionsText}
                    onChange={(e) => setForm({ ...form, conditionsText: e.target.value })}
                    placeholder="TEA, TDAH, Dislexia"
                    className="w-full px-3 py-2 rounded-xl border border-[#CFE0DC]"
                  />
                </label>
                <label className="space-y-1">
                  <span className="font-bold text-[#123F46]">Notas profissionais</span>
                  <input
                    maxLength={600}
                    value={form.notes}
                    onChange={(e) => setForm({ ...form, notes: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-[#CFE0DC]"
                  />
                </label>
              </div>

              <div className="pt-3 border-t border-[#E3ECE9] flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditorOpen(false)}
                  className="min-h-[40px] px-4 py-2 rounded-xl border border-[#CFE0DC] text-[#385558] font-bold cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={savingForm}
                  className="min-h-[40px] px-5 py-2 rounded-xl bg-[#123F46] hover:bg-[#1A5861] text-white font-bold cursor-pointer disabled:opacity-60"
                >
                  {savingForm ? 'Salvando...' : form.id ? 'Salvar alterações' : 'Criar atividade'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {/* Playable Game Runner Modal (Etapa 4) */}
      {playingItem && (
        <ActivityGameRunner
          ownerUid={ownerUid}
          patient={patient}
          activity={playingItem.activity}
          assignment={playingItem.assignment}
          petName={petName || 'Companheiro'}
          species={species || 'fox'}
          mascotImage={mascotImage || '/mascots/fox.png'}
          onAwardReward={onAwardReward}
          onResultSaved={() => {
            void loadData();
          }}
          onClose={() => setPlayingItem(null)}
        />
      )}
    </div>
  );
}
