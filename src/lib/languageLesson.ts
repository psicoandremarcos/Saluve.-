/**
 * Aula conduzida do tutor de idiomas Saluve.
 *
 * Honestidade da avaliação: o navegador entrega apenas a TRANSCRIÇÃO do que
 * foi reconhecido (Web Speech API). Isso não é uma nota de pronúncia. A
 * comparação abaixo é uma aproximação textual/fonética declarada como tal:
 * ela indica se a expressão reconhecida corresponde ao alvo, está parcial,
 * incompleta ou não foi compreendida. Sem transcrição confiável, o veredito
 * é 'unassessable' e a criança é convidada a tentar de novo — nunca se
 * inventa uma nota. Nenhum áudio é gravado ou armazenado.
 */
export type TutorLanguage = 'en' | 'es';

export interface LessonPlan {
  titlePt: string;
  introPt: string;
  explanationPt: string;
  expression: string;
  meaningPt: string;
  tipPt: string;
  exampleExpression?: string;
  exampleMeaningPt?: string;
  nextTopicPt?: string;
  source: 'ai' | 'curriculum';
}

export type AttemptVerdict =
  | 'correct'
  | 'partial'
  | 'pronunciation'
  | 'incomplete'
  | 'not_understood'
  | 'unassessable';

export interface AttemptEvaluation {
  verdict: AttemptVerdict;
  transcript: string;
  matchedWords: string[];
  missingWords: string[];
  /** Explicação honesta do que a tecnologia realmente avaliou. */
  methodNotePt: string;
}

export interface LessonProgress {
  learnedExpressions: string[];
  difficultExpressions: string[];
  attempts: number;
  correctAttempts: number;
  lastTopicPt?: string;
  updatedAt: string;
}

export const emptyProgress = (): LessonProgress => ({
  learnedExpressions: [],
  difficultExpressions: [],
  attempts: 0,
  correctAttempts: 0,
  updatedAt: new Date().toISOString(),
});

const progressKey = (patientId: string, language: TutorLanguage) =>
  `saluve-language-progress:${patientId}:${language}`;

/** Persiste só o progresso de aprendizagem (sem conversa e sem áudio). */
export function loadLessonProgress(patientId: string, language: TutorLanguage): LessonProgress {
  try {
    const raw = localStorage.getItem(progressKey(patientId, language));
    if (!raw) return emptyProgress();
    const parsed = JSON.parse(raw) as Partial<LessonProgress>;
    return {
      learnedExpressions: Array.isArray(parsed.learnedExpressions) ? parsed.learnedExpressions.slice(-60) : [],
      difficultExpressions: Array.isArray(parsed.difficultExpressions) ? parsed.difficultExpressions.slice(-30) : [],
      attempts: typeof parsed.attempts === 'number' ? parsed.attempts : 0,
      correctAttempts: typeof parsed.correctAttempts === 'number' ? parsed.correctAttempts : 0,
      lastTopicPt: typeof parsed.lastTopicPt === 'string' ? parsed.lastTopicPt : undefined,
      updatedAt: typeof parsed.updatedAt === 'string' ? parsed.updatedAt : new Date().toISOString(),
    };
  } catch {
    return emptyProgress();
  }
}

export function saveLessonProgress(patientId: string, language: TutorLanguage, progress: LessonProgress): void {
  try {
    localStorage.setItem(progressKey(patientId, language), JSON.stringify({ ...progress, updatedAt: new Date().toISOString() }));
  } catch {
    // Armazenamento indisponível não deve interromper a aula.
  }
}

export function ageFromBirthDate(birthDate?: string): number | undefined {
  if (!birthDate) return undefined;
  const birth = new Date(`${birthDate.slice(0, 10)}T00:00:00`);
  if (Number.isNaN(birth.getTime())) return undefined;
  const now = new Date();
  let age = now.getFullYear() - birth.getFullYear();
  const monthDiff = now.getMonth() - birth.getMonth();
  if (monthDiff < 0 || (monthDiff === 0 && now.getDate() < birth.getDate())) age -= 1;
  return age >= 0 && age <= 18 ? age : undefined;
}

const normalize = (value: string): string =>
  value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

const tokens = (value: string): string[] => normalize(value).split(' ').filter(Boolean);

function levenshtein(a: string, b: string): number {
  const rows = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j += 1) rows[0][j] = j;
  for (let i = 1; i <= a.length; i += 1) {
    for (let j = 1; j <= b.length; j += 1) {
      rows[i][j] = Math.min(rows[i - 1][j] + 1, rows[i][j - 1] + 1, rows[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    }
  }
  return rows[a.length][b.length];
}

const similarity = (a: string, b: string): number => {
  const max = Math.max(a.length, b.length);
  return max === 0 ? 1 : 1 - levenshtein(a, b) / max;
};

const METHOD_NOTE =
  'Avaliação por aproximação: comparamos a transcrição do que o navegador reconheceu com a expressão ensinada. Isso não é uma nota de pronúncia.';

/**
 * Classifica a tentativa somente dentro do que a transcrição sustenta.
 * Não atribui nota e não afirma qualidade de pronúncia além da aproximação.
 */
export function evaluateAttempt(transcript: string, targetExpression: string): AttemptEvaluation {
  const heard = tokens(transcript);
  const target = tokens(targetExpression);
  const matchedWords = target.filter((word) => heard.includes(word));
  const missingWords = target.filter((word) => !heard.includes(word));
  const base = { transcript: transcript.trim(), matchedWords, missingWords, methodNotePt: METHOD_NOTE };

  if (heard.length === 0 || target.length === 0) return { ...base, verdict: 'unassessable' };
  if (normalize(transcript) === normalize(targetExpression)) return { ...base, verdict: 'correct' };

  const ratio = similarity(normalize(transcript), normalize(targetExpression));
  const coverage = matchedWords.length / target.length;

  if (coverage === 1) return { ...base, verdict: 'partial' };
  if (ratio >= 0.78) return { ...base, verdict: 'pronunciation' };
  if (coverage > 0 && coverage < 1 && heard.length < target.length) return { ...base, verdict: 'incomplete' };
  if (ratio >= 0.5 || coverage >= 0.5) return { ...base, verdict: 'partial' };
  return { ...base, verdict: 'not_understood' };
}

export function recordAttempt(
  progress: LessonProgress,
  expression: string,
  verdict: AttemptVerdict,
  topicPt?: string,
): LessonProgress {
  const learned = new Set(progress.learnedExpressions);
  const difficult = new Set(progress.difficultExpressions);
  if (verdict === 'correct') {
    learned.add(expression);
    difficult.delete(expression);
  } else if (verdict !== 'unassessable') {
    difficult.add(expression);
  }
  return {
    learnedExpressions: [...learned].slice(-60),
    difficultExpressions: [...difficult].slice(-30),
    attempts: progress.attempts + 1,
    correctAttempts: progress.correctAttempts + (verdict === 'correct' ? 1 : 0),
    lastTopicPt: topicPt ?? progress.lastTopicPt,
    updatedAt: new Date().toISOString(),
  };
}
