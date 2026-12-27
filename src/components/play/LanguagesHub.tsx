import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Check,
  CheckCircle2,
  Globe,
  Headphones,
  MessageSquare,
  Mic,
  MicOff,
  Play,
  RotateCcw,
  Sparkles,
  Star,
  Volume2,
  VolumeX,
  Wind,
} from 'lucide-react';
import type {
  ActivityDifficulty,
  ActivityResult,
  FoodKey,
  MissionAssignment,
  Patient,
  PetSpecies,
} from '../../types/saluve';
import { foxAudio } from '../../lib/foxAudio';
import {
  difficultyWordCount,
  evaluateSpokenAttempt,
  isSpeechRecognitionSupported,
  itemPhonetic,
  itemSentence,
  itemWord,
  LANGUAGE_META,
  LANGUAGE_THEMES,
  speciesVoiceNote,
  speakInLanguage,
  startOralRecognition,
  type LanguageCode,
  type LanguageItem,
  type LanguageThemeDef,
  type LanguageThemeId,
} from '../../lib/languagesCurriculum';
import {
  listActivityResults,
  recordActivityResult,
  recordAssignmentRun,
} from '../../lib/activitiesService';
import { shuffleArray, SPECIES_FRIENDLY_NAME } from '../../lib/activityGameEngine';
import { LanguageSvgArt } from './LanguageSvgArt';
import { LanguageConversationTutor } from './LanguageConversationTutor';

interface LanguagesHubProps {
  ownerUid: string;
  patient: Patient | null;
  petName: string;
  species: PetSpecies;
  mascotImage: string;
  onAwardReward?: (xpDelta: number, foodKey: FoodKey) => void;
  initialLang?: LanguageCode;
  initialThemeId?: LanguageThemeId;
  initialDifficulty?: ActivityDifficulty;
  assignment?: MissionAssignment | null;
  onMissionUpdated?: () => void;
  onExit?: () => void;
}

type LessonStep =
  | 'present'
  | 'match'
  | 'listen'
  | 'comprehension'
  | 'speak'
  | 'dialogue'
  | 'summary';

const STEP_LABELS: { id: LessonStep; label: string }[] = [
  { id: 'present', label: 'Aprender' },
  { id: 'match', label: 'Associar' },
  { id: 'listen', label: 'Escuta' },
  { id: 'comprehension', label: 'Pergunta' },
  { id: 'speak', label: 'Fala' },
  { id: 'dialogue', label: 'Diálogo' },
];

