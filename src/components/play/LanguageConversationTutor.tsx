import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft, CheckCircle2, Ear, Keyboard, Loader2, Mic, MicOff, Play, RotateCcw,
  Sparkles, Square, Volume2,
} from 'lucide-react';
import {
  isSpeechRecognitionSupported, startOralRecognition, type LanguageCode,
} from '../../lib/languagesCurriculum';
import {
  evaluateAttempt, loadLessonProgress, recordAttempt, saveLessonProgress,
  type AttemptEvaluation, type LessonPlan, type LessonProgress,
} from '../../lib/languageLesson';
import { requestLessonFeedback, requestLessonPlan, type LessonFeedback } from '../../lib/languageTutorService';
import { LanguageTutorCharacter, type TutorMood } from './LanguageTutorCharacter';

interface LanguageConversationTutorProps {
  language: LanguageCode;
  /** Idade derivada de birthDate por quem monta a tela. */
  age: number | null;
  mascotName: string;
  onBack: () => void;
}

type Stage = 'setup' | 'loading' | 'intro' | 'teach' | 'repeat' | 'listening' | 'feedback';

const STEPS = ['Conhecer', 'Aprender', 'Escutar', 'Repetir', 'Celebrar'];

const verdictLabel: Record<AttemptEvaluation['verdict'], string> = {
  correct: 'Você conseguiu! 🎉',
  partial: 'Quase lá! Foi parcialmente reconhecido.',
  pronunciation: 'Quase! Vamos ajustar a pronúncia juntos.',
  incomplete: 'Faltou um pedacinho da expressão.',
  not_understood: 'Não consegui compreender dessa vez.',
  unassessable: 'Não foi possível avaliar dessa vez.',
};

/**
 * Aula conduzida pela Lumi (personagem infantil virtual da Saluve), não um
 * chatbot: apresenta em português, ensina a expressão, pronuncia em áudio,
 * pede repetição, escuta com consentimento do responsável, avalia com
 * honestidade (aproximação da transcrição, sem nota inventada), corrige
 * gentilmente, pede nova tentativa e avança com elogio.
 */
