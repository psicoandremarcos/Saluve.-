import { apiUrl } from './apiBase';
import { auth } from './firebase';
import type { AttemptEvaluation, LessonPlan, LessonProgress, TutorLanguage } from './languageLesson';

export interface LanguageTutorMessage {
  role: 'user' | 'assistant';
  content: string;
}

/**
 * Toda chamada passa pelo Worker autenticado (Firebase + profissional
 * aprovado). A GEMINI_API_KEY vive só no Worker; nenhum áudio é enviado.
 */
export async function sendLanguageTutorTurn(
  language: 'en' | 'es',
  age: number | null,
  messages: LanguageTutorMessage[]
): Promise<string> {
  const user = auth.currentUser;
  if (!user) throw new Error('Entre novamente no Saluve para aprender com a Lumi.');

  const token = await user.getIdToken();
  const endpoint =
    window.location.hostname === 'saluve.ai.studio'
      ? 'https://saluve.andremarcos-am11.workers.dev/api/language/chat'
      : apiUrl('/api/language/chat');
  const response = await fetch(endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ language, age, messages: messages.slice(-12) }),
  });

  const data = (await response.json().catch(() => ({}))) as {
    success?: boolean;
    reply?: string;
    error?: string;
  };

  if (!response.ok || !data.success || !data.reply) {
    throw new Error(data.error || 'Não foi possível falar com a Lumi agora.');
  }
  return data.reply;
}

function parseJsonReply<T>(reply: string): T | null {
  const cleaned = reply.replace(/```json|```/gi, '').trim();
  const start = cleaned.indexOf('{');
  const end = cleaned.lastIndexOf('}');
  if (start < 0 || end <= start) return null;
  try {
    return JSON.parse(cleaned.slice(start, end + 1)) as T;
  } catch {
    return null;
  }
}

const asText = (value: unknown, fallback = ''): string =>
  typeof value === 'string' && value.trim() ? value.trim() : fallback;

export interface LessonRequest {
  language: TutorLanguage;
  age?: number;
  level: string;
  topicPt?: string;
  progress: LessonProgress;
}

/**
 * A IA (Gemini via Worker) conduz a sequência pedagógica: escolhe tema,
 * expressão, explicação, exemplo e dificuldade a partir de idade, nível,
 * vocabulário aprendido e dificuldades recorrentes. Sem roteiro fixo.
 */
export async function requestLessonPlan(request: LessonRequest): Promise<LessonPlan> {
  const { language, age, level, topicPt, progress } = request;
  const languageName = language === 'en' ? 'inglês' : 'espanhol';
  const prompt = [
    `[AULA] Conduza a próxima etapa de uma aula de ${languageName} para uma criança brasileira.`,
    age ? `Idade: ${age} anos.` : 'Idade não informada; use linguagem simples.',
    `Nível atual: ${level}.`,
    topicPt ? `Tema pedido pelo profissional/responsável: ${topicPt}.` : 'Escolha um tema cotidiano adequado e variado.',
    progress.learnedExpressions.length
      ? `Expressões já aprendidas (não repita como alvo; pode reutilizar em exemplo): ${progress.learnedExpressions.slice(-20).join('; ')}.`
      : 'Ainda não há expressões registradas como aprendidas.',
    progress.difficultExpressions.length
      ? `Dificuldades recorrentes (retome com gentileza em contexto novo, sem constranger): ${progress.difficultExpressions.slice(-10).join('; ')}.`
      : 'Sem dificuldades recorrentes registradas.',
    `Histórico: ${progress.correctAttempts} acertos em ${progress.attempts} tentativas registradas. Ajuste a dificuldade da expressão a esse histórico.`,
    'A expressão-alvo deve ser curta o bastante para a criança repetir em voz alta.',
  ].join(' ');

  const reply = await sendLanguageTutorTurn(language, age ?? null, [{ role: 'user', content: prompt }]);
  const parsed = parseJsonReply<Record<string, unknown>>(reply);
  const expression = asText(parsed?.expression);
  if (!parsed || !expression) throw new Error('A Lumi não conseguiu preparar a aula agora. Tente novamente.');

  return {
    titlePt: asText(parsed.titlePt, `Aula de ${languageName}`),
    introPt: asText(parsed.introPt, `Oi! Eu sou a Lumi. Hoje vamos aprender ${languageName} juntos!`),
    explanationPt: asText(parsed.explanationPt, 'Escute a expressão e repita comigo.'),
    expression,
    meaningPt: asText(parsed.meaningPt),
    tipPt: asText(parsed.tipPt, 'Fale devagar, sílaba por sílaba.'),
    exampleExpression: asText(parsed.exampleExpression) || undefined,
    exampleMeaningPt: asText(parsed.exampleMeaningPt) || undefined,
    nextTopicPt: asText(parsed.nextTopicPt) || undefined,
    source: 'ai',
  };
}

export interface LessonFeedback {
  praisePt: string;
  correctionPt: string;
  encouragementPt: string;
}

/**
 * Feedback gerado pela IA a partir do veredito honesto da transcrição.
 * O modelo não recebe áudio e é instruído a não inventar nota.
 */
export async function requestLessonFeedback(args: {
  language: TutorLanguage;
  age?: number;
  plan: LessonPlan;
  evaluation: AttemptEvaluation;
}): Promise<LessonFeedback> {
  const { language, age, plan, evaluation } = args;
  const prompt = [
    '[FEEDBACK] A criança tentou repetir a expressão ensinada.',
    `Expressão-alvo: "${plan.expression}" (significado: ${plan.meaningPt || 'não informado'}).`,
    `Transcrição reconhecida pelo navegador: "${evaluation.transcript || '(nada reconhecido)'}".`,
    `Veredito por aproximação da transcrição: ${evaluation.verdict}.`,
    evaluation.missingWords.length ? `Palavras do alvo não reconhecidas: ${evaluation.missingWords.join(', ')}.` : '',
    'Elogie o esforço, explique a correção em português de forma gentil e incentive a nova tentativa ou a próxima expressão, conforme o veredito.',
  ]
    .filter(Boolean)
    .join(' ');

  const reply = await sendLanguageTutorTurn(language, age ?? null, [{ role: 'user', content: prompt }]);
  const parsed = parseJsonReply<Record<string, unknown>>(reply);
  if (!parsed) throw new Error('A Lumi não conseguiu responder agora.');
  return {
    praisePt: asText(parsed.praisePt, 'Muito bem por tentar!'),
    correctionPt: asText(parsed.correctionPt),
    encouragementPt: asText(parsed.encouragementPt, 'Vamos continuar!'),
  };
}
