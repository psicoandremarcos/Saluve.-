import { useCallback, useEffect, useRef, useState, type RefObject } from 'react';
import { Palette, Shapes, Sparkles, Volume2 } from 'lucide-react';
import { foxAudio, type FoxSoundKind } from '../../lib/foxAudio';
import {
  clamp,
  SPECIES_TOY_GRIP,
  type PetEmotionMood,
  type PetPhysicalAction,
  type WorldToyId,
} from '../../lib/petWorldEngine';
import type { PetSpecies } from '../../types/saluve';
import {
  BubbleSvg,
  DiscSvg,
  PlushSvg,
  RattleSvg,
  ShapeSorterSvg,
  SorterPieceSvg,
  type SorterShape,
} from './PetArtAssets';

export interface ToyRewardPayload {
  funDelta?: number;
  wellbeingDelta?: number;
  energyDelta?: number;
  coinsDelta?: number;
  historyText?: string;
}

interface PetToyInteractionStageProps {
  activeToy: WorldToyId | null;
  dropPoint: { x: number; y: number } | null;
  stageRef: RefObject<HTMLDivElement | null>;
  species: PetSpecies;
  petName: string;
  petPosX: number;
  petFacing: 1 | -1;
  reducedMotion: boolean;
  lowStimulus: boolean;
  onMoveMascot: (targetX: number) => void;
  onSetMascotAction: (action: PetPhysicalAction, emotion?: PetEmotionMood) => void;
  onSetMascotPose: (pose: { headDip?: boolean; tugTilt?: number; offsetY?: number | null }) => void;
  onSay: (text: string, durationMs?: number, speak?: boolean) => void;
  onReward: (reward: ToyRewardPayload) => void;
  onAutoReturn: (message?: string) => void;
}

interface BubbleItem {
  id: number;
  x: number;
  y: number;
  vy: number;
  driftPhase: number;
  size: number;
  tint: string;
  popped: boolean;
}

interface SorterPieceState {
  shape: SorterShape;
  x: number;
  y: number;
  homeX: number;
  homeY: number;
  fitted: boolean;
}

const BUBBLE_TINTS = ['#55C5E8', '#21B8A8', '#9670E8', '#FFD34E', '#FF6F61'];

const INITIAL_SORTER_PIECES: SorterPieceState[] = [
  { shape: 'circle', x: 24, y: 58, homeX: 24, homeY: 58, fitted: false },
  { shape: 'triangle', x: 50, y: 58, homeX: 50, homeY: 58, fitted: false },
  { shape: 'square', x: 76, y: 58, homeX: 76, homeY: 58, fitted: false },
];

const SORTER_SLOT_TARGETS: Record<SorterShape, { x: number; y: number }> = {
  circle: { x: 35, y: 31 },
  triangle: { x: 50, y: 31 },
  square: { x: 65, y: 31 },
};

type SensoryCue = 'color' | 'sound' | 'shape' | 'motion';

function playSafe(sound: FoxSoundKind) {
  foxAudio.unlock();
  foxAudio.play(sound);
}

/**
 * ETAPA 1 — Palco interativo modular para Corda, Pelúcia, Disco, Chocalho,
 * Encaixe, Bolhas e Estimulação. Mantém apenas 1 brinquedo ativo por vez e
 * devolve automaticamente ao inventário ao concluir ou ficar ocioso.
 */