export function LanguageConversationTutor({ language, age, mascotName, onBack }: LanguageConversationTutorProps) {
  const isEnglish = language === 'en';
  const languageName = isEnglish ? 'inglês' : 'espanhol';
  const locale = isEnglish ? 'en-US' : 'es-ES';
  const progressId = useMemo(() => `play-${mascotName}`, [mascotName]);

  const [stage, setStage] = useState<Stage>('setup');
  const [plan, setPlan] = useState<LessonPlan | null>(null);
  const [progress, setProgress] = useState<LessonProgress>(() => loadLessonProgress(progressId, language));
  const [consent, setConsent] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [listening, setListening] = useState(false);
  const [evaluation, setEvaluation] = useState<AttemptEvaluation | null>(null);
  const [feedback, setFeedback] = useState<LessonFeedback | null>(null);
  const [typedAttempt, setTypedAttempt] = useState('');
  const [showTyped, setShowTyped] = useState(false);
  const [error, setError] = useState('');
  const [attemptsThisPlan, setAttemptsThisPlan] = useState(0);
  const stopRecognitionRef = useRef<(() => void) | null>(null);
  const micSupported = isSpeechRecognitionSupported();

  const stopSpeaking = useCallback(() => {
    if ('speechSynthesis' in window) window.speechSynthesis.cancel();
    setSpeaking(false);
  }, []);

  useEffect(() => () => {
    stopSpeaking();
    stopRecognitionRef.current?.();
  }, [stopSpeaking]);

  /** TTS com boca animada enquanto o áudio toca; repetir/interromper. */
  const speak = useCallback((text: string, lang: string) => {
    if (!text.trim()) return;
    if (!('speechSynthesis' in window)) {
      setError('Este navegador não tem voz para pronunciar. Leia a expressão em voz alta com a criança.');
      return;
    }
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = lang;
    utterance.rate = lang === 'pt-BR' ? 0.98 : 0.82;
    utterance.pitch = 1.15;
    const voice = window.speechSynthesis.getVoices().find((v) => v.lang.toLowerCase().startsWith(lang.slice(0, 2)));
    if (voice) utterance.voice = voice;
    utterance.onstart = () => setSpeaking(true);
    utterance.onend = () => setSpeaking(false);
    utterance.onerror = () => setSpeaking(false);
    window.speechSynthesis.speak(utterance);
  }, []);

  const speakExpression = useCallback(() => {
    if (plan) speak(plan.expression, locale);
  }, [plan, locale, speak]);

  const level = progress.learnedExpressions.length >= 15 ? 'intermediário inicial'
    : progress.learnedExpressions.length >= 5 ? 'iniciante em evolução' : 'iniciante';

  const startLesson = async (topicPt?: string) => {
    setError('');
    setEvaluation(null);
    setFeedback(null);
    setAttemptsThisPlan(0);
    setStage('loading');
    try {
      const next = await requestLessonPlan({
        language, age: age ?? undefined, level, topicPt, progress,
      });
      setPlan(next);
      setStage('intro');
      speak(next.introPt, 'pt-BR');
    } catch (err) {
      setStage('setup');
      setError(err instanceof Error ? err.message : 'Não foi possível preparar a aula agora.');
    }
  };

  const finishAttempt = async (transcript: string) => {
    if (!plan) return;
    setError(''); const result = evaluateAttempt(transcript, plan.expression);
    setEvaluation(result);
    setAttemptsThisPlan((value) => value + 1);
    const updated = recordAttempt(progress, plan.expression, result.verdict, plan.titlePt);
    setProgress(updated);
    saveLessonProgress(progressId, language, updated);
    setStage('feedback');
    if (result.verdict === 'unassessable') {
      setFeedback({
        praisePt: 'Obrigada por tentar!',
        correctionPt: 'Não consegui avaliar dessa vez — pode ter sido o som do ambiente. Nenhuma nota foi dada.',
        encouragementPt: 'Escute de novo e tente mais uma vez, bem pertinho do microfone.',
      });
      return;
    }
    try {
      const aiFeedback = await requestLessonFeedback({ language, age: age ?? undefined, plan, evaluation: result });
      setFeedback(aiFeedback);
      speak(`${aiFeedback.praisePt} ${aiFeedback.correctionPt} ${aiFeedback.encouragementPt}`, 'pt-BR');
    } catch {
      setFeedback({
        praisePt: result.verdict === 'correct' ? 'Muito bem! Você conseguiu!' : 'Quase! Vamos tentar mais uma vez.',
        correctionPt: result.missingWords.length
          ? `Preste atenção nesta parte: ${result.missingWords.join(', ')}. ${plan.tipPt}`
          : plan.tipPt,
        encouragementPt: result.verdict === 'correct' ? 'Vamos para a próxima expressão!' : 'Escute como eu falo e repita comigo.',
      });
    }
  };

  const listen = () => {
    if (!consent) {
      setError('Um responsável precisa autorizar o uso do microfone antes de escutar.');
      return;
    }
    if (!micSupported) {
      setShowTyped(true);
      setError('Este navegador não reconhece voz. Use a alternativa de digitar o que foi falado, ou tente no Chrome.');
      return;
    }
    setError('');
    stopSpeaking();
    setListening(true);
    setStage('listening');
    stopRecognitionRef.current = startOralRecognition(language, {
      onResult: (transcript: string) => { setListening(false); void finishAttempt(transcript); },
      onError: (message: string) => {
        setListening(false);
        setStage('repeat');
        setError(message === 'not-allowed' || message === 'service-not-allowed' ? 'O navegador não permitiu o microfone. Autorize o microfone nas permissões do site ou use a alternativa "Sem microfone".' : message === 'no-speech' ? 'Não ouvi nenhuma fala. Tente de novo, bem pertinho do microfone.' : 'Não foi possível escutar agora. Tente de novo ou use a alternativa "Sem microfone".'); }, onEnd: () => setListening(false) });
  };

  const mood: TutorMood = speaking ? 'speaking'
    : listening || stage === 'listening' ? 'listening'
    : stage === 'loading' ? 'thinking'
    : stage === 'feedback' && evaluation?.verdict === 'correct' ? 'happy'
    : stage === 'feedback' ? 'encouraging'
    : stage === 'intro' ? 'surprised'
    : 'idle';

  const stepIndex = stage === 'setup' || stage === 'loading' || stage === 'intro' ? 0
    : stage === 'teach' ? 1 : stage === 'repeat' ? 3 : stage === 'listening' ? 3 : 4;

  return (
    <div className="mx-auto w-full max-w-5xl px-3 py-4 sm:px-6">
      <button type="button" onClick={() => { stopSpeaking(); onBack(); }} className="mb-3 inline-flex items-center gap-2 rounded-full bg-white px-4 py-2 text-sm font-bold text-teal-800 shadow">
        <ArrowLeft className="h-4 w-4" /> Voltar
      </button>

      <div className="overflow-hidden rounded-[2rem] bg-gradient-to-b from-cyan-100 via-teal-50 to-amber-50 shadow-xl ring-1 ring-teal-100">
        <div className="flex flex-wrap items-center justify-between gap-2 px-5 pt-4">
          <h2 className="text-xl font-black text-teal-900 sm:text-2xl">Aula de {languageName} com a Lumi</h2>
          <span className="rounded-full bg-white/80 px-3 py-1 text-xs font-bold text-teal-800">
            ⭐ {progress.learnedExpressions.length} expressões aprendidas · {progress.correctAttempts}/{progress.attempts} tentativas
          </span>
        </div>

        <ol className="flex flex-wrap gap-1.5 px-5 pt-3" aria-label="Etapas da aula">
          {STEPS.map((label, index) => (
            <li key={label} className={`rounded-full px-3 py-1 text-xs font-bold ${index <= stepIndex ? 'bg-teal-600 text-white' : 'bg-white/70 text-slate-500'}`}>
              {index + 1}. {label}
            </li>
          ))}
        </ol>

        <div className="grid items-center gap-2 px-5 pb-6 pt-2 md:grid-cols-[minmax(220px,340px)_1fr]">
          <div className="relative mx-auto w-full max-w-[320px]">
            <div className="absolute inset-x-8 bottom-2 h-8 rounded-full bg-teal-900/10 blur-md" aria-hidden="true" />
            <LanguageTutorCharacter mood={mood} speaking={speaking} className="relative aspect-[10/11] w-full" />
            <p className="text-center text-sm font-bold text-teal-900">Lumi, sua amiga da Saluve {mascotName ? `· ${mascotName} torcendo` : ''}</p>
            {listening && <p className="mt-1 animate-pulse text-center text-sm font-black text-rose-600">🎤 Estou escutando… pode falar!</p>}
          </div>

          <div className="rounded-3xl bg-white/90 p-5 shadow-inner">
            {error && <p role="alert" className="mb-3 rounded-2xl bg-amber-100 px-4 py-3 text-sm font-semibold text-amber-900">{error}</p>}

            {stage === 'setup' && (
              <div>
                <h3 className="text-lg font-black text-slate-800">Oi! Eu sou a Lumi! 👋</h3>
                <p className="mt-2 text-slate-700">
                  Sou uma criança virtual da Saluve e vou te ensinar {languageName} como uma amiga: explico em português,
                  falo a expressão no idioma, peço para você repetir, escuto e a gente comemora junto.
                </p>
                <label className="mt-4 flex cursor-pointer items-start gap-3 rounded-2xl bg-teal-50 p-4 text-sm font-semibold text-teal-950">
                  <input type="checkbox" checked={consent} onChange={(event) => setConsent(event.target.checked)} className="mt-0.5 h-5 w-5 accent-teal-600" />
                  <span>
                    Sou o responsável e autorizo o uso do microfone nesta aula. Sei que nenhuma gravação é armazenada:
                    só a transcrição do navegador é comparada com a expressão ensinada.
                  </span>
                </label>
                <button type="button" onClick={() => void startLesson()} className="mt-4 inline-flex items-center gap-2 rounded-full bg-teal-600 px-6 py-3 font-black text-white shadow hover:bg-teal-700">
                  <Play className="h-5 w-5" /> Começar a aula
                </button>
                {!micSupported && <p className="mt-3 text-sm text-slate-500">Neste navegador o microfone de reconhecimento não está disponível; haverá alternativa digitada.</p>}
              </div>
            )}

            {stage === 'loading' && (
              <p className="flex items-center gap-3 font-bold text-teal-900"><Loader2 className="h-6 w-6 animate-spin" /> A Lumi está preparando sua aula…</p>
            )}

            {plan && stage === 'intro' && (
              <div>
                <p className="text-sm font-black uppercase tracking-wide text-teal-600">{plan.titlePt}</p>
                <p className="mt-2 text-lg font-bold text-slate-800">{plan.introPt}</p>
                <p className="mt-2 text-slate-700">{plan.explanationPt}</p>
                <div className="mt-4 flex flex-wrap gap-2">
                  <button type="button" onClick={() => { setStage('teach'); speakExpression(); }} className="rounded-full bg-teal-600 px-5 py-2.5 font-black text-white">Vamos aprender!</button>
                  <button type="button" onClick={() => speak(`${plan.introPt} ${plan.explanationPt}`, 'pt-BR')} className="inline-flex items-center gap-2 rounded-full bg-white px-4 py-2.5 font-bold text-teal-800 ring-1 ring-teal-200"><Volume2 className="h-4 w-4" /> Ouvir a explicação</button>
                </div>
              </div>
            )}

            {plan && (stage === 'teach' || stage === 'repeat' || stage === 'listening') && (
              <div>
                <p className="font-bold text-slate-700">Escute como se fala{plan.meaningPt ? <> — significa <strong>{plan.meaningPt}</strong></> : ''}:</p>
                <p lang={locale} className="mt-2 text-4xl font-black text-teal-800 sm:text-5xl">{plan.expression}</p>
                {plan.exampleExpression && (
                  <p className="mt-3 rounded-2xl bg-cyan-50 p-3 text-slate-700">
                    <span lang={locale} className="font-bold">{plan.exampleExpression}</span>
                    {plan.exampleMeaningPt ? <span className="block text-sm text-slate-500">{plan.exampleMeaningPt}</span> : null}
                  </p>
                )}
                <p className="mt-3 text-sm font-semibold text-amber-800">💡 {plan.tipPt}</p>
                <div className="mt-4 flex flex-wrap gap-2">
                  <button type="button" onClick={speakExpression} className="inline-flex items-center gap-2 rounded-full bg-teal-600 px-5 py-2.5 font-black text-white"><Volume2 className="h-5 w-5" /> Repetir pronúncia</button>
                  {speaking && (
                    <button type="button" onClick={stopSpeaking} className="inline-flex items-center gap-2 rounded-full bg-rose-100 px-4 py-2.5 font-bold text-rose-700"><Square className="h-4 w-4" /> Interromper</button>
                  )}
                  {stage === 'teach' && (
                    <button type="button" onClick={() => { setStage('repeat'); speak(`Agora repita comigo: ${plan.expression}`, 'pt-BR'); }} className="rounded-full bg-amber-400 px-5 py-2.5 font-black text-amber-950">Agora é sua vez!</button>
                  )}
                </div>

                {stage !== 'teach' && (
                  <div className="mt-5 rounded-2xl bg-rose-50 p-4">
                    <p className="font-black text-slate-800">Agora repita comigo: <span lang={locale}>{plan.expression}</span></p>
                    {!consent && (
                      <label className="mt-3 flex cursor-pointer items-start gap-3 text-sm font-semibold text-teal-950">
                        <input type="checkbox" checked={consent} onChange={(event) => setConsent(event.target.checked)} className="mt-0.5 h-5 w-5 accent-teal-600" />
                        Sou o responsável e autorizo o microfone (sem armazenar gravação).
                      </label>
                    )}
                    <div className="mt-3 flex flex-wrap gap-2">
                      <button type="button" disabled={!consent || listening} onClick={listen} className="inline-flex items-center gap-2 rounded-full bg-rose-500 px-6 py-3 font-black text-white disabled:cursor-not-allowed disabled:opacity-40">
                        {listening ? <Ear className="h-5 w-5 animate-pulse" /> : <Mic className="h-5 w-5" />}
                        {listening ? 'Escutando…' : 'Falar no microfone'}
                      </button>
                      {listening && (
                        <button type="button" onClick={() => { stopRecognitionRef.current?.(); setListening(false); setStage('repeat'); }} className="inline-flex items-center gap-2 rounded-full bg-white px-4 py-3 font-bold text-rose-700 ring-1 ring-rose-200"><MicOff className="h-4 w-4" /> Parar</button>
                      )}
                      <button type="button" onClick={() => setShowTyped((value) => !value)} className="inline-flex items-center gap-2 rounded-full bg-white px-4 py-3 font-bold text-slate-700 ring-1 ring-slate-200"><Keyboard className="h-4 w-4" /> Sem microfone</button>
                    </div>
                    {showTyped && (
                      <form className="mt-3 flex flex-wrap gap-2" onSubmit={(event) => { event.preventDefault(); if (typedAttempt.trim()) { void finishAttempt(typedAttempt); setTypedAttempt(''); } }}>
                        <input value={typedAttempt} onChange={(event) => setTypedAttempt(event.target.value)} placeholder={`Digite o que foi falado em ${languageName}`} className="min-w-56 flex-1 rounded-full border border-slate-300 px-4 py-2.5" />
                        <button type="submit" className="rounded-full bg-teal-600 px-5 py-2.5 font-black text-white">Enviar tentativa</button>
                      </form>
                    )}
                  </div>
                )}
              </div>
            )}

            {plan && stage === 'feedback' && evaluation && (
              <div>
                <h3 className="flex items-center gap-2 text-xl font-black text-slate-800">
                  {evaluation.verdict === 'correct' ? <CheckCircle2 className="h-7 w-7 text-teal-600" /> : <Sparkles className="h-7 w-7 text-amber-500" />}
                  {verdictLabel[evaluation.verdict]}
                </h3>
                {evaluation.transcript && <p className="mt-2 text-slate-700">O navegador reconheceu: <strong lang={locale}>“{evaluation.transcript}”</strong></p>}
                <p className="mt-1 text-xs text-slate-500">{evaluation.methodNotePt}</p>
                {feedback && (
                  <div className="mt-3 space-y-1 text-slate-800">
                    <p className="font-bold">{feedback.praisePt}</p>
                    {feedback.correctionPt && <p>{feedback.correctionPt}</p>}
                    <p>{feedback.encouragementPt}</p>
                  </div>
                )}
                <p className="mt-3 text-sm font-semibold text-slate-600">Escute de novo: <span lang={locale} className="font-black text-teal-800">{plan.expression}</span></p>
                <div className="mt-4 flex flex-wrap gap-2">
                  <button type="button" onClick={speakExpression} className="inline-flex items-center gap-2 rounded-full bg-white px-4 py-2.5 font-bold text-teal-800 ring-1 ring-teal-200"><Volume2 className="h-4 w-4" /> Ouvir a Lumi</button>
                  {speaking && <button type="button" onClick={stopSpeaking} className="inline-flex items-center gap-2 rounded-full bg-rose-100 px-4 py-2.5 font-bold text-rose-700"><Square className="h-4 w-4" /> Interromper</button>}
                  {evaluation.verdict !== 'correct' && attemptsThisPlan < 3 && (
                    <button type="button" onClick={() => { setStage('repeat'); speak(`Quase! Vamos tentar mais uma vez. Escute como eu falo: ${plan.expression}`, 'pt-BR'); }} className="inline-flex items-center gap-2 rounded-full bg-amber-400 px-5 py-2.5 font-black text-amber-950"><RotateCcw className="h-4 w-4" /> Tentar de novo</button>
                  )}
                  <button type="button" onClick={() => void startLesson(plan.nextTopicPt)} className="rounded-full bg-teal-600 px-5 py-2.5 font-black text-white">
                    {evaluation.verdict === 'correct' ? 'Próxima expressão 🎉' : 'Avançar para outra expressão'}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
      <p className="px-2 pt-3 text-center text-xs text-slate-500">
        Segurança: acesso com profissional aprovado, microfone só com autorização do responsável, nenhuma gravação armazenada e nenhuma chave no navegador.
      </p>
    </div>
  );
}
