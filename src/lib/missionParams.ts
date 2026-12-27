import type { ActivityDifficulty, ActivityItem, MissionAssignment } from '../types/saluve';
import { ACTIVITY_SEED_TEMPLATES } from './activitiesCatalog';
import { fromSavedActivity, fromSeedTemplate, type PlayableActivity } from './activityGameEngine';
import { LANGUAGE_THEMES, type LanguageCode, type LanguageThemeId } from './languagesCurriculum';

export type MissionPeriodicity = 'unica' | 'diaria' | 'semanal' | 'sob_demanda';
export type MemoryPairTheme = 'padrao' | 'animais' | 'frutas' | 'formas' | 'natureza';

export interface MissionParams {
  objective?: string;
  ageRange?: string;
  periodicity?: MissionPeriodicity;
  pairTheme?: MemoryPairTheme;
  pairCount?: number; // 2..6
  customItems?: string[];
  langCode?: LanguageCode;
  langThemeId?: LanguageThemeId;
  userNote?: string;
}

export const PERIODICITY_LABELS: Record<MissionPeriodicity, string> = {
  unica: 'Única',
  diaria: 'Diária',
  semanal: 'Semanal',
  sob_demanda: 'Sob demanda',
};

export const PAIR_THEME_PRESETS: Record<Exclude<MemoryPairTheme, 'padrao'>, string[]> = {
  animais: ['Raposa', 'Tartaruga', 'Pássaro', 'Coelho', 'Gato', 'Peixe'],
  frutas: ['Maçã', 'Banana', 'Morango', 'Melancia', 'Laranja', 'Uva'],
  formas: ['Círculo', 'Triângulo', 'Quadrado', 'Losango', 'Estrela', 'Hexágono'],
  natureza: ['Folha', 'Flor', 'Sol', 'Nuvem', 'Estrela', 'Lua'],
};

const CFG_PREFIX = 'cfg:';

/**
 * Codifica parâmetros da missão dentro de `mission_assignments.notes` (limite 500 chars
 * na regra já deployada), preservando total compatibilidade com notas em texto simples.
 */
export function encodeMissionNotes(params: MissionParams): string {
  const clean: Record<string, unknown> = {};
  if (params.objective?.trim()) clean.o = params.objective.trim().slice(0, 120);
  if (params.ageRange?.trim()) clean.a = params.ageRange.trim().slice(0, 24);
  if (params.periodicity) clean.p = params.periodicity;
  if (params.pairTheme && params.pairTheme !== 'padrao') clean.pt = params.pairTheme;
  if (typeof params.pairCount === 'number' && params.pairCount >= 2 && params.pairCount <= 6) {
    clean.pc = Math.round(params.pairCount);
  }
  if (params.customItems && params.customItems.length > 0) {
    clean.it = params.customItems.map((s) => s.trim().slice(0, 24)).filter(Boolean).slice(0, 8);
  }
  if (params.langCode) clean.lc = params.langCode;
  if (params.langThemeId) clean.lt = params.langThemeId;
  if (params.userNote?.trim()) clean.n = params.userNote.trim().slice(0, 120);

  const json = JSON.stringify(clean);
  const encoded = `${CFG_PREFIX}${json}`;
  if (encoded.length <= 490) return encoded;
  delete clean.n;
  const trimmed = `${CFG_PREFIX}${JSON.stringify(clean)}`;
  if (trimmed.length <= 490) return trimmed;
  return (params.objective || params.userNote || '').slice(0, 490);
}

