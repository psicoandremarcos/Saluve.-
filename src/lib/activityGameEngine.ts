import type {
  ActivityCategoryId,
  ActivityContent,
  ActivityDifficulty,
  ActivityItem,
  ActivitySensoryProfile,
  FoodKey,
  PetSpecies,
} from '../types/saluve';
import type { ActivitySeedTemplate } from './activitiesCatalog';

export type ActivityGameKind =
  | 'memory_pairs'
  | 'puzzle_slots'
  | 'word_search'
  | 'sequence_pattern'
  | 'association'
  | 'logic_classify'
  | 'attention_find'
  | 'language_play'
  | 'math_visual'
  | 'socioemotional';

export interface PlayableActivity {
  id: string;
  title: string;
  category: ActivityCategoryId;
  skillArea: string;
  difficulty: ActivityDifficulty;
  ageRange: string;
  theme: string;
  objective: string;
  instructions: string;
  content: ActivityContent;
  sensoryProfile: ActivitySensoryProfile;
  targetConditions: string[];
  assignmentId?: string;
  isTemplate?: boolean;
}

export const GAME_KIND_META: Record<
  ActivityGameKind,
  { label: string; shortLabel: string; color: string }
> = {
  memory_pairs: { label: 'Memória (pares)', shortLabel: 'Memória', color: '#9670E8' },
  puzzle_slots: { label: 'Quebra-cabeças', shortLabel: 'Quebra-cabeças', color: '#FF9848' },
  word_search: { label: 'Caça-palavras', shortLabel: 'Caça-palavras', color: '#155B52' },
  sequence_pattern: { label: 'Sequências e padrões', shortLabel: 'Sequências', color: '#21B8A8' },
  association: { label: 'Associação', shortLabel: 'Associação', color: '#3978F6' },
  logic_classify: { label: 'Raciocínio lógico', shortLabel: 'Lógica', color: '#188F83' },
  attention_find: { label: 'Atenção visual', shortLabel: 'Atenção', color: '#7C4DFF' },
  language_play: { label: 'Linguagem e palavras', shortLabel: 'Linguagem', color: '#FF6F61' },
  math_visual: { label: 'Matemática visual', shortLabel: 'Matemática', color: '#2563EB' },
  socioemotional: { label: 'Socioemocional', shortLabel: 'Socioemocional', color: '#65A30D' },
};

export const SPECIES_FRIENDLY_NAME: Record<PetSpecies, string> = {
  fox: 'Raposa Exploradora',
  turtle: 'Tartaruga Guardiã',
  bird: 'Bem-te-vi da Ilha',
  capybara: 'Capivara Acolhedora',
  hedgehog: 'Ouriço Atento',
  rabbit: 'Coelho Saltitante',
};

export const SPECIES_ENCOURAGEMENT: Record<PetSpecies, string[]> = {
  fox: ['Boa pista! Continue explorando!', 'Que farejo esperto!', 'Vamos nessa aventura!'],
  turtle: ['No seu ritmo, está ficando ótimo!', 'Passo firme e tranquilo!', 'Muito bem, com calma!'],
  bird: ['Que cantoria alegre de acerto!', 'Olha só que brilho!', 'Voando alto nessa atividade!'],
  capybara: ['Acolhedor e tranquilo, adorei!', 'Tudo bem ir devagar!', 'Que harmonia bonita!'],
  hedgehog: ['Atenção afiada!', 'Você reparou nos detalhes!', 'Ótimo foco!'],
  rabbit: ['Pulo alegre de acerto!', 'Que salto incrível!', 'Vamos brincar mais um pouco!'],
};

function norm(s: string): string {
  return s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

/**
 * Resolve o motor jogável real para QUALQUER atividade do catálogo
 * (modelos-semente ou atividades criadas pelo profissional).
 */
export function resolveGameKind(activity: PlayableActivity): ActivityGameKind {
  const skill = norm(activity.skillArea);
  const title = norm(activity.title);
  const format = activity.content?.format || 'choice';
  const cat = activity.category;
  const MECHANIC_KIND: Record<string, ActivityGameKind> = { tap_select:'attention_find', drag_drop:'puzzle_slots', match_pairs:'association', sequence_order:'sequence_pattern', pattern_complete:'sequence_pattern', word_build:'language_play', memory:'memory_pairs', classify:'logic_classify', count_build:'math_visual', guided_story:'socioemotional' };
  const mech = (activity.content as { mechanic?: string } | undefined)?.mechanic;
  if (mech && MECHANIC_KIND[mech]) return MECHANIC_KIND[mech];

  // Explicit subarea matches first
  if (skill.includes('caca-palavras') || title.includes('caca-palavras') || title.includes('caca palavras')) {
    return 'word_search';
  }
  if (
    skill.includes('quebra-cabeca') ||
    skill.includes('formas') ||
    skill.includes('rotacao') ||
    skill.includes('completar imagens')
  ) {
    return cat === 'matematica' && !skill.includes('formas') ? 'math_visual' : 'puzzle_slots';
  }
  if (skill.includes('memoria') || title.includes('pares')) {
    return 'memory_pairs';
  }
  if (
    skill.includes('elemento ausente') ||
    skill.includes('localizar') ||
    skill.includes('figura-fundo') ||
    skill.includes('diferencas') ||
    skill.includes('atencao seletiva')
  ) {
    return 'attention_find';
  }
  if (skill.includes('sequencia') || skill.includes('padrao') || skill.includes('ordenacao') || format === 'sequence') {
    if (cat === 'matematica' && /\d/.test(activity.content?.prompt || '')) {
      return 'math_visual';
    }
    return 'sequence_pattern';
  }
  if (
    skill.includes('associacao') ||
    skill.includes('imagem-palavra') ||
    skill.includes('numero-quantidade') ||
    format === 'pair'
  ) {
    if (skill.includes('numero-quantidade')) return 'math_visual';
    return 'association';
  }

  // Category-driven fallbacks
  if (cat === 'socioemocional_funcional') return 'socioemotional';
  if (cat === 'matematica') return 'math_visual';
  if (cat === 'raciocinio_logico') return 'logic_classify';
  if (cat === 'atencao_memoria') return 'attention_find';
  if (cat === 'percepcao_visual') return 'puzzle_slots';
  if (cat === 'jogos_palavras') {
    if (format === 'build' || skill.includes('embaralha') || skill.includes('formacao')) {
      return 'language_play';
    }
    if (skill.includes('frase')) return 'language_play';
    return 'word_search';
  }
  return 'language_play';
}

export function fromSavedActivity(a: ActivityItem, assignmentId?: string): PlayableActivity {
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
    content: a.content,
    sensoryProfile: a.sensoryProfile,
    targetConditions: a.targetConditions || [],
    assignmentId,
    isTemplate: false,
  };
}