export function LanguagesHub({
  ownerUid,
  patient,
  petName,
  species,
  mascotImage,
  onAwardReward,
  initialLang,
  initialThemeId,
  initialDifficulty,
  assignment,
  onMissionUpdated,
  onExit,
}: LanguagesHubProps) {
  const [selectedLang, setSelectedLang] = useState<LanguageCode | null>(initialLang ?? null);
  const [showConversationTutor, setShowConversationTutor] = useState(false);
  const [activeTheme, setActiveTheme] = useState<LanguageThemeDef | null>(() => {
    if (!initialThemeId) return null;
    return LANGUAGE_THEMES.find((t) => t.id === initialThemeId) || null;
  });
  const [difficulty, setDifficulty] = useState<ActivityDifficulty>(initialDifficulty ?? 'facil');
  const [rate, setRate] = useState<number>(0.85);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [calmMode, setCalmMode] = useState(false);

  const [results, setResults] = useState<ActivityResult[]>([]);
  const [loadingResults, setLoadingResults] = useState(true);

  const loadResults = useCallback(async () => {
    if (!ownerUid) return;
    setLoadingResults(true);
    try {
      const list = await listActivityResults(ownerUid, patient?.id);
      setResults(
        list.filter((r) => r.activityId.startsWith('lang_') || r.metadata?.language === 'en' || r.metadata?.language === 'es')
      );
    } catch {
      setResults([]);
    } finally {
      setLoadingResults(false);
    }
  }, [ownerUid, patient?.id]);

  useEffect(() => {
    void loadResults();
  }, [loadResults]);

  useEffect(() => {
    foxAudio.setSpecies(species);
    foxAudio.configure({ enabled: soundEnabled, calmMode });
  }, [species, soundEnabled, calmMode]);

  const statsByLang = useMemo(() => {
    const calc = (lang: LanguageCode) => {
      const rows = results.filter(
        (r) => r.metadata?.language === lang || r.activityId.startsWith(`lang_${lang}_`)
      );
      const stars = rows.reduce((s, r) => s + (r.stars || 0), 0);
      const themesDone = new Set(
        rows.map((r) => String(r.metadata?.themeId || r.activityId.replace(`lang_${lang}_`, '')))
      );
      return { count: rows.length, stars, themesDone };
    };
    return { en: calc('en'), es: calc('es') };
  }, [results]);

  const patientAge = patient?.birthDate
    ? Math.max(0, Math.floor((Date.now() - new Date(patient.birthDate).getTime()) / 31557600000))
    : null;

  if (showConversationTutor && selectedLang) {
    return (
      <LanguageConversationTutor
        language={selectedLang}
        age={patientAge}
        mascotName={petName}
        onBack={() => setShowConversationTutor(false)}
      />
    );
  }

  if (activeTheme && selectedLang) {
    return (
      <LanguageLessonPlayer
        ownerUid={ownerUid}
        patient={patient}
        lang={selectedLang}
        theme={activeTheme}
        difficulty={difficulty}
        onChangeDifficulty={setDifficulty}
        rate={rate}
        onChangeRate={setRate}
        soundEnabled={soundEnabled}
        onToggleSound={() => setSoundEnabled((v) => !v)}
        calmMode={calmMode}
        onToggleCalm={() => setCalmMode((v) => !v)}
        petName={petName}
        species={species}
        mascotImage={mascotImage}
        assignment={assignment}
        onAwardReward={onAwardReward}
        onFinished={() => {
          void loadResults();
          onMissionUpdated?.();
        }}
        onBack={() => {
          if (onExit) {
            onExit();
          } else {
            setActiveTheme(null);
          }
        }}
        backLabel={onExit ? 'Voltar às missões' : 'Voltar às trilhas'}
      />
    );
  }

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="rounded-3xl bg-[#123F46] text-white p-5 sm:p-6 shadow-sm flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#21B8A8]">
            <Globe className="w-4 h-4" />
            <span>Trilhas de Idiomas Saluve Play</span>
          </div>
          <h2 className="font-display text-xl sm:text-2xl font-bold">
            Idiomas — Inglês e Espanhol com {petName}
          </h2>
          <p className="text-xs sm:text-sm text-white/80 max-w-2xl">
            Escuta, pronúncia guiada, associação com desenhos próprios, prática oral opcional e
            pequenos diálogos com reforço positivo.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setSoundEnabled((v) => !v)}
            aria-label={soundEnabled ? 'Desativar som' : 'Ativar som'}
            className="min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/15 hover:bg-white/25 text-xs font-bold cursor-pointer"
          >
            {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
            <span>{soundEnabled ? 'Som ligado' : 'Sem som'}</span>
          </button>
          <button
            type="button"
            onClick={() => setCalmMode((v) => !v)}
            aria-label={calmMode ? 'Desativar modo calmo' : 'Ativar modo calmo'}
            className={`min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer ${
              calmMode ? 'bg-[#21B8A8] text-white' : 'bg-white/15 hover:bg-white/25 text-white'
            }`}
          >
            <Wind className="w-4 h-4" />
            <span>Modo calmo</span>
          </button>
        </div>
      </div>

      {/* Two Clearly Separated Assistants */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {(['en', 'es'] as LanguageCode[]).map((code) => {
          const meta = LANGUAGE_META[code];
          const stat = statsByLang[code];
          const isSelected = selectedLang === code;
          return (
            <button
              key={code}
              type="button"
              onClick={() => {
                setSelectedLang(code);
                foxAudio.play('click');
                if (soundEnabled) speakInLanguage(meta.greeting, code, { rate, enabled: true });
              }}
              aria-label={`Abrir ${meta.assistantTitle}`}
              className={`text-left rounded-3xl p-5 sm:p-6 border-2 transition-all cursor-pointer flex flex-col justify-between gap-4 bg-white ${
                isSelected ? 'shadow-lg ring-4 ring-opacity-30' : 'border-[#CFE0DC] hover:shadow-md'
              }`}
              style={
                isSelected
                  ? { borderColor: meta.accent, boxShadow: `0 12px 30px -16px ${meta.accent}` }
                  : undefined
              }
            >
              <div className="flex items-start justify-between gap-3">
                <div className="space-y-1.5">
                  <span
                    className="inline-block px-2.5 py-0.5 rounded-lg text-[11px] font-bold text-white"
                    style={{ backgroundColor: meta.accent }}
                  >
                    {meta.badge}
                  </span>
                  <h3 className="font-display text-xl font-bold text-[#123F46]">
                    {meta.assistantTitle}
                  </h3>
                  <p className="text-xs text-[#385558] leading-relaxed">
                    {code === 'en'
                      ? 'Trilhas interativas em inglês com pronúncia lenta, escuta, fala opcional e diálogos.'
                      : 'Trilhas interativas em espanhol com pronúncia lenta, escuta, fala opcional e diálogos.'}
                  </p>
                </div>
                <img
                  src={mascotImage}
                  alt={`${petName} no ${meta.assistantTitle}`}
                  className="w-16 h-16 object-contain rounded-2xl border border-[#CFE0DC] bg-[#F7FBFA] p-1 shrink-0"
                />
              </div>

              <div className="pt-3 border-t border-[#E3ECE9] flex items-center justify-between gap-2 text-xs font-bold">
                <span className="text-[#385558] tabular-nums">
                  {loadingResults
                    ? 'Carregando progresso...'
                    : `${stat.themesDone.size}/9 temas · ${stat.count} lições`}
                </span>
                <span
                  className="inline-flex items-center gap-1"
                  style={{ color: meta.accent }}
                >
                  <Star className="w-3.5 h-3.5 fill-[#FFD34E] text-[#D97706]" />
                  {stat.stars} estrelas
                </span>
              </div>
            </button>
          );
        })}
      </div>

      {selectedLang && (
        <section className="rounded-3xl border-2 border-[#21B8A8] bg-[#F0FBF8] p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="space-y-1">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#168477]">AULA INTERATIVA COM A LUMI</span>
            <h3 className="font-display text-lg font-bold text-[#123F46]">
              Aprenda brincando em {selectedLang === 'en' ? 'inglês' : 'espanhol'}
            </h3>
            <p className="max-w-2xl text-xs leading-relaxed text-[#385558]">
              A Lumi, personagem infantil da Saluve, conduz a aula: explica em português, pronuncia a expressão, pede a repetição, escuta e corrige com gentileza.
              A voz pode ser ativada com autorização do responsável.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowConversationTutor(true)}
            className="min-h-[46px] shrink-0 rounded-xl bg-[#123F46] px-5 py-3 text-sm font-bold text-white hover:bg-[#1B5960]"
          >
            Aprender com a Lumi
          </button>
        </section>
      )}

      {/* Themed Tracks Grid for Selected Assistant */}
      {selectedLang && (
        <div className="space-y-4">
          <div className="bg-white border border-[#CFE0DC] rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="font-display text-base font-bold text-[#123F46]">
                {LANGUAGE_META[selectedLang].assistantTitle} — 9 trilhas temáticas
              </h3>
              <p className="text-xs text-[#385558]">
                Escolha um tema abaixo. O reconhecimento de voz usa apenas o recurso nativo do
                navegador (opcional e com sua permissão).
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="font-bold text-[#385558]">Nível:</span>
              {(['facil', 'medio', 'desafiador'] as ActivityDifficulty[]).map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => setDifficulty(d)}
                  className={`px-2.5 py-1 rounded-lg font-bold cursor-pointer ${
                    difficulty === d
                      ? 'bg-[#123F46] text-white'
                      : 'bg-[#EEF4F2] text-[#385558]'
                  }`}
                >
                  {d === 'facil' ? 'Fácil' : d === 'medio' ? 'Médio' : 'Desafiador'}
                </button>
              ))}
              <select
                value={rate}
                onChange={(e) => setRate(Number(e.target.value))}
                aria-label="Velocidade da pronúncia"
                className="px-2.5 py-1 rounded-lg border border-[#CFE0DC] bg-[#F7FBFA] font-bold text-[#123F46]"
              >
                <option value={0.65}>Voz lenta (0.65x)</option>
                <option value={0.85}>Voz normal (0.85x)</option>
                <option value={1.0}>Voz natural (1.0x)</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {LANGUAGE_THEMES.map((theme) => {
              const langMeta = LANGUAGE_META[selectedLang];
              const themeRuns = results.filter(
                (r) =>
                  (r.metadata?.language === selectedLang ||
                    r.activityId.startsWith(`lang_${selectedLang}_`)) &&
                  (r.metadata?.themeId === theme.id ||
                    r.activityId === `lang_${selectedLang}_${theme.id}`)
              );
              const done = themeRuns.length > 0;
              return (
                <div
                  key={theme.id}
                  className="bg-white border border-[#CFE0DC] rounded-3xl p-4 flex flex-col justify-between gap-3 hover:shadow-md transition-all"
                >
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className="px-2.5 py-0.5 rounded-lg text-[11px] font-bold"
                        style={{ backgroundColor: theme.bg, color: theme.color }}
                      >
                        {theme.label}
                      </span>
                      {done && (
                        <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#155B52]">
                          <CheckCircle2 className="w-3.5 h-3.5 text-[#21B8A8]" />
                          {themeRuns.length}x
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-3">
                      <LanguageSvgArt item={theme.items[0]} sizeClass="w-12 h-12 shrink-0" />
                      <div className="min-w-0">
                        <h4 className="font-display font-bold text-sm text-[#123F46] truncate">
                          {selectedLang === 'en' ? theme.titleEn : theme.titleEs}
                        </h4>
                        <p className="text-[11px] text-[#385558] line-clamp-2">
                          {theme.description}
                        </p>
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      foxAudio.play('click');
                      setActiveTheme(theme);
                    }}
                    aria-label={`${done ? 'Repetir' : 'Começar'} lição ${theme.label} em ${langMeta.shortLabel}`}
                    className="min-h-[40px] w-full inline-flex items-center justify-center gap-1.5 rounded-xl text-white text-xs font-bold cursor-pointer"
                    style={{ backgroundColor: langMeta.accent }}
                  >
                    {done ? <RotateCcw className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5 fill-current" />}
                    <span>{done ? 'Repetir lição' : 'Começar lição'}</span>
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

/* ============================================================================
 * INTERACTIVE 6-STAGE LESSON PLAYER
 * ============================================================================ */
interface LanguageLessonPlayerProps {
  ownerUid: string;
  patient: Patient | null;
  lang: LanguageCode;
  theme: LanguageThemeDef;
  difficulty: ActivityDifficulty;
  onChangeDifficulty: (d: ActivityDifficulty) => void;
  rate: number;
  onChangeRate: (r: number) => void;
  soundEnabled: boolean;
  onToggleSound: () => void;
  calmMode: boolean;
  onToggleCalm: () => void;
  petName: string;
  species: PetSpecies;
  mascotImage: string;
  assignment?: MissionAssignment | null;
  onAwardReward?: (xpDelta: number, foodKey: FoodKey) => void;
  onFinished: () => void;
  onBack: () => void;
  backLabel?: string;
}

function LanguageLessonPlayer({
  ownerUid,
  patient,
  lang,
  theme,
  difficulty,
  onChangeDifficulty,
  rate,
  onChangeRate,
  soundEnabled,
  onToggleSound,
  calmMode,
  onToggleCalm,
  petName,
  species,
  mascotImage,
  assignment,
  onAwardReward,
  onFinished,
  onBack,
  backLabel,
}: LanguageLessonPlayerProps) {
  const meta = LANGUAGE_META[lang];
  const lessonItems = useMemo(
    () => theme.items.slice(0, difficultyWordCount(difficulty)),
    [theme.items, difficulty]
  );

  const [step, setStep] = useState<LessonStep>('present');
  const [presentIdx, setPresentIdx] = useState(0);
  const [speech, setSpeech] = useState(speciesVoiceNote(species, lang));
  const [mistakes, setMistakes] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [oralAttempts, setOralAttempts] = useState(0);
  const [elapsedSec, setElapsedSec] = useState(0);

  // Match stage state
  const [matchLeft, setMatchLeft] = useState<string | null>(null);
  const [matchedIds, setMatchedIds] = useState<string[]>([]);
  const matchWords = useMemo(() => shuffleArray(lessonItems), [lessonItems]);

  // Listen stage state
  const listenTarget = lessonItems[Math.min(1, lessonItems.length - 1)];
  const listenOptions = useMemo(() => shuffleArray(lessonItems.slice(0, 4)), [lessonItems]);

  // Oral speech recognition state
  const speechSupported = useMemo(() => isSpeechRecognitionSupported(), []);
  const [listening, setListening] = useState(false);
  const [heardText, setHeardText] = useState<string | null>(null);
  const [oralFeedback, setOralFeedback] = useState<string | null>(null);
  const stopRecRef = useRef<(() => void) | null>(null);

  // Dialogue options
  const dialogueOptions = useMemo(
    () =>
      shuffleArray([
        theme.dialogue.answer[lang],
        ...theme.dialogue.distractors[lang],
      ]),
    [theme, lang]
  );

  // Persistence
  const [saving, setSaving] = useState(false);
  const [savedOk, setSavedOk] = useState(false);
  const persistedRef = useRef(false);
  const localCompletedRef = useRef(assignment?.completedCount ?? 0);

  useEffect(() => {
    localCompletedRef.current = assignment?.completedCount ?? 0;
  }, [assignment?.id, assignment?.completedCount]);

  useEffect(() => {
    if (step === 'summary') return;
    const t = window.setInterval(() => setElapsedSec((s) => s + 1), 1000);
    return () => window.clearInterval(t);
  }, [step]);

  useEffect(() => () => stopRecRef.current?.(), []);

  const say = useCallback(
    (text: string, customRate?: number) => {
      speakInLanguage(text, lang, { rate: customRate ?? rate, enabled: soundEnabled });
    },
    [lang, rate, soundEnabled]
  );

  const praise = () =>
    meta.praise[Math.floor(Math.random() * meta.praise.length)];

  const finishLesson = useCallback(
    async (bonusCorrect = 0) => {
      setStep('summary');
      foxAudio.play('celebrate');
      const totalCorrect = correctCount + bonusCorrect;
      const score = Math.round(Math.max(55, Math.min(100, 100 - mistakes * 6)));
      const stars = mistakes === 0 ? 3 : mistakes <= 3 ? 2 : 1;
      const points = Math.round(score * (difficulty === 'desafiador' ? 1.4 : difficulty === 'medio' ? 1.2 : 1));
      setSpeech(`${praise()} ${petName} comemorou com você!`);

      if (persistedRef.current || !patient) return;
      persistedRef.current = true;
      setSaving(true);
      try {
        await recordActivityResult(ownerUid, {
          patientId: patient.id,
          activityId: assignment?.activityId || `lang_${lang}_${theme.id}`,
          activityTitle: assignment?.activityTitle || `${meta.assistantTitle}: ${theme.label}`,
          category: assignment?.category || 'linguagem_alfabetizacao',
          assignmentId: assignment?.id,
          executionMode: oralAttempts > 0 ? 'independent' : 'guided',
          score,
          attempts: Math.max(1, totalCorrect + mistakes),
          promptLevel: mistakes <= 1 ? 'Independente' : 'Dica visual/auditiva',
          durationSec: Math.max(1, elapsedSec),
          points,
          stars,
          status: 'completed',
          metadata: {
            language: lang,
            themeId: theme.id,
            difficulty,
            oralAttempts,
            speechSupported,
            calmMode,
            species,
          },
        });
        if (assignment?.id) {
          const prevCount = localCompletedRef.current;
          await recordAssignmentRun(
            assignment.id,
            prevCount,
            assignment.targetTrials,
            false
          ).catch(() => {});
          localCompletedRef.current = prevCount + 1;
        }
        if (onAwardReward) onAwardReward(Math.max(8, Math.round(points * 0.2)), 'apple');
        setSavedOk(true);
        onFinished();
      } catch {
        persistedRef.current = false;
      } finally {
        setSaving(false);
      }
    },
    [
      correctCount,
      mistakes,
      difficulty,
      petName,
      patient,
      ownerUid,
      lang,
      theme,
      meta,
      oralAttempts,
      elapsedSec,
      speechSupported,
      calmMode,
      species,
      assignment,
      onAwardReward,
      onFinished,
    ]
  );

  const handleStartOral = (targetWord: string) => {
    setHeardText(null);
    setOralFeedback(null);
    if (!speechSupported) {
      setOralFeedback('Este navegador não oferece reconhecimento de voz. Você pode praticar em voz alta e avançar!');
      return;
    }
    setListening(true);
    setOralAttempts((n) => n + 1);
    stopRecRef.current = startOralRecognition(lang, {
      onResult: (transcript) => {
        setHeardText(transcript);
        const ev = evaluateSpokenAttempt(transcript, targetWord);
        if (ev.matched) {
          foxAudio.play('discover');
          setCorrectCount((c) => c + 1);
          setOralFeedback(`${praise()} Reconheci "${transcript}"!`);
          setSpeech(`${praise()} Muito bem!`);
        } else {
          foxAudio.play('retry');
          setOralFeedback(`Ouvi "${transcript}". Vamos tentar de novo devagar: "${targetWord}"!`);
        }
      },
      onError: (reason) => {
        if (reason === 'not-allowed') {
          setOralFeedback('Permissão do microfone negada. Sem problema — continue praticando ouvindo!');
        } else {
          setOralFeedback('Não deu para ouvir agora. Tente de novo ou avance tranquilamente.');
        }
      },
      onEnd: () => {
        setListening(false);
      },
    });
  };

  const currentItem = lessonItems[presentIdx] || lessonItems[0];
  const compAnswerItem = theme.items.find((i) => i.id === theme.question.answerItemId) || lessonItems[0];
  const compOptions = useMemo(() => {
    const base = lessonItems.includes(compAnswerItem)
      ? lessonItems.slice(0, 4)
      : [compAnswerItem, ...lessonItems.slice(0, 3)];
    return shuffleArray(base);
  }, [lessonItems, compAnswerItem]);

  return (
    <div className="space-y-4">
      {/* Lesson Top Bar */}
      <div className="rounded-3xl bg-[#123F46] text-white p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => {
              stopRecRef.current?.();
              onBack();
            }}
            aria-label="Voltar às trilhas de idiomas"
            className="w-9 h-9 rounded-xl bg-white/15 hover:bg-white/25 flex items-center justify-center cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div>
            <span
              className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md text-white"
              style={{ backgroundColor: meta.accent }}
            >
              {meta.assistantTitle} · {theme.label}
            </span>
            <h3 className="font-display text-lg font-bold mt-0.5">
              {lang === 'en' ? theme.titleEn : theme.titleEs}
            </h3>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 text-xs">
          <select
            value={difficulty}
            onChange={(e) => onChangeDifficulty(e.target.value as ActivityDifficulty)}
            aria-label="Ajustar dificuldade"
            className="px-2.5 py-1.5 rounded-xl bg-white/15 text-white font-bold border border-white/20"
          >
            <option value="facil" className="text-[#123F46]">Fácil</option>
            <option value="medio" className="text-[#123F46]">Médio</option>
            <option value="desafiador" className="text-[#123F46]">Desafiador</option>
          </select>
          <select
            value={rate}
            onChange={(e) => onChangeRate(Number(e.target.value))}
            aria-label="Velocidade da voz"
            className="px-2.5 py-1.5 rounded-xl bg-white/15 text-white font-bold border border-white/20"
          >
            <option value={0.65} className="text-[#123F46]">0.65x</option>
            <option value={0.85} className="text-[#123F46]">0.85x</option>
            <option value={1.0} className="text-[#123F46]">1.0x</option>
          </select>
          <button
            type="button"
            onClick={onToggleSound}
            aria-label={soundEnabled ? 'Silenciar' : 'Ativar som'}
            className="w-9 h-9 rounded-xl bg-white/15 hover:bg-white/25 flex items-center justify-center cursor-pointer"
          >
            {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
          </button>
          <button
            type="button"
            onClick={onToggleCalm}
            aria-label="Alternar modo calmo"
            className={`w-9 h-9 rounded-xl flex items-center justify-center cursor-pointer ${
              calmMode ? 'bg-[#21B8A8]' : 'bg-white/15 hover:bg-white/25'
            }`}
          >
            <Wind className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Stage Stepper */}
      {step !== 'summary' && (
        <div className="flex items-center gap-1.5 overflow-x-auto saluve-scroll-x pb-1">
          {STEP_LABELS.map((s) => {
            const active = step === s.id;
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => setStep(s.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap cursor-pointer ${
                  active
                    ? 'text-white shadow-sm'
                    : 'bg-white border border-[#CFE0DC] text-[#385558]'
                }`}
                style={active ? { backgroundColor: meta.accent } : undefined}
              >
                {s.label}
              </button>
            );
          })}
        </div>
      )}

      {/* Mascot Balloon */}
      <div className="flex items-center gap-3.5 bg-white border border-[#CFE0DC] rounded-2xl p-3.5">
        <img
          src={mascotImage}
          alt={`${petName} (${SPECIES_FRIENDLY_NAME[species]})`}
          className={`w-14 h-14 object-contain rounded-2xl border border-[#CFE0DC] bg-[#F7FBFA] p-1 shrink-0 ${
            calmMode ? '' : 'animate-float-gentle'
          }`}
        />
        <div className="flex-1 min-w-0">
          <p className="text-[11px] font-bold uppercase tracking-wider" style={{ color: meta.accent }}>
            {petName} · {meta.badge}
          </p>
          <p className="text-xs sm:text-sm font-semibold text-[#123F46] mt-0.5">{speech}</p>
        </div>
        <span className="text-xs font-bold text-[#5D7B7E] tabular-nums">{elapsedSec}s</span>
      </div>

      {/* Lesson Card Content */}
      <div className="bg-white border border-[#CFE0DC] rounded-3xl p-5 sm:p-6 space-y-5">
        {/* 1. PRESENT & PRONOUNCE */}
        {step === 'present' && currentItem && (
          <div className="space-y-4 text-center">
            <p className="text-xs font-bold text-[#5D7B7E]">
              Palavra {presentIdx + 1} de {lessonItems.length}
            </p>
            <div className="flex flex-col items-center gap-3">
              <LanguageSvgArt item={currentItem} sizeClass="w-24 h-24" />
              <div>
                <h4 className="font-display text-3xl font-bold text-[#123F46]">
                  {itemWord(currentItem, lang)}
                </h4>
                <p className="text-xs font-semibold text-[#5D7B7E] mt-1">
                  Em português: <strong className="text-[#123F46]">{currentItem.pt}</strong> · Como soa:{' '}
                  <em>{itemPhonetic(currentItem, lang)}</em>
                </p>
                <p className="text-sm font-medium text-[#385558] mt-2">
                  "{itemSentence(currentItem, lang)}"
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-2">
              <button
                type="button"
                onClick={() => say(itemWord(currentItem, lang))}
                aria-label="Ouvir pronúncia"
                className="min-h-[42px] inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-white text-xs font-bold cursor-pointer"
                style={{ backgroundColor: meta.accent }}
              >
                <Volume2 className="w-4 h-4" /> Ouvir
              </button>
              <button
                type="button"
                onClick={() => say(itemWord(currentItem, lang), 0.6)}
                aria-label="Ouvir bem devagar"
                className="min-h-[42px] inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#EEF4F2] text-[#123F46] text-xs font-bold cursor-pointer"
              >
                <Headphones className="w-4 h-4" /> Ouvir devagar
              </button>
              <button
                type="button"
                onClick={() => say(itemSentence(currentItem, lang))}
                className="min-h-[42px] inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-[#CFE0DC] text-[#123F46] text-xs font-bold cursor-pointer"
              >
                Ouvir frase
              </button>
            </div>

            <div className="pt-2 flex items-center justify-between gap-2">
              <button
                type="button"
                disabled={presentIdx === 0}
                onClick={() => setPresentIdx((i) => Math.max(0, i - 1))}
                className="min-h-[40px] px-4 py-2 rounded-xl border border-[#CFE0DC] text-xs font-bold text-[#385558] disabled:opacity-40 cursor-pointer"
              >
                Anterior
              </button>
              <button
                type="button"
                onClick={() => {
                  if (presentIdx + 1 < lessonItems.length) {
                    setPresentIdx((i) => i + 1);
                  } else {
                    setStep('match');
                    setSpeech('Agora associe cada desenho à palavra correta!');
                  }
                }}
                className="min-h-[40px] px-5 py-2 rounded-xl bg-[#123F46] text-white text-xs font-bold cursor-pointer"
              >
                {presentIdx + 1 < lessonItems.length ? 'Próxima palavra' : 'Ir para Associar'}
              </button>
            </div>
          </div>
        )}

        {/* 2. MATCH IMAGE <-> WORD */}
        {step === 'match' && (
          <div className="space-y-4">
            <p className="text-sm font-semibold text-[#123F46] text-center">
              Toque em uma ilustração à esquerda e depois na palavra certa em{' '}
              {lang === 'en' ? 'inglês' : 'espanhol'}.
            </p>
            <div className="grid grid-cols-2 gap-4 max-w-lg mx-auto">
              <div className="space-y-2.5">
                {lessonItems.map((it) => {
                  const done = matchedIds.includes(it.id);
                  const sel = matchLeft === it.id;
                  return (
                    <button
                      key={`art-${it.id}`}
                      type="button"
                      disabled={done}
                      onClick={() => {
                        foxAudio.play('click');
                        setMatchLeft(it.id);
                      }}
                      aria-label={`Desenho de ${it.pt}`}
                      className={`w-full p-2.5 rounded-2xl border-2 flex items-center justify-center gap-2 cursor-pointer ${
                        done
                          ? 'bg-[#E4F8F5] border-[#21B8A8] opacity-75'
                          : sel
                            ? 'bg-[#FFF6D6] border-[#FF9848]'
                            : 'bg-white border-[#CFE0DC]'
                      }`}
                    >
                      <LanguageSvgArt item={it} sizeClass="w-11 h-11" />
                      {done && <Check className="w-4 h-4 text-[#155B52]" />}
                    </button>
                  );
                })}
              </div>
              <div className="space-y-2.5">
                {matchWords.map((it) => {
                  const done = matchedIds.includes(it.id);
                  return (
                    <button
                      key={`wd-${it.id}`}
                      type="button"
                      disabled={done}
                      onClick={() => {
                        if (!matchLeft) return;
                        if (matchLeft === it.id) {
                          foxAudio.play('sorter_fit');
                          say(itemWord(it, lang));
                          const next = [...matchedIds, it.id];
                          setMatchedIds(next);
                          setMatchLeft(null);
                          setCorrectCount((c) => c + 1);
                          setSpeech(`${praise()} "${itemWord(it, lang)}" = ${it.pt}!`);
                          if (next.length >= lessonItems.length) {
                            window.setTimeout(() => {
                              setStep('listen');
                              setSpeech('Ouça a palavra e toque no desenho correspondente!');
                            }, 700);
                          }
                        } else {
                          foxAudio.play('retry');
                          setMistakes((m) => m + 1);
                          setSpeech('Quase! Tente outro par com calma.');
                        }
                      }}
                      className={`w-full min-h-[64px] px-3 py-2 rounded-2xl border-2 font-display font-bold text-sm cursor-pointer ${
                        done
                          ? 'bg-[#E4F8F5] border-[#21B8A8] text-[#155B52]'
                          : 'bg-[#F7FBFA] border-[#CFE0DC] text-[#123F46] hover:border-[#21B8A8]'
                      }`}
                    >
                      {itemWord(it, lang)}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* 3. LISTENING GAME */}
        {step === 'listen' && listenTarget && (
          <div className="space-y-4 text-center">
            <p className="text-sm font-semibold text-[#123F46]">
              Ouça e toque no desenho que combina com a palavra!
            </p>
            <button
              type="button"
              onClick={() => say(itemWord(listenTarget, lang))}
              aria-label="Ouvir palavra do desafio"
              className="min-h-[48px] inline-flex items-center gap-2 px-6 py-2.5 rounded-2xl text-white font-bold text-sm shadow-sm cursor-pointer"
              style={{ backgroundColor: meta.accent }}
            >
              <Headphones className="w-5 h-5" />
              <span>Ouvir palavra</span>
            </button>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 max-w-xl mx-auto">
              {listenOptions.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => {
                    if (opt.id === listenTarget.id) {
                      foxAudio.play('discover');
                      setCorrectCount((c) => c + 1);
                      setSpeech(`${praise()} Você ouviu "${itemWord(listenTarget, lang)}"!`);
                      window.setTimeout(() => setStep('comprehension'), 700);
                    } else {
                      foxAudio.play('retry');
                      setMistakes((m) => m + 1);
                      setSpeech('Ouça de novo com calma e tente outra imagem!');
                    }
                  }}
                  aria-label={`Selecionar imagem: ${opt.pt}`}
                  className="p-4 rounded-2xl border-2 border-[#CFE0DC] hover:border-[#21B8A8] bg-[#F7FBFA] flex flex-col items-center gap-2 cursor-pointer"
                >
                  <LanguageSvgArt item={opt} sizeClass="w-16 h-16" />
                </button>
              ))}
            </div>
          </div>
        )}

        {/* 4. COMPREHENSION QUESTION */}
        {step === 'comprehension' && (
          <div className="space-y-4 text-center">
            <p className="font-display text-lg font-bold text-[#123F46]">
              {theme.question[lang]}
            </p>
            <button
              type="button"
              onClick={() => say(theme.question[lang])}
              className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-xl bg-[#EEF4F2] text-xs font-bold text-[#123F46] cursor-pointer"
            >
              <Volume2 className="w-4 h-4" /> Ouvir pergunta
            </button>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 max-w-xl mx-auto">
              {compOptions.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => {
                    if (opt.id === compAnswerItem.id) {
                      foxAudio.play('discover');
                      setCorrectCount((c) => c + 1);
                      setSpeech(`${praise()} Resposta certa: ${itemWord(opt, lang)}!`);
                      window.setTimeout(() => setStep('speak'), 700);
                    } else {
                      foxAudio.play('retry');
                      setMistakes((m) => m + 1);
                      setSpeech('Boa tentativa! Ouça a pergunta novamente.');
                    }
                  }}
                  className="p-3 rounded-2xl border-2 border-[#CFE0DC] hover:border-[#21B8A8] bg-white flex flex-col items-center gap-2 font-bold text-xs text-[#123F46] cursor-pointer"
                >
                  <LanguageSvgArt item={opt} sizeClass="w-12 h-12" />
                  <span>{itemWord(opt, lang)}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* 5. ORAL REPETITION (OPTIONAL + GRACEFUL FALLBACK) */}
        {step === 'speak' && lessonItems[0] && (
          <div className="space-y-4 text-center max-w-lg mx-auto">
            <LanguageSvgArt item={lessonItems[0]} sizeClass="w-20 h-20 mx-auto" />
            <div>
              <p className="text-xs font-bold text-[#5D7B7E] uppercase">Prática oral opcional</p>
              <h4 className="font-display text-3xl font-bold text-[#123F46] mt-1">
                {itemWord(lessonItems[0], lang)}
              </h4>
              <p className="text-xs text-[#385558] mt-1">
                O reconhecimento de voz usa o serviço nativo do seu navegador com sua permissão —
                não gravamos nem enviamos áudio para servidores externos.
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-2.5">
              <button
                type="button"
                onClick={() => say(itemWord(lessonItems[0], lang), 0.7)}
                className="min-h-[44px] inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#EEF4F2] text-[#123F46] text-xs font-bold cursor-pointer"
              >
                <Volume2 className="w-4 h-4" /> Ouvir modelo
              </button>
              <button
                type="button"
                onClick={() => handleStartOral(itemWord(lessonItems[0], lang))}
                disabled={listening}
                aria-label="Falar palavra no microfone"
                className={`min-h-[44px] inline-flex items-center gap-1.5 px-5 py-2 rounded-xl text-white text-xs font-bold cursor-pointer ${
                  listening ? 'bg-[#FF6F61]' : ''
                }`}
                style={!listening ? { backgroundColor: meta.accent } : undefined}
              >
                {speechSupported ? <Mic className="w-4 h-4" /> : <MicOff className="w-4 h-4" />}
                <span>{listening ? 'Ouvindo...' : 'Falar agora'}</span>
              </button>
            </div>

            {oralFeedback && (
              <div className="px-4 py-3 rounded-2xl bg-[#F7FBFA] border border-[#CFE0DC] text-xs font-semibold text-[#123F46]">
                {oralFeedback}
                {heardText && <span className="block text-[11px] text-[#5D7B7E] mt-1">Ouvido: "{heardText}"</span>}
              </div>
            )}

            <button
              type="button"
              onClick={() => setStep('dialogue')}
              className="min-h-[42px] px-6 py-2 rounded-xl bg-[#123F46] text-white text-xs font-bold cursor-pointer"
            >
              Continuar para o diálogo
            </button>
          </div>
        )}

        {/* 6. COMPLETE THE DIALOGUE */}
        {step === 'dialogue' && (
          <div className="space-y-4 max-w-lg mx-auto">
            <div className="text-center space-y-1">
              <span className="inline-flex items-center gap-1 text-xs font-bold text-[#21B8A8]">
                <MessageSquare className="w-4 h-4" /> {theme.dialogue.contextPt}
              </span>
              <div className="mt-2 rounded-2xl bg-[#F2FBF9] border border-[#21B8A8]/40 p-4 space-y-2">
                <p className="font-display text-lg font-bold text-[#123F46]">
                  {petName}: "{theme.dialogue.speakerA[lang]}"
                </p>
                <button
                  type="button"
                  onClick={() => say(theme.dialogue.speakerA[lang])}
                  className="inline-flex items-center gap-1 px-3 py-1 rounded-xl bg-white border border-[#CFE0DC] text-xs font-bold text-[#123F46] cursor-pointer"
                >
                  <Volume2 className="w-3.5 h-3.5" /> Ouvir fala
                </button>
              </div>
            </div>

            <p className="text-xs font-bold text-[#385558] text-center">
              {theme.dialogue.blankHintPt}
            </p>
            <div className="space-y-2">
              {dialogueOptions.map((opt) => (
                <button
                  key={opt}
                  type="button"
                  onClick={() => {
                    if (opt === theme.dialogue.answer[lang]) {
                      say(opt);
                      void finishLesson(1);
                    } else {
                      foxAudio.play('retry');
                      setMistakes((m) => m + 1);
                      setSpeech('Essa resposta não combina com a conversa. Tente outra!');
                    }
                  }}
                  className="w-full min-h-[52px] px-4 py-3 rounded-2xl border-2 border-[#CFE0DC] hover:border-[#21B8A8] bg-white text-sm font-bold text-[#123F46] text-left cursor-pointer"
                >
                  {opt}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* SUMMARY */}
        {step === 'summary' && (
          <div className="text-center space-y-4 py-4">
            <div className="flex items-center justify-center gap-2">
              {[1, 2, 3].map((n) => (
                <Star
                  key={n}
                  className={`w-10 h-10 ${
                    n <= (mistakes === 0 ? 3 : mistakes <= 3 ? 2 : 1)
                      ? 'fill-[#FFD34E] text-[#D97706]'
                      : 'text-[#CFE0DC]'
                  }`}
                />
              ))}
            </div>
            <h4 className="font-display text-2xl font-bold text-[#123F46]">
              {praise()} Lição concluída!
            </h4>
            <p className="text-xs sm:text-sm text-[#385558]">
              {saving
                ? 'Salvando progresso no histórico...'
                : savedOk
                  ? 'Progresso salvo em activity_results!'
                  : 'Você praticou com sucesso!'}
            </p>
            <div className="flex flex-wrap items-center justify-center gap-2.5">
              <button
                type="button"
                onClick={() => {
                  persistedRef.current = false;
                  setSavedOk(false);
                  setPresentIdx(0);
                  setMatchedIds([]);
                  setMistakes(0);
                  setCorrectCount(0);
                  setElapsedSec(0);
                  setStep('present');
                }}
                className="min-h-[42px] inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-[#123F46] text-[#123F46] text-xs font-bold cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" /> Repetir lição
              </button>
              <button
                type="button"
                onClick={onBack}
                className="min-h-[42px] inline-flex items-center gap-1.5 px-5 py-2 rounded-xl text-white text-xs font-bold cursor-pointer"
                style={{ backgroundColor: meta.accent }}
              >
                <Sparkles className="w-4 h-4" /> {backLabel || 'Voltar às trilhas'}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