export function decodeMissionNotes(notes?: string): MissionParams {
  if (!notes) return {};
  if (!notes.startsWith(CFG_PREFIX)) {
    return { userNote: notes };
  }
  try {
    const raw = JSON.parse(notes.slice(CFG_PREFIX.length)) as Record<string, unknown>;
    return {
      objective: typeof raw.o === 'string' ? raw.o : undefined,
      ageRange: typeof raw.a === 'string' ? raw.a : undefined,
      periodicity:
        raw.p === 'unica' || raw.p === 'diaria' || raw.p === 'semanal' || raw.p === 'sob_demanda'
          ? raw.p
          : undefined,
      pairTheme:
        raw.pt === 'animais' ||
        raw.pt === 'frutas' ||
        raw.pt === 'formas' ||
        raw.pt === 'natureza' ||
        raw.pt === 'padrao'
          ? raw.pt
          : undefined,
      pairCount:
        typeof raw.pc === 'number' && raw.pc >= 2 && raw.pc <= 6 ? Math.round(raw.pc) : undefined,
      customItems: Array.isArray(raw.it)
        ? raw.it.map((x) => String(x)).filter(Boolean).slice(0, 8)
        : undefined,
      langCode: raw.lc === 'en' || raw.lc === 'es' ? raw.lc : undefined,
      langThemeId: typeof raw.lt === 'string' ? (raw.lt as LanguageThemeId) : undefined,
      userNote: typeof raw.n === 'string' ? raw.n : undefined,
    };
  } catch {
    return { userNote: notes };
  }
}

export function isLanguageMission(asg: MissionAssignment): {
  lang: LanguageCode;
  themeId: LanguageThemeId;
} | null {
  const params = decodeMissionNotes(asg.notes);
  if (params.langCode && params.langThemeId) {
    return { lang: params.langCode, themeId: params.langThemeId };
  }
  const match = asg.activityId.match(/^lang_(en|es)_([a-z_]+)$/);
  if (match) {
    const lang = match[1] as LanguageCode;
    const themeId = match[2] as LanguageThemeId;
    if (LANGUAGE_THEMES.some((t) => t.id === themeId)) {
      return { lang, themeId };
    }
  }
  return null;
}

/**
 * Monta o PlayableActivity aplicando todos os parâmetros customizados da missão
 * (dificuldade, faixa etária, objetivo, tema de pares, quantidade de pares e itens próprios).
 */
export function buildPlayableFromAssignment(
  asg: MissionAssignment,
  savedActivities: ActivityItem[]
): PlayableActivity {
  const params = decodeMissionNotes(asg.notes);
  const saved = savedActivities.find((a) => a.id === asg.activityId);
  const tpl = ACTIVITY_SEED_TEMPLATES.find((t) => t.templateId === asg.activityId);

  const base: PlayableActivity = saved
    ? fromSavedActivity(saved, asg.id)
    : tpl
      ? fromSeedTemplate(tpl, asg.id)
      : {
          id: asg.activityId,
          title: asg.activityTitle,
          category: asg.category,
          skillArea: asg.skillArea,
          difficulty: asg.difficulty,
          ageRange: params.ageRange || 'Livre',
          theme: 'Sala',
          objective: params.objective || 'Missão personalizada para o paciente.',
          instructions: 'Explore a atividade com calma e atenção!',
          content: {
            format: 'choice',
            prompt: asg.activityTitle,
            items: ['Opção 1', 'Opção 2', 'Opção 3'],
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

  let items = [...(base.content.items || [])];
  if (params.customItems && params.customItems.length >= 2) {
    items = params.customItems;
  } else if (params.pairTheme && params.pairTheme !== 'padrao') {
    const preset = PAIR_THEME_PRESETS[params.pairTheme];
    items = preset.slice(0, params.pairCount || preset.length);
  } else if (params.pairCount && params.pairCount >= 2 && items.length >= 2) {
    items = items.slice(0, params.pairCount);
  }

  return {
    ...base,
    title: asg.activityTitle,
    difficulty: asg.difficulty,
    ageRange: params.ageRange || base.ageRange,
    objective: params.objective || base.objective,
    content: {
      ...base.content,
      items,
    },
    assignmentId: asg.id,
  };
}

export function nextDifficultyLevel(d: ActivityDifficulty): ActivityDifficulty {
  if (d === 'facil') return 'medio';
  if (d === 'medio') return 'desafiador';
  return 'facil';
}
