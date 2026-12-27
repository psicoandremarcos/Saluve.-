import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Award,
  CheckCircle2,
  Lightbulb,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
  Star,
  Volume2,
  VolumeX,
  Wind,
  X,
} from 'lucide-react';
import type {
  ActivityDifficulty,
  FoodKey,
  MissionAssignment,
  Patient,
  PetSpecies,
} from '../../types/saluve';
import { foxAudio, speakPtBr } from '../../lib/foxAudio';
import {
  computeRunMetrics,
  difficultyLabel,
  GAME_KIND_META,
  resolveGameKind,
  SPECIES_FRIENDLY_NAME,
  suggestNextDifficulty,
  type ComputedRunMetrics,
  type GameEngineCallbacks,
  type PlayableActivity,
} from '../../lib/activityGameEngine';
import { recordActivityResult, recordAssignmentRun } from '../../lib/activitiesService';
import {
  AttentionFindEngine,
  MemoryPairsEngine,
  PuzzleSlotsEngine,
  WordSearchEngine,
} from './games/InteractiveBoardGames';
import {
  AssociationEngine,
  LanguagePlayEngine,
  LogicClassifyEngine,
  MathVisualEngine,
  SequencePatternEngine,
  SocioemotionalEngine,
} from './games/CognitiveSkillGames';

interface ActivityGameRunnerProps {
  ownerUid: string;
  patient: Patient | null;
  activity: PlayableActivity;
  assignment?: MissionAssignment | null;
  petName: string;
  species: PetSpecies;
  mascotImage: string;
  onAwardReward?: (xpDelta: number, foodKey: FoodKey) => void;
  onResultSaved: () => void;
  onClose: () => void;
}

type RunnerPhase = 'playing' | 'paused' | 'confirm_exit' | 'finished';