export function PetToyInteractionStage({
  activeToy,
  dropPoint,
  stageRef,
  species,
  petName,
  petPosX,
  petFacing,
  reducedMotion,
  lowStimulus,
  onMoveMascot,
  onSetMascotAction,
  onSetMascotPose,
  onSay,
  onReward,
  onAutoReturn,
}: PetToyInteractionStageProps) {
  const grip = SPECIES_TOY_GRIP[species] || SPECIES_TOY_GRIP.fox;

  // Idle auto-return timer (shared across all Etapa 1 toys inside this component)
  const idleReturnTimerRef = useRef<number | null>(null);
  const seqTimersRef = useRef<number[]>([]);
  const petPosXRef = useRef(petPosX);
  petPosXRef.current = petPosX;
  const petFacingRef = useRef(petFacing);
  petFacingRef.current = petFacing;

  const clearTimers = useCallback(() => {
    if (idleReturnTimerRef.current) {
      window.clearTimeout(idleReturnTimerRef.current);
      idleReturnTimerRef.current = null;
    }
    seqTimersRef.current.forEach((t) => window.clearTimeout(t));
    seqTimersRef.current = [];
  }, []);

  const scheduleAutoReturn = useCallback(
    (delayMs: number, message?: string) => {
      if (idleReturnTimerRef.current) window.clearTimeout(idleReturnTimerRef.current);
      idleReturnTimerRef.current = window.setTimeout(() => {
        onAutoReturn(message);
      }, delayMs);
    },
    [onAutoReturn]
  );

  // Reset pose whenever activeToy changes or unmounts
  useEffect(() => {
    clearTimers();
    onSetMascotPose({ headDip: false, tugTilt: 0, offsetY: null });
    return () => {
      clearTimers();
      onSetMascotPose({ headDip: false, tugTilt: 0, offsetY: null });
    };
  }, [activeToy, clearTimers, onSetMascotPose]);

  /* =========================================================================
   * 1. CORDA (tug-of-war com tensão, direção e pega boca/patas por espécie)
   * ========================================================================= */
  const [ropeHandle, setRopeHandle] = useState({ x: 24, y: 58 });
  const [ropeDragging, setRopeDragging] = useState(false);
  const [ropeTension, setRopeTension] = useState(0); // 0..100
  const ropePullsRef = useRef(0);
  const ropeLastRewardRef = useRef(0);

  useEffect(() => {
    if (activeToy !== 'rope') return;
    const startX = dropPoint ? clamp(dropPoint.x, 12, 88) : petPosXRef.current > 50 ? 22 : 78;
    const startY = dropPoint ? clamp(dropPoint.y, 32, 74) : 56;
    setRopeHandle({ x: startX, y: startY });
    setRopeTension(24);
    ropePullsRef.current = 0;
    onMoveMascot(startX < 50 ? 56 : 44);
    onSetMascotAction('tug', 'excited');
    playSafe('tug');
    onSay(
      `Segurei com ${grip.mode === 'mouth' ? 'a boca' : `as ${grip.label}`}! Arraste a corda para puxarmos juntos!`,
      3600
    );
    scheduleAutoReturn(18000, 'Corda guardada na caixa de brinquedos.');
  }, [activeToy, dropPoint, grip.label, grip.mode, onMoveMascot, onSay, onSetMascotAction, scheduleAutoReturn]);

  useEffect(() => {
    if (activeToy !== 'rope' || !ropeDragging) return;
    const handleMove = (e: PointerEvent) => {
      const rect = stageRef.current?.getBoundingClientRect();
      if (!rect) return;
      const hx = clamp(((e.clientX - rect.left) / rect.width) * 100, 10, 90);
      const hy = clamp(((e.clientY - rect.top) / rect.height) * 100, 26, 78);
      setRopeHandle({ x: hx, y: hy });

      const dx = hx - petPosX;
      const dist = Math.hypot(dx, hy - 58);
      const tension = clamp(Math.round((dist / 42) * 100), 8, 100);
      setRopeTension(tension);

      // Mascot reacts to direction and intensity
      const lean = clamp(dx * 0.42, -16, 16);
      onSetMascotPose({ tugTilt: lean, headDip: tension > 68 });
      if (Math.abs(dx) > 12) {
        onMoveMascot(clamp(petPosX + (dx > 0 ? 1.1 : -1.1), 24, 76));
      }

      const now = performance.now();
      if (tension > 65 && now - ropeLastRewardRef.current > 950) {
        ropeLastRewardRef.current = now;
        ropePullsRef.current += 1;
        playSafe('tug');
        onSetMascotAction('tug', 'excited');
        if (ropePullsRef.current === 3) {
          onReward({
            funDelta: 10,
            wellbeingDelta: 5,
            coinsDelta: 4,
            historyText: `${petName} brincou de cabo de guerra com a corda!`,
          });
          onSay('Puxa forte! Que cabo de guerra divertido! +4 moedas!', 3000, true);
          playSafe('celebrate');
        } else if (ropePullsRef.current % 2 === 0) {
          onSay(dx < 0 ? 'Opa! Estou puxando pro outro lado!' : 'Isso! Quase te puxei!', 2200);
        }
      }
      scheduleAutoReturn(15000, 'Corda guardada depois da brincadeira.');
    };
    const handleUp = () => {
      setRopeDragging(false);
      setRopeTension((t) => Math.max(12, Math.round(t * 0.45)));
      onSetMascotPose({ tugTilt: 0, headDip: false });
      scheduleAutoReturn(10000, 'Corda guardada na caixa de brinquedos.');
    };
    window.addEventListener('pointermove', handleMove);
    window.addEventListener('pointerup', handleUp);
    window.addEventListener('pointercancel', handleUp);
    return () => {
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerup', handleUp);
      window.removeEventListener('pointercancel', handleUp);
    };
  }, [
    activeToy,
    ropeDragging,
    petPosX,
    petName,
    stageRef,
    onMoveMascot,
    onReward,
    onSay,
    onSetMascotAction,
    onSetMascotPose,
    scheduleAutoReturn,
  ]);

  /* =========================================================================
   * 2. PELÚCIA (aproximar → abraçar → carregar → deitar junto)
   * ========================================================================= */
  const [plushPos, setPlushPos] = useState({ x: 30, y: 78 });
  const [plushPhase, setPlushPhase] = useState<'approach' | 'hug' | 'carry' | 'cuddle'>('approach');

  const runPlushCuddleSequence = useCallback(
    (startX: number) => {
      seqTimersRef.current.forEach((t) => window.clearTimeout(t));
      seqTimersRef.current = [];
      setPlushPhase('approach');
      setPlushPos({ x: startX, y: 78 });
      onMoveMascot(startX);
      onSetMascotAction('walk', 'curious');
      onSay('Oba, uma pelúcia macia! Vou até ela!', 2200);

      const t1 = window.setTimeout(() => {
        setPlushPhase('hug');
        onSetMascotPose({ headDip: true });
        onSetMascotAction('pet', 'affectionate');
        playSafe('plush_hug');
        onSay('Que abraço gostoso!', 2200);
      }, 650);

      const t2 = window.setTimeout(() => {
        setPlushPhase('carry');
        onSetMascotPose({ headDip: false });
        const centerX = 50;
        onMoveMascot(centerX);
        setPlushPos({ x: centerX + (petFacingRef.current === 1 ? 8 : -8), y: 66 });
        onSetMascotAction('walk', 'happy');
      }, 1750);

      const t3 = window.setTimeout(() => {
        setPlushPhase('cuddle');
        setPlushPos({ x: 58, y: 79 });
        onSetMascotAction('lie', 'calm');
        onReward({
          wellbeingDelta: 10,
          funDelta: 6,
          energyDelta: 4,
          coinsDelta: 3,
          historyText: `${petName} abraçou e descansou com a pelúcia.`,
        });
        playSafe('plush_hug');
        onSay('Deitei pertinho da pelúcia. Estou bem calminho! +3 moedas', 3400);
        scheduleAutoReturn(11000, 'Pelúcia guardada após o abraço.');
      }, 2800);

      seqTimersRef.current = [t1, t2, t3];
    },
    [onMoveMascot, onReward, onSay, onSetMascotAction, onSetMascotPose, petName, scheduleAutoReturn]
  );

  useEffect(() => {
    if (activeToy !== 'plush') return;
    runPlushCuddleSequence(dropPoint ? clamp(dropPoint.x, 16, 84) : 28);
  }, [activeToy, dropPoint, runPlushCuddleSequence]);

  /* =========================================================================
   * 3. DISCO (lançamento aerodinâmico leve, giro, corrida e retorno)
   * ========================================================================= */
  const [disc, setDisc] = useState({
    x: 50,
    y: 52,
    vx: 0,
    vy: 0,
    spin: 0,
    phase: 'idle' as 'idle' | 'flying' | 'caught' | 'returned',
  });
  const [discDragging, setDiscDragging] = useState(false);
  const discVelRef = useRef({ lastX: 0, lastY: 0, lastT: 0, vx: 0, vy: 0 });

  const launchDisc = useCallback(
    (startX: number, startY: number, vx: number, vy: number) => {
      seqTimersRef.current.forEach((t) => window.clearTimeout(t));
      seqTimersRef.current = [];
      onSetMascotPose({ headDip: false });
      setDisc({
        x: clamp(startX, 12, 88),
        y: clamp(startY, 22, 72),
        vx,
        vy,
        spin: 0,
        phase: 'flying',
      });
      playSafe('disc_whoosh');
      onSetMascotAction('observe', 'excited');
      onSay('Uau! Lá vai o disco!', 2000);
      scheduleAutoReturn(20000, 'Disco guardado na caixa de brinquedos.');
    },
    [onSay, onSetMascotAction, onSetMascotPose, scheduleAutoReturn]
  );

  useEffect(() => {
    if (activeToy !== 'disc') return;
    const sx = dropPoint ? clamp(dropPoint.x, 18, 82) : 34;
    const sy = dropPoint ? clamp(dropPoint.y, 26, 60) : 44;
    const dir = sx < 50 ? 1 : -1;
    launchDisc(sx, sy, dir * 68, -28);
  }, [activeToy, dropPoint, launchDisc]);

  useEffect(() => {
    if (activeToy !== 'disc' || disc.phase !== 'flying') return;
    let rafId = 0;
    let lastTs = performance.now();
    const step = (ts: number) => {
      const dt = Math.min(0.04, Math.max(0.004, (ts - lastTs) / 1000));
      lastTs = ts;
      let catchX: number | null = null;
      setDisc((prev) => {
        if (prev.phase !== 'flying') return prev;
        let { x, y, vx, vy, spin } = prev;
        // Aerodynamic glide: lower gravity + horizontal drag
        vy += 58 * dt;
        vx *= Math.pow(0.72, dt);
        x += vx * dt;
        y += vy * dt;
        spin += (reducedMotion ? 90 : 540) * dt;
        if (x < 9) {
          x = 9;
          vx = Math.abs(vx) * 0.65;
          playSafe('soft_drop');
        } else if (x > 91) {
          x = 91;
          vx = -Math.abs(vx) * 0.65;
          playSafe('soft_drop');
        }
        if (y < 16) {
          y = 16;
          vy = Math.abs(vy) * 0.4;
        }
        if (y >= 78 || (Math.abs(vx) < 10 && y > 58)) {
          y = Math.min(78, y);
          catchX = x;
          return { ...prev, x, y, vx: 0, vy: 0, spin, phase: 'caught' };
        }
        return { ...prev, x, y, vx, vy, spin };
      });

      if (catchX !== null) {
        const landedX = catchX;
        onMoveMascot(landedX);
        onSetMascotAction('run', 'excited');
        playSafe('run');
        const t1 = window.setTimeout(() => {
          onSetMascotPose({ headDip: true });
          onSetMascotAction('jump', 'excited');
          playSafe('jump');
        }, 420);
        const t2 = window.setTimeout(() => {
          onSetMascotPose({ headDip: false });
          onMoveMascot(50);
          onSetMascotAction('fetch', 'happy');
        }, 850);
        const t3 = window.setTimeout(() => {
          setDisc((d) => ({ ...d, x: 50, y: 78, phase: 'returned' }));
          onSetMascotAction('idle', 'excited');
          playSafe('emotion_excited');
          onReward({
            funDelta: 10,
            wellbeingDelta: 4,
            energyDelta: -2,
            coinsDelta: 4,
            historyText: `${petName} correu e trouxe o disco!`,
          });
          onSay('Peguei o disco no ar! Arraste e jogue de novo! +4 moedas', 3200);
          scheduleAutoReturn(11000, 'Disco guardado na caixa de brinquedos.');
        }, 1600);
        seqTimersRef.current = [t1, t2, t3];
        return;
      }
      rafId = requestAnimationFrame(step);
    };
    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [activeToy, disc.phase, onMoveMascot, onReward, onSay, onSetMascotAction, onSetMascotPose, petName, reducedMotion, scheduleAutoReturn]);

  useEffect(() => {
    if (activeToy !== 'disc' || !discDragging) return;
    const handleMove = (e: PointerEvent) => {
      const rect = stageRef.current?.getBoundingClientRect();
      if (!rect) return;
      const now = performance.now();
      const dt = Math.max(8, now - discVelRef.current.lastT);
      discVelRef.current = {
        vx: ((e.clientX - discVelRef.current.lastX) / dt) * 1000,
        vy: ((e.clientY - discVelRef.current.lastY) / dt) * 1000,
        lastX: e.clientX,
        lastY: e.clientY,
        lastT: now,
      };
      const px = clamp(((e.clientX - rect.left) / rect.width) * 100, 12, 88);
      const py = clamp(((e.clientY - rect.top) / rect.height) * 100, 20, 74);
      setDisc((d) => ({ ...d, x: px, y: py, phase: 'idle' }));
    };
    const handleUp = (e: PointerEvent) => {
      setDiscDragging(false);
      const rect = stageRef.current?.getBoundingClientRect();
      if (!rect) return;
      const px = clamp(((e.clientX - rect.left) / rect.width) * 100, 12, 88);
      const py = clamp(((e.clientY - rect.top) / rect.height) * 100, 20, 72);
      const rawVx = (discVelRef.current.vx / rect.width) * 100;
      const rawVy = (discVelRef.current.vy / rect.height) * 100;
      const vx = Math.abs(rawVx) < 18 ? (px < 50 ? 74 : -74) : clamp(rawVx, -125, 125);
      const vy = clamp(rawVy * 0.65, -62, -16);
      launchDisc(px, py, vx, vy);
    };
    window.addEventListener('pointermove', handleMove);
    window.addEventListener('pointerup', handleUp);
    window.addEventListener('pointercancel', handleUp);
    return () => {
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerup', handleUp);
      window.removeEventListener('pointercancel', handleUp);
    };
  }, [activeToy, discDragging, launchDisc, stageRef]);

  /* =========================================================================
   * 4. CHOCALHO (som + ondas visuais; mascote orienta e vai até o som)
   * ========================================================================= */
  const [rattlePos, setRattlePos] = useState({ x: 74, y: 48 });
  const [rattleDragging, setRattleDragging] = useState(false);
  const [rattleShaking, setRattleShaking] = useState(false);
  const rattleMoveRef = useRef({ x: 0, y: 0, lastSoundAt: 0, shakes: 0 });

  const triggerRattleBurst = useCallback(
    (x: number, y: number) => {
      setRattleShaking(true);
      playSafe('rattle_shake');
      rattleMoveRef.current.shakes += 1;
      onMoveMascot(clamp(x, 18, 82));
      onSetMascotAction('investigate', 'curious');
      if (rattleMoveRef.current.shakes === 4) {
        onReward({
          funDelta: 9,
          wellbeingDelta: 5,
          coinsDelta: 3,
          historyText: `${petName} seguiu o som do chocalho!`,
        });
        playSafe('celebrate');
        onSay('Achei o som do chocalho! Que barulhinho alegre! +3 moedas', 3200);
      } else {
        onSay('Escutei! Estou indo até o som!', 1800);
      }
      window.setTimeout(() => setRattleShaking(false), 450);
      scheduleAutoReturn(13000, 'Chocalho guardado na caixa de brinquedos.');
    },
    [onMoveMascot, onReward, onSay, onSetMascotAction, petName, scheduleAutoReturn]
  );

  useEffect(() => {
    if (activeToy !== 'rattle') return;
    const x = dropPoint ? clamp(dropPoint.x, 16, 84) : 74;
    const y = dropPoint ? clamp(dropPoint.y, 28, 66) : 48;
    setRattlePos({ x, y });
    rattleMoveRef.current = { x: 0, y: 0, lastSoundAt: 0, shakes: 0 };
    triggerRattleBurst(x, y);
  }, [activeToy, dropPoint, triggerRattleBurst]);

  useEffect(() => {
    if (activeToy !== 'rattle' || !rattleDragging) return;
    const handleMove = (e: PointerEvent) => {
      const rect = stageRef.current?.getBoundingClientRect();
      if (!rect) return;
      const px = clamp(((e.clientX - rect.left) / rect.width) * 100, 10, 90);
      const py = clamp(((e.clientY - rect.top) / rect.height) * 100, 22, 74);
      setRattlePos({ x: px, y: py });
      const dist = Math.hypot(e.clientX - rattleMoveRef.current.x, e.clientY - rattleMoveRef.current.y);
      rattleMoveRef.current.x = e.clientX;
      rattleMoveRef.current.y = e.clientY;
      const now = performance.now();
      if (dist > 14 && now - rattleMoveRef.current.lastSoundAt > 360) {
        rattleMoveRef.current.lastSoundAt = now;
        triggerRattleBurst(px, py);
      }
    };
    const handleUp = () => setRattleDragging(false);
    window.addEventListener('pointermove', handleMove);
    window.addEventListener('pointerup', handleUp);
    window.addEventListener('pointercancel', handleUp);
    return () => {
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerup', handleUp);
      window.removeEventListener('pointercancel', handleUp);
    };
  }, [activeToy, rattleDragging, stageRef, triggerRattleBurst]);

  /* =========================================================================
   * 5. ENCAIXE (formas geométricas arrastáveis com snap nos espaços certos)
   * ========================================================================= */
  const [sorterPieces, setSorterPieces] = useState<SorterPieceState[]>(INITIAL_SORTER_PIECES);
  const [draggingShape, setDraggingShape] = useState<SorterShape | null>(null);
  const sorterCelebratedRef = useRef(false);

  useEffect(() => {
    if (activeToy !== 'sorter') return;
    setSorterPieces(INITIAL_SORTER_PIECES.map((p) => ({ ...p })));
    sorterCelebratedRef.current = false;
    onMoveMascot(50);
    onSetMascotAction('observe', 'curious');
    onSay('Arraste cada forma até o espaço igual no tabuleiro!', 3400);
    scheduleAutoReturn(35000, 'Jogo de encaixe guardado na caixa de brinquedos.');
  }, [activeToy, onMoveMascot, onSay, onSetMascotAction, scheduleAutoReturn]);

  useEffect(() => {
    if (activeToy !== 'sorter' || !draggingShape) return;
    const handleMove = (e: PointerEvent) => {
      const rect = stageRef.current?.getBoundingClientRect();
      if (!rect) return;
      const px = clamp(((e.clientX - rect.left) / rect.width) * 100, 10, 90);
      const py = clamp(((e.clientY - rect.top) / rect.height) * 100, 18, 82);
      setSorterPieces((prev) =>
        prev.map((p) => (p.shape === draggingShape ? { ...p, x: px, y: py } : p))
      );
    };
    const handleUp = (e: PointerEvent) => {
      const rect = stageRef.current?.getBoundingClientRect();
      if (rect) {
        const px = clamp(((e.clientX - rect.left) / rect.width) * 100, 10, 90);
        const py = clamp(((e.clientY - rect.top) / rect.height) * 100, 18, 82);
        const target = SORTER_SLOT_TARGETS[draggingShape];
        const dist = Math.hypot(px - target.x, py - target.y);
        if (dist < 13) {
          playSafe('sorter_fit');
          setSorterPieces((prev) => {
            const next = prev.map((p) =>
              p.shape === draggingShape ? { ...p, x: target.x, y: target.y, fitted: true } : p
            );
            const allFitted = next.every((p) => p.fitted);
            if (allFitted && !sorterCelebratedRef.current) {
              sorterCelebratedRef.current = true;
              window.setTimeout(() => {
                playSafe('celebrate');
                onSetMascotAction('stack_cheer', 'excited');
                onReward({
                  funDelta: 12,
                  wellbeingDelta: 8,
                  coinsDelta: 6,
                  historyText: `${petName} completou o jogo de encaixe!`,
                });
                onSay('Todas as formas encaixadas! Muito bem! +6 moedas!', 3400, true);
                scheduleAutoReturn(3600, 'Jogo de encaixe concluído e guardado!');
              }, 80);
            } else {
              onSetMascotAction('jump', 'happy');
              onSay('Encaixou certinho! Continue!', 2000);
            }
            return next;
          });
        } else {
          // Gentle return to home tray (no punishment)
          playSafe('retry');
          setSorterPieces((prev) =>
            prev.map((p) => (p.shape === draggingShape ? { ...p, x: p.homeX, y: p.homeY } : p))
          );
          onSay('Quase lá! Tente o espaço com a mesma forma.', 2200);
        }
      }
      setDraggingShape(null);
      scheduleAutoReturn(30000, 'Jogo de encaixe guardado na caixa de brinquedos.');
    };
    window.addEventListener('pointermove', handleMove);
    window.addEventListener('pointerup', handleUp);
    window.addEventListener('pointercancel', handleUp);
    return () => {
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerup', handleUp);
      window.removeEventListener('pointercancel', handleUp);
    };
  }, [activeToy, draggingShape, onReward, onSay, onSetMascotAction, petName, scheduleAutoReturn, stageRef]);

  /* =========================================================================
   * 6. BOLHAS (flutuam suavemente; usuário e mascote seguem e estouram)
   * ========================================================================= */
  const [bubbles, setBubbles] = useState<BubbleItem[]>([]);
  const [poppedCount, setPoppedCount] = useState(0);
  const bubbleIdRef = useRef(1);

  const spawnBubbleBatch = useCallback((count: number) => {
    const created: BubbleItem[] = Array.from({ length: count }).map((_, i) => ({
      id: bubbleIdRef.current++,
      x: 16 + ((i * 15 + Math.random() * 10) % 68),
      y: 62 + Math.random() * 14,
      vy: 10 + Math.random() * 7,
      driftPhase: Math.random() * Math.PI * 2,
      size: 40 + Math.round(Math.random() * 16),
      tint: BUBBLE_TINTS[i % BUBBLE_TINTS.length],
      popped: false,
    }));
    setBubbles((prev) => [...prev.filter((b) => !b.popped), ...created].slice(0, 7));
  }, []);

  const popBubble = useCallback(
    (bubbleId: number, byMascot = false) => {
      setBubbles((prev) => {
        const target = prev.find((b) => b.id === bubbleId && !b.popped);
        if (!target) return prev;
        playSafe('bubble_pop');
        if (!byMascot) {
          onMoveMascot(clamp(target.x, 18, 82));
          onSetMascotAction('jump', 'excited');
        }
        return prev.map((b) => (b.id === bubbleId ? { ...b, popped: true } : b));
      });
      setPoppedCount((c) => {
        const next = c + 1;
        if (next === 8) {
          onReward({
            funDelta: 11,
            wellbeingDelta: 6,
            coinsDelta: 5,
            historyText: `${petName} estourou bolhas mágicas!`,
          });
          playSafe('celebrate');
          onSay('Plop! Todas as bolhas! +5 moedas!', 3200, true);
          scheduleAutoReturn(3000, 'Varinha de bolhas guardada na caixa!');
        } else {
          scheduleAutoReturn(16000, 'Varinha de bolhas guardada na caixa.');
        }
        return next;
      });
    },
    [onMoveMascot, onReward, onSay, onSetMascotAction, petName, scheduleAutoReturn]
  );

  useEffect(() => {
    if (activeToy !== 'bubbles') return;
    setPoppedCount(0);
    setBubbles([]);
    spawnBubbleBatch(5);
    onSetMascotAction('chase', 'excited');
    playSafe('bubble_pop');
    onSay('Bolhas no ar! Toque nelas para estourar comigo!', 3200);
    scheduleAutoReturn(24000, 'Varinha de bolhas guardada na caixa.');
  }, [activeToy, onSay, onSetMascotAction, scheduleAutoReturn, spawnBubbleBatch]);

  // Float bubbles smoothly
  useEffect(() => {
    if (activeToy !== 'bubbles') return;
    const id = window.setInterval(() => {
      setBubbles((prev) => {
        const alive = prev.filter((b) => !b.popped);
        if (alive.length < 3 && poppedCount < 8) {
          const b: BubbleItem = {
            id: bubbleIdRef.current++,
            x: 16 + Math.random() * 68,
            y: 70,
            vy: 9 + Math.random() * 6,
            driftPhase: Math.random() * Math.PI * 2,
            size: 42 + Math.round(Math.random() * 14),
            tint: BUBBLE_TINTS[Math.floor(Math.random() * BUBBLE_TINTS.length)],
            popped: false,
          };
          alive.push(b);
        }
        return alive.map((b) => {
          if (reducedMotion) return b;
          const phase = b.driftPhase + 0.35;
          const ny = b.y - b.vy * 0.16;
          return {
            ...b,
            driftPhase: phase,
            x: clamp(b.x + Math.sin(phase) * 1.4, 12, 88),
            y: ny < 18 ? 72 : ny,
          };
        });
      });
    }, 340);
    return () => window.clearInterval(id);
  }, [activeToy, poppedCount, reducedMotion]);

  // Mascot autonomously pops one bubble gently every few seconds
  useEffect(() => {
    if (activeToy !== 'bubbles' || lowStimulus) return;
    const id = window.setInterval(() => {
      const target = bubbles.find((b) => !b.popped && b.y < 60 && b.y > 22);
      if (target && poppedCount < 7) {
        onMoveMascot(clamp(target.x, 18, 82));
        onSetMascotAction('jump', 'happy');
        window.setTimeout(() => popBubble(target.id, true), 450);
      }
    }, 3800);
    return () => window.clearInterval(id);
  }, [activeToy, bubbles, lowStimulus, onMoveMascot, onSetMascotAction, popBubble, poppedCount]);

  /* =========================================================================
   * 7. ESTIMULAÇÃO (cores, sons, formas e movimentos respeitando modo calmo)
   * ========================================================================= */
  const [sensoryCue, setSensoryCue] = useState<SensoryCue | null>(null);
  const sensoryTapsRef = useRef(0);

  useEffect(() => {
    if (activeToy !== 'sensory') return;
    setSensoryCue(null);
    sensoryTapsRef.current = 0;
    onMoveMascot(50);
    onSetMascotAction('observe', 'curious');
    onSay('Toque em Cor, Som, Forma ou Movimento para ver como eu reajo!', 3400);
    scheduleAutoReturn(28000, 'Painel sensorial guardado na caixa de brinquedos.');
  }, [activeToy, onMoveMascot, onSay, onSetMascotAction, scheduleAutoReturn]);

  const handleSensoryCue = (cue: SensoryCue) => {
    setSensoryCue(cue);
    sensoryTapsRef.current += 1;
    if (cue === 'color') {
      playSafe('sensory_chime');
      onSetMascotAction('observe', 'curious');
      onSay('Que cores lindas e vivas!', 2200);
    } else if (cue === 'sound') {
      playSafe('squeak');
      onSetMascotAction('dance', 'happy');
      onSay('Ouvi a musiquinha! Adorei!', 2200);
    } else if (cue === 'shape') {
      playSafe('sorter_fit');
      onSetMascotAction('investigate', 'curious');
      onSay('Olha essa forma brilhante!', 2200);
    } else {
      playSafe('jump');
      onSetMascotAction('jump', 'excited');
      onMoveMascot(petPosX < 50 ? 60 : 40);
      onSay('Mexe pra lá e pra cá!', 2200);
    }
    if (sensoryTapsRef.current === 4) {
      onReward({
        funDelta: 9,
        wellbeingDelta: 8,
        coinsDelta: 4,
        historyText: `${petName} explorou estímulos de cor, som, forma e movimento.`,
      });
      onSay('Exploramos tudo juntos! +4 moedas!', 3000);
    }
    window.setTimeout(() => setSensoryCue(null), lowStimulus ? 900 : 1200);
    scheduleAutoReturn(18000, 'Painel sensorial guardado na caixa de brinquedos.');
  };

  if (!activeToy) return null;

  /* =========================================================================
   * RENDER POR BRINQUEDO ATIVO
   * ========================================================================= */
  if (activeToy === 'rope') {
    const anchorX = petPosX + petFacing * grip.anchorOffsetX;
    const anchorY = grip.mode === 'mouth' ? 56 : 62;
    const midX = (ropeHandle.x + anchorX) / 2;
    const sag = Math.max(0, 12 - ropeTension * 0.14);
    const midY = (ropeHandle.y + anchorY) / 2 + sag;
    const tensionColor = ropeTension > 72 ? '#FF6F61' : ropeTension > 42 ? '#FFD34E' : '#21B8A8';

    return (
      <div className="pointer-events-none absolute inset-0 z-[15]">
        {/* Dynamic braided elastic rope SVG */}
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="h-full w-full" aria-hidden="true">
          <path
            d={`M ${ropeHandle.x} ${ropeHandle.y} Q ${midX} ${midY} ${anchorX} ${anchorY}`}
            stroke="#123F46"
            strokeWidth="3.2"
            strokeLinecap="round"
            fill="none"
          />
          <path
            d={`M ${ropeHandle.x} ${ropeHandle.y} Q ${midX} ${midY} ${anchorX} ${anchorY}`}
            stroke="#FF9848"
            strokeWidth="2.1"
            strokeLinecap="round"
            fill="none"
          />
          <path
            d={`M ${ropeHandle.x} ${ropeHandle.y} Q ${midX} ${midY} ${anchorX} ${anchorY}`}
            stroke="#FFD34E"
            strokeWidth="0.9"
            strokeDasharray="2 2"
            strokeLinecap="round"
            fill="none"
          />
          <circle cx={anchorX} cy={anchorY} r="2.2" fill="#21B8A8" stroke="#123F46" strokeWidth="0.8" />
        </svg>

        {/* Tension meter pill */}
        <div className="absolute left-1/2 top-14 -translate-x-1/2 rounded-xl border-2 border-[#123F46]/25 bg-white/95 px-2.5 py-1 shadow-sm flex items-center gap-2">
          <span className="text-[10px] font-extrabold text-[#123F46]">Força</span>
          <div className="h-2 w-20 overflow-hidden rounded-full bg-[#E3EEEC]">
            <div
              className="h-full rounded-full transition-all duration-150"
              style={{ width: `${ropeTension}%`, backgroundColor: tensionColor }}
            />
          </div>
          <span className="text-[10px] font-bold text-[#385558]">{grip.label}</span>
        </div>

        {/* Draggable rope handle */}
        <button
          type="button"
          onPointerDown={(e) => {
            e.preventDefault();
            foxAudio.unlock();
            setRopeDragging(true);
            playSafe('tug');
          }}
          style={{ left: `${ropeHandle.x}%`, top: `${ropeHandle.y}%` }}
          className="pointer-events-auto absolute -translate-x-1/2 -translate-y-1/2 flex h-12 w-12 items-center justify-center rounded-full border-3 border-[#123F46] bg-[#FF6F61] text-white shadow-lg touch-none cursor-grab active:cursor-grabbing active:scale-95"
          aria-label="Puxar a corda"
        >
          <span className="h-4 w-4 rounded-full border-2 border-white bg-[#FFD34E]" />
        </button>
      </div>
    );
  }

  if (activeToy === 'plush') {
    const showAtMascot = plushPhase === 'hug' || plushPhase === 'carry';
    const left = showAtMascot ? `${petPosX + petFacing * 7}%` : `${plushPos.x}%`;
    const top = showAtMascot ? '62%' : `${plushPos.y}%`;
    return (
      <button
        type="button"
        onClick={() => runPlushCuddleSequence(plushPos.x)}
        style={{ left, top }}
        className={`absolute z-[14] -translate-x-1/2 -translate-y-1/2 transition-all duration-700 cursor-pointer ${
          plushPhase === 'hug' && !reducedMotion ? 'scale-115' : 'hover:scale-105'
        }`}
        title="Toque para abraçar a pelúcia novamente"
      >
        <PlushSvg hugging={plushPhase === 'hug' || plushPhase === 'cuddle'} className="w-16 h-16 drop-shadow-md" />
      </button>
    );
  }

  if (activeToy === 'disc') {
    const isCaught = disc.phase === 'caught';
    const left = isCaught ? `${petPosX + petFacing * 9}%` : `${disc.x}%`;
    const top = isCaught ? '58%' : `${disc.y}%`;
    return (
      <div
        onPointerDown={(e) => {
          e.preventDefault();
          foxAudio.unlock();
          discVelRef.current = { lastX: e.clientX, lastY: e.clientY, lastT: performance.now(), vx: 0, vy: 0 };
          setDiscDragging(true);
        }}
        style={{
          left,
          top,
          transform: `translate(-50%, -50%) rotate(${disc.phase === 'flying' ? Math.round(disc.spin % 360) : 0}deg)`,
        }}
        className="absolute z-[14] w-16 h-10 touch-none cursor-grab active:cursor-grabbing drop-shadow-md"
        title="Arraste e solte para lançar o disco"
      >
        <DiscSvg spinning={disc.phase === 'flying'} className="w-full h-full" />
      </div>
    );
  }

  if (activeToy === 'rattle') {
    return (
      <div
        onPointerDown={(e) => {
          e.preventDefault();
          foxAudio.unlock();
          rattleMoveRef.current.x = e.clientX;
          rattleMoveRef.current.y = e.clientY;
          setRattleDragging(true);
          triggerRattleBurst(rattlePos.x, rattlePos.y);
        }}
        style={{ left: `${rattlePos.x}%`, top: `${rattlePos.y}%` }}
        className={`absolute z-[15] -translate-x-1/2 -translate-y-1/2 touch-none cursor-grab active:cursor-grabbing ${
          rattleShaking && !reducedMotion ? 'scale-110 -rotate-12' : 'rotate-0'
        } transition-transform duration-150`}
        title="Arraste e sacuda o chocalho"
      >
        {rattleShaking && !lowStimulus && (
          <span className="pointer-events-none absolute -inset-3 rounded-full border-2 border-[#21B8A8] opacity-70 animate-ping" />
        )}
        <RattleSvg shaking={rattleShaking} className="w-14 h-16 drop-shadow-md" />
      </div>
    );
  }

  if (activeToy === 'sorter') {
    const filled = {
      circle: sorterPieces.find((p) => p.shape === 'circle')?.fitted || false,
      triangle: sorterPieces.find((p) => p.shape === 'triangle')?.fitted || false,
      square: sorterPieces.find((p) => p.shape === 'square')?.fitted || false,
    };
    return (
      <div className="pointer-events-none absolute inset-0 z-[15]">
        {/* Sorter board centered */}
        <div className="absolute left-1/2 top-[31%] -translate-x-1/2 -translate-y-1/2 drop-shadow-lg">
          <ShapeSorterSvg filled={filled} className="w-56 h-20 sm:w-64 sm:h-24" />
        </div>
        {/* Draggable pieces */}
        {sorterPieces
          .filter((p) => !p.fitted)
          .map((p) => (
            <div
              key={p.shape}
              onPointerDown={(e) => {
                e.preventDefault();
                foxAudio.unlock();
                setDraggingShape(p.shape);
              }}
              style={{ left: `${p.x}%`, top: `${p.y}%` }}
              className={`pointer-events-auto absolute -translate-x-1/2 -translate-y-1/2 touch-none cursor-grab active:cursor-grabbing drop-shadow-md ${
                draggingShape === p.shape ? 'scale-110 z-20' : 'z-10'
              }`}
              title="Arraste até o espaço da mesma forma"
            >
              <SorterPieceSvg shape={p.shape} className="w-12 h-12 sm:w-14 sm:h-14" />
            </div>
          ))}
      </div>
    );
  }

  if (activeToy === 'bubbles') {
    return (
      <div className="pointer-events-none absolute inset-0 z-[15]">
        <div className="absolute left-1/2 top-14 -translate-x-1/2 rounded-xl border-2 border-[#123F46]/20 bg-white/90 px-3 py-1 text-[11px] font-extrabold text-[#123F46] shadow-xs">
          Bolhas estouradas: {poppedCount}/8
        </div>
        {bubbles
          .filter((b) => !b.popped)
          .map((b) => (
            <button
              key={b.id}
              type="button"
              onClick={() => popBubble(b.id, false)}
              style={{ left: `${b.x}%`, top: `${b.y}%`, width: b.size, height: b.size }}
              className="pointer-events-auto absolute -translate-x-1/2 -translate-y-1/2 transition-all duration-300 hover:scale-110 active:scale-75 cursor-pointer"
              aria-label="Estourar bolha"
            >
              <BubbleSvg tint={b.tint} className="w-full h-full" />
            </button>
          ))}
      </div>
    );
  }

  if (activeToy === 'sensory') {
    const auraColor =
      sensoryCue === 'color'
        ? 'rgba(255, 111, 97, 0.28)'
        : sensoryCue === 'sound'
          ? 'rgba(33, 184, 168, 0.25)'
          : sensoryCue === 'shape'
            ? 'rgba(255, 211, 78, 0.28)'
            : sensoryCue === 'motion'
              ? 'rgba(150, 112, 232, 0.25)'
              : 'transparent';

    return (
      <div className="pointer-events-none absolute inset-0 z-[15]">
        {/* Soft sensory overlay aura */}
        {sensoryCue && (
          <div
            className="absolute inset-0 transition-opacity duration-500"
            style={{ background: `radial-gradient(circle at 50% 48%, ${auraColor}, transparent 68%)` }}
          />
        )}
        {/* Floating geometric shape cue */}
        {sensoryCue === 'shape' && (
          <div className="absolute left-1/2 top-[28%] -translate-x-1/2 -translate-y-1/2 flex gap-3">
            <SorterPieceSvg shape="circle" className="w-11 h-11 drop-shadow" />
            <SorterPieceSvg shape="triangle" className="w-11 h-11 drop-shadow" />
            <SorterPieceSvg shape="square" className="w-11 h-11 drop-shadow" />
          </div>
        )}
        {/* Sound wave cue */}
        {sensoryCue === 'sound' && !lowStimulus && (
          <div className="absolute left-1/2 top-[30%] -translate-x-1/2 -translate-y-1/2 flex items-center gap-2">
            <span className="h-6 w-6 rounded-full border-3 border-[#21B8A8] animate-ping" />
            <span className="h-10 w-10 rounded-full border-3 border-[#3978F6] animate-ping" />
          </div>
        )}
        {/* Compact 4-button Saluve 2.0 sensory bar */}
        <div className="pointer-events-auto absolute left-1/2 top-14 -translate-x-1/2 flex items-center gap-1.5 rounded-2xl border-2 border-[#123F46] bg-white/95 p-1.5 shadow-md">
          {(
            [
              { id: 'color', label: 'Cor', color: '#FF6F61', Icon: Palette },
              { id: 'sound', label: 'Som', color: '#21B8A8', Icon: Volume2 },
              { id: 'shape', label: 'Forma', color: '#FFD34E', Icon: Shapes },
              { id: 'motion', label: 'Mover', color: '#9670E8', Icon: Sparkles },
            ] as const
          ).map(({ id, label, color, Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => handleSensoryCue(id)}
              className="min-h-[38px] inline-flex items-center gap-1 rounded-xl border-2 border-[#123F46]/15 px-2.5 text-[11px] font-extrabold text-[#123F46] cursor-pointer active:scale-95 transition-transform"
              style={{ backgroundColor: sensoryCue === id ? color : '#F3F6F4' }}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{label}</span>
            </button>
          ))}
        </div>
      </div>
    );
  }

  return null;
}