export function fromSeedTemplate(tpl: ActivitySeedTemplate, assignmentId?: string): PlayableActivity {
  return {
    id: tpl.templateId,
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
    targetConditions: tpl.targetConditions || [],
    assignmentId,
    isTemplate: true,
  };
}

export function derivePromptLevel(hintsUsed: number, mistakes: number): string {
  if (hintsUsed === 0 && mistakes <= 1) return 'Independente';
  if (hintsUsed === 1 || (hintsUsed === 0 && mistakes <= 3)) return 'Dica visual leve';
  if (hintsUsed === 2) return 'Apoio parcial';
  return 'Apoio guiado';
}

export interface ComputedRunMetrics {
  score: number; // 0..100
  points: number;
  stars: number; // 1..3 (reforço positivo, sem 0 estrelas de punição)
  promptLevel: string;
  rewardCoins: number;
  rewardFood: FoodKey;
}

export function computeRunMetrics(params: {
  correctCount: number;
  totalGoals: number;
  mistakes: number;
  hintsUsed: number;
  difficulty: ActivityDifficulty;
  activity: PlayableActivity;
  partial?: boolean;
}): ComputedRunMetrics {
  const total = Math.max(1, params.totalGoals);
  const ratio = Math.min(1, Math.max(0, params.correctCount / total));
  const penalty = Math.min(28, params.mistakes * 5 + params.hintsUsed * 6);
  const rawScore = params.partial
    ? Math.round(Math.max(20, ratio * 75 - penalty * 0.4))
    : Math.round(Math.max(50, Math.min(100, 100 - penalty)));

  const diffMult =
    params.difficulty === 'desafiador' ? 1.4 : params.difficulty === 'medio' ? 1.2 : 1.0;
  const points = Math.max(10, Math.round(rawScore * diffMult));

  // Reforço positivo: concluir sempre concede ao menos 1 estrela
  const stars = params.partial
    ? rawScore >= 50
      ? 2
      : 1
    : params.mistakes === 0 && params.hintsUsed === 0
      ? 3
      : params.hintsUsed <= 2 && params.mistakes <= 3
        ? 2
        : 1;

  const baseCoins = params.activity.content?.rewardCoins ?? 5;
  const rewardCoins = params.partial
    ? Math.max(2, Math.round(baseCoins * 0.5))
    : Math.max(4, Math.round(baseCoins * diffMult));

  return {
    score: Math.min(100, Math.max(0, rawScore)),
    points,
    stars,
    promptLevel: derivePromptLevel(params.hintsUsed, params.mistakes),
    rewardCoins,
    rewardFood: params.activity.content?.rewardFood || 'apple',
  };
}

export function cleanWordToken(s: string): string {
  return s
    .toUpperCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^A-Z]/g, '');
}

export function shuffleArray<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function pickEncouragement(species: PetSpecies): string {
  const list = SPECIES_ENCOURAGEMENT[species] || SPECIES_ENCOURAGEMENT.fox;
  return list[Math.floor(Math.random() * list.length)];
}

export function difficultyLabel(d: ActivityDifficulty): string {
  return d === 'desafiador' ? 'Desafiador' : d === 'medio' ? 'Médio' : 'Fácil';
}

export function suggestNextDifficulty(
  current: ActivityDifficulty,
  mistakes: number,
  hintsUsed: number
): ActivityDifficulty | null {
  if (mistakes === 0 && hintsUsed === 0) {
    if (current === 'facil') return 'medio';
    if (current === 'medio') return 'desafiador';
  }
  if (mistakes >= 4 || hintsUsed >= 3) {
    if (current === 'desafiador') return 'medio';
    if (current === 'medio') return 'facil';
  }
  return null;
}

export interface GameEngineCallbacks {
  onProgress: (done: number, total: number) => void;
  onMistake: (tip: string) => void;
  onCorrect: (speech: string) => void;
  onHintUsed: (tier: number, tip: string) => void;
  onFinish: (correctCount: number, totalGoals: number) => void;
}

export interface GameEngineProps {
  activity: PlayableActivity;
  difficulty: ActivityDifficulty;
  calmMode: boolean;
  voiceEnabled: boolean;
  species: PetSpecies;
  petName: string;
  hintSignal: number; // incremented when user clicks "Pedir dica"
  callbacks: GameEngineCallbacks;
}