export function ActivityGameRunner({
  ownerUid,
  patient,
  activity,
  assignment,
  petName,
  species,
  mascotImage,
  onAwardReward,
  onResultSaved,
  onClose,
}: ActivityGameRunnerProps) {
  const gameKind = useMemo(() => resolveGameKind(activity), [activity]);
  const gameMeta = GAME_KIND_META[gameKind];

  const [difficulty, setDifficulty] = useState<ActivityDifficulty>(activity.difficulty);
  const [calmMode, setCalmMode] = useState<boolean>(
    Boolean(activity.sensoryProfile?.lowStimulus || activity.sensoryProfile?.reduceSounds)
  );
  const [soundEnabled, setSoundEnabled] = useState<boolean>(
    !activity.sensoryProfile?.reduceSounds
  );
  const [voiceEnabled, setVoiceEnabled] = useState<boolean>(false);
  const [phase, setPhase] = useState<RunnerPhase>('playing');

  const [progressDone, setProgressDone] = useState(0);
  const [progressTotal, setProgressTotal] = useState(1);
  const [mistakes, setMistakes] = useState(0);
  const [hintsUsed, setHintsUsed] = useState(0);
  const [hintSignal, setHintSignal] = useState(0);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [speech, setSpeech] = useState<string>(activity.instructions);
  const [runKey, setRunKey] = useState(1);

  const [summary, setSummary] = useState<ComputedRunMetrics | null>(null);
  const [saving, setSaving] = useState(false);
  const [savedOk, setSavedOk] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const persistedRef = useRef(false);
  const localCompletedRef = useRef(assignment?.completedCount ?? 0);

  useEffect(() => {
    localCompletedRef.current = assignment?.completedCount ?? 0;
  }, [assignment?.id, assignment?.completedCount]);

  // Sync audio engine preferences gently
  useEffect(() => {
    foxAudio.setSpecies(species);
    foxAudio.configure({ enabled: soundEnabled, calmMode });
  }, [species, soundEnabled, calmMode]);

  // Welcome narration if voiceEnabled is turned on
  useEffect(() => {
    if (voiceEnabled && phase === 'playing') {
      speakPtBr(`${activity.title}. ${activity.instructions}`, species, true, 0.85);
    }
  }, [voiceEnabled, activity.title, activity.instructions, species]);

  // Elapsed timer freezes while paused/confirming/finished
  useEffect(() => {
    if (phase !== 'playing') return;
    const t = window.setInterval(() => setElapsedSec((s) => s + 1), 1000);
    return () => window.clearInterval(t);
  }, [phase]);

  // Keyboard Escape toggles pause/exit safely
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setPhase((prev) => (prev === 'playing' ? 'paused' : prev === 'paused' ? 'playing' : prev));
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const persistResult = useCallback(
    async (metrics: ComputedRunMetrics, correctCount: number, isPartial: boolean) => {
      if (persistedRef.current) return;
      if (!patient) {
        setSaveError('Sem paciente selecionado — resultado exibido apenas nesta tela.');
        return;
      }
      persistedRef.current = true;
      setSaving(true);
      setSaveError(null);
      try {
        await recordActivityResult(ownerUid, {
          patientId: patient.id,
          activityId: activity.id,
          activityTitle: activity.title,
          category: activity.category,
          assignmentId: assignment?.id || activity.assignmentId,
          executionMode: hintsUsed > 0 ? 'guided' : 'independent',
          score: metrics.score,
          attempts: Math.max(1, correctCount + mistakes),
          promptLevel: metrics.promptLevel,
          durationSec: Math.max(1, elapsedSec),
          points: metrics.points,
          stars: metrics.stars,
          status: isPartial ? 'partial' : 'completed',
          metadata: {
            gameKind,
            difficulty,
            hintsUsed,
            mistakes,
            species,
            calmMode,
          },
        });

        const targetAsgId = assignment?.id || activity.assignmentId;
        if (targetAsgId) {
          const prevCount = localCompletedRef.current;
          await recordAssignmentRun(
            targetAsgId,
            prevCount,
            assignment?.targetTrials,
            isPartial
          ).catch(() => {});
          if (!isPartial) localCompletedRef.current = prevCount + 1;
        }

        if (!isPartial && onAwardReward) {
          onAwardReward(Math.max(5, Math.round(metrics.points * 0.2)), metrics.rewardFood);
        }

        setSavedOk(true);
        onResultSaved();
      } catch {
        persistedRef.current = false;
        setSaveError('Não foi possível gravar o resultado no Firestore.');
      } finally {
        setSaving(false);
      }
    },
    [
      patient,
      ownerUid,
      activity,
      assignment,
      hintsUsed,
      mistakes,
      elapsedSec,
      gameKind,
      difficulty,
      species,
      calmMode,
      onAwardReward,
      onResultSaved,
    ]
  );

  const callbacks = useMemo<GameEngineCallbacks>(
    () => ({
      onProgress: (done, total) => {
        setProgressDone(done);
        setProgressTotal(Math.max(1, total));
      },
      onMistake: (tip) => {
        setMistakes((m) => m + 1);
        setSpeech(tip);
        if (voiceEnabled) speakPtBr(tip, species, true, 0.85);
      },
      onCorrect: (msg) => {
        setSpeech(msg);
        if (voiceEnabled) speakPtBr(msg, species, true, 0.85);
      },
      onHintUsed: (_tier, tip) => {
        setHintsUsed((h) => h + 1);
        setSpeech(tip);
        if (voiceEnabled) speakPtBr(tip, species, true, 0.85);
      },
      onFinish: (correctCount, totalGoals) => {
        const metrics = computeRunMetrics({
          correctCount,
          totalGoals,
          mistakes,
          hintsUsed,
          difficulty,
          activity,
          partial: false,
        });
        setSummary(metrics);
        setPhase('finished');
        setSpeech(`Parabéns! ${petName} comemorou muito com você!`);
        foxAudio.play('celebrate');
        void persistResult(metrics, correctCount, false);
      },
    }),
    [mistakes, hintsUsed, difficulty, activity, petName, species, voiceEnabled, persistResult]
  );

  const handleSavePartialAndExit = async () => {
    if (progressDone > 0 && !persistedRef.current) {
      const metrics = computeRunMetrics({
        correctCount: progressDone,
        totalGoals: progressTotal,
        mistakes,
        hintsUsed,
        difficulty,
        activity,
        partial: true,
      });
      await persistResult(metrics, progressDone, true);
    }
    onClose();
  };

  const handleRestart = (nextDiff?: ActivityDifficulty) => {
    if (nextDiff) setDifficulty(nextDiff);
    persistedRef.current = false;
    setSummary(null);
    setSavedOk(false);
    setSaveError(null);
    setMistakes(0);
    setHintsUsed(0);
    setHintSignal(0);
    setElapsedSec(0);
    setProgressDone(0);
    setSpeech(activity.instructions);
    setPhase('playing');
    setRunKey((k) => k + 1);
  };

  const suggestedDiff = summary ? suggestNextDifficulty(difficulty, mistakes, hintsUsed) : null;
  const pct = Math.min(100, Math.round((progressDone / Math.max(1, progressTotal)) * 100));

  const engineProps = {
    activity,
    difficulty,
    calmMode,
    voiceEnabled,
    species,
    petName,
    hintSignal,
    callbacks,
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Atividade: ${activity.title}`}
      className="fixed inset-0 z-50 bg-[#123F46]/75 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4"
    >
      <div className="bg-white rounded-3xl w-full max-w-3xl max-h-[94vh] flex flex-col overflow-hidden shadow-2xl border-2 border-[#21B8A8]/35">
        {/* Top Bar (Saluve 2.0) */}
        <div className="bg-[#123F46] text-white px-4 sm:px-6 py-3.5 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-bold">
              <span
                className="px-2 py-0.5 rounded-lg text-white"
                style={{ backgroundColor: gameMeta.color }}
              >
                {gameMeta.label}
              </span>
              <span className="text-white/75">{activity.skillArea}</span>
            </div>
            <h2 className="font-display font-bold text-base sm:text-lg truncate mt-0.5">
              {activity.title}
            </h2>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => setSoundEnabled((v) => !v)}
              aria-label={soundEnabled ? 'Desativar sons' : 'Ativar sons'}
              title={soundEnabled ? 'Desativar sons' : 'Ativar sons'}
              className="w-9 h-9 rounded-xl bg-white/15 hover:bg-white/25 flex items-center justify-center cursor-pointer"
            >
              {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
            </button>
            <button
              type="button"
              onClick={() => setCalmMode((v) => !v)}
              aria-label={calmMode ? 'Desativar modo calmo' : 'Ativar modo calmo'}
              title="Modo calmo (estímulo reduzido)"
              className={`w-9 h-9 rounded-xl flex items-center justify-center cursor-pointer ${
                calmMode ? 'bg-[#21B8A8] text-white' : 'bg-white/15 hover:bg-white/25 text-white'
              }`}
            >
              <Wind className="w-4 h-4" />
            </button>
            {phase === 'playing' && (
              <button
                type="button"
                onClick={() => setPhase('paused')}
                aria-label="Pausar atividade"
                title="Pausar"
                className="w-9 h-9 rounded-xl bg-white/15 hover:bg-white/25 flex items-center justify-center cursor-pointer"
              >
                <Pause className="w-4 h-4" />
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                if (phase === 'finished') onClose();
                else setPhase('confirm_exit');
              }}
              aria-label="Fechar atividade"
              className="w-9 h-9 rounded-xl bg-white/15 hover:bg-[#FF6F61] flex items-center justify-center cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Adjustable Difficulty + Progress Strip */}
        <div className="bg-[#F2FBF9] border-b border-[#CFE0DC] px-4 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-1.5" role="group" aria-label="Dificuldade">
            <span className="font-bold text-[#385558] mr-1">Nível:</span>
            {(['facil', 'medio', 'desafiador'] as ActivityDifficulty[]).map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => {
                  setDifficulty(d);
                  setRunKey((k) => k + 1);
                  setProgressDone(0);
                }}
                className={`px-2.5 py-1 rounded-lg font-bold text-[11px] cursor-pointer transition-all ${
                  difficulty === d
                    ? 'bg-[#123F46] text-white'
                    : 'bg-white text-[#385558] border border-[#CFE0DC] hover:border-[#21B8A8]'
                }`}
              >
                {difficultyLabel(d)}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-3 tabular-nums font-bold text-[#123F46]">
            <span>{progressDone}/{progressTotal}</span>
            <span className="text-[#5D7B7E]">{elapsedSec}s</span>
            <button
              type="button"
              onClick={() => setVoiceEnabled((v) => !v)}
              className={`px-2.5 py-1 rounded-lg text-[11px] border cursor-pointer ${
                voiceEnabled
                  ? 'bg-[#21B8A8] text-white border-[#21B8A8]'
                  : 'bg-white text-[#385558] border-[#CFE0DC]'
              }`}
            >
              {voiceEnabled ? 'Voz ativa' : 'Ativar voz'}
            </button>
          </div>
        </div>

        {/* Slim Progress Bar */}
        <div className="h-1.5 bg-[#E3ECE9] w-full">
          <div
            className={`h-full bg-[#21B8A8] ${calmMode ? '' : 'transition-all duration-300'}`}
            style={{ width: `${phase === 'finished' ? 100 : pct}%` }}
          />
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-5 relative">
          {/* Mascot Speech Companion (all 6 species equal) */}
          <div className="flex items-center gap-3.5 bg-[#F7FBFA] border border-[#CFE0DC] rounded-2xl p-3">
            <img
              src={mascotImage}
              alt={`${petName} (${SPECIES_FRIENDLY_NAME[species]})`}
              className={`w-14 h-14 sm:w-16 sm:h-16 object-contain rounded-2xl bg-white border border-[#CFE0DC] p-1 shrink-0 ${
                calmMode ? '' : 'animate-float-gentle'
              }`}
            />
            <div className="flex-1 min-w-0">
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#21B8A8]">
                {petName} · {SPECIES_FRIENDLY_NAME[species]}
              </p>
              <p className="text-xs sm:text-sm font-semibold text-[#123F46] leading-snug mt-0.5">
                {speech}
              </p>
            </div>
            {phase === 'playing' && (
              <button
                type="button"
                onClick={() => setHintSignal((n) => n + 1)}
                aria-label="Pedir dica progressiva"
                className="shrink-0 min-h-[40px] inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#FFF6D6] border border-[#FF9848] text-[#8A530C] hover:bg-[#FFEDC0] text-xs font-bold cursor-pointer"
              >
                <Lightbulb className="w-4 h-4" />
                <span className="hidden sm:inline">Dica</span>
              </button>
            )}
          </div>

          {/* Active Game Engine */}
          {phase !== 'finished' && (
            <div key={runKey}>
              {gameKind === 'memory_pairs' && <MemoryPairsEngine {...engineProps} />}
              {gameKind === 'puzzle_slots' && <PuzzleSlotsEngine {...engineProps} />}
              {gameKind === 'word_search' && <WordSearchEngine {...engineProps} />}
              {gameKind === 'attention_find' && <AttentionFindEngine {...engineProps} />}
              {gameKind === 'sequence_pattern' && <SequencePatternEngine {...engineProps} />}
              {gameKind === 'association' && <AssociationEngine {...engineProps} />}
              {gameKind === 'language_play' && <LanguagePlayEngine {...engineProps} />}
              {gameKind === 'math_visual' && <MathVisualEngine {...engineProps} />}
              {gameKind === 'logic_classify' && <LogicClassifyEngine {...engineProps} />}
              {gameKind === 'socioemotional' && <SocioemotionalEngine {...engineProps} />}
            </div>
          )}

          {/* Completion Screen */}
          {phase === 'finished' && summary && (
            <div className="rounded-3xl bg-gradient-to-br from-[#E4F8F5] via-white to-[#FFF6D6] border-2 border-[#21B8A8]/50 p-6 text-center space-y-4">
              <div className="flex items-center justify-center gap-2">
                {[1, 2, 3].map((n) => (
                  <Star
                    key={n}
                    className={`w-10 h-10 ${
                      n <= summary.stars
                        ? 'fill-[#FFD34E] text-[#D97706]'
                        : 'text-[#CFE0DC]'
                    }`}
                  />
                ))}
              </div>

              <div>
                <h3 className="font-display text-2xl font-bold text-[#123F46]">
                  Parabéns! Missão concluída!
                </h3>
                <p className="text-xs sm:text-sm text-[#385558] mt-1">
                  {saving
                    ? 'Salvando resultado real no histórico...'
                    : savedOk
                      ? 'Resultado salvo em activity_results e progresso atualizado!'
                      : saveError || 'Concluída com reforço positivo!'}
                </p>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-center">
                <div className="bg-white rounded-2xl p-3 border border-[#CFE0DC]">
                  <p className="text-[11px] font-bold text-[#5D7B7E]">Pontos</p>
                  <p className="font-display text-xl font-bold text-[#123F46] tabular-nums">
                    +{summary.points}
                  </p>
                </div>
                <div className="bg-white rounded-2xl p-3 border border-[#CFE0DC]">
                  <p className="text-[11px] font-bold text-[#5D7B7E]">Pontuação</p>
                  <p className="font-display text-xl font-bold text-[#21B8A8] tabular-nums">
                    {summary.score}
                  </p>
                </div>
                <div className="bg-white rounded-2xl p-3 border border-[#CFE0DC]">
                  <p className="text-[11px] font-bold text-[#5D7B7E]">Tempo</p>
                  <p className="font-display text-xl font-bold text-[#3978F6] tabular-nums">
                    {elapsedSec}s
                  </p>
                </div>
                <div className="bg-white rounded-2xl p-3 border border-[#CFE0DC]">
                  <p className="text-[11px] font-bold text-[#5D7B7E]">Ajuda</p>
                  <p className="font-bold text-xs text-[#155B52] mt-1">{summary.promptLevel}</p>
                </div>
              </div>

              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-white border border-[#CFE0DC] text-xs font-bold text-[#123F46]">
                <Award className="w-4 h-4 text-[#FF9848]" />
                <span>Recompensa positiva: +{summary.rewardCoins} moedas simbólicas</span>
              </div>

              <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
                {suggestedDiff && (
                  <button
                    type="button"
                    onClick={() => handleRestart(suggestedDiff)}
                    className="min-h-[42px] inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#21B8A8] hover:bg-[#1AA193] text-white text-xs font-bold cursor-pointer"
                  >
                    <Sparkles className="w-4 h-4" />
                    <span>Testar nível {difficultyLabel(suggestedDiff)}</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => handleRestart()}
                  className="min-h-[42px] inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white border border-[#123F46] text-[#123F46] hover:bg-[#EEF4F2] text-xs font-bold cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>Jogar novamente</span>
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="min-h-[42px] inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-[#123F46] hover:bg-[#1A5861] text-white text-xs font-bold cursor-pointer"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Voltar ao catálogo</span>
                </button>
              </div>
            </div>
          )}

          {/* Pause Overlay */}
          {phase === 'paused' && (
            <div className="absolute inset-0 bg-[#123F46]/60 backdrop-blur-xs flex items-center justify-center p-4">
              <div className="bg-white rounded-3xl p-6 max-w-sm w-full text-center space-y-4 shadow-xl">
                <Pause className="w-10 h-10 text-[#21B8A8] mx-auto" />
                <h3 className="font-display text-lg font-bold text-[#123F46]">
                  Atividade pausada
                </h3>
                <p className="text-xs text-[#385558]">
                  Seu tempo está parado e seu progresso foi mantido. Respire fundo e continue quando quiser!
                </p>
                <div className="flex flex-col gap-2">
                  <button
                    type="button"
                    onClick={() => setPhase('playing')}
                    className="min-h-[42px] inline-flex items-center justify-center gap-2 rounded-xl bg-[#21B8A8] text-white text-xs font-bold cursor-pointer"
                  >
                    <Play className="w-4 h-4" /> Retomar atividade
                  </button>
                  <button
                    type="button"
                    onClick={() => setPhase('confirm_exit')}
                    className="min-h-[40px] rounded-xl border border-[#CFE0DC] text-[#385558] text-xs font-bold cursor-pointer"
                  >
                    Sair da atividade
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Confirm Exit Overlay (never loses partial progress silently) */}
          {phase === 'confirm_exit' && (
            <div className="absolute inset-0 bg-[#123F46]/65 backdrop-blur-xs flex items-center justify-center p-4">
              <div className="bg-white rounded-3xl p-6 max-w-sm w-full text-center space-y-4 shadow-xl">
                <h3 className="font-display text-lg font-bold text-[#123F46]">
                  Deseja sair agora?
                </h3>
                <p className="text-xs text-[#385558]">
                  {progressDone > 0
                    ? 'Você já avançou! Podemos salvar como parcial antes de voltar ao catálogo.'
                    : 'Você pode voltar ao catálogo a qualquer momento sem perder nada.'}
                </p>
                <div className="flex flex-col gap-2">
                  <button
                    type="button"
                    onClick={() => setPhase('playing')}
                    className="min-h-[42px] rounded-xl bg-[#123F46] text-white text-xs font-bold cursor-pointer"
                  >
                    Continuar jogando
                  </button>
                  {progressDone > 0 && (
                    <button
                      type="button"
                      onClick={handleSavePartialAndExit}
                      className="min-h-[40px] rounded-xl bg-[#21B8A8] text-white text-xs font-bold cursor-pointer"
                    >
                      Salvar parcial e sair
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={onClose}
                    className="min-h-[40px] rounded-xl border border-[#CFE0DC] text-[#385558] text-xs font-bold cursor-pointer"
                  >
                    Voltar ao catálogo
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
