import { useCallback, useEffect, useId, useMemo, useRef, useState, type ReactNode } from 'react';
import { Heart, Music, Sparkles, Star, Wind } from 'lucide-react';
import type { PetSpecies } from '../../types/saluve';
import { AnimatedMascot, type MascotAction, type MascotMood } from '../AnimatedMascot';
import {
  ARTICULATED_RIG_MANIFESTS,
  type ArticulatedAction,
  type ArticulatedRigManifest,
  type FoxHitZone,
  type SeamPatch,
} from './rigManifests';

function toArticulatedAction(mood: MascotMood | ArticulatedAction): ArticulatedAction {
  switch (mood) {
    case 'happy':
      return 'pet';
    case 'idle':
    case 'walk':
    case 'run':
    case 'jump':
    case 'sniff':
    case 'tail_wag':
    case 'ear_twitch':
    case 'binky':
    case 'pet':
    case 'eating':
    case 'wet':
    case 'bath':
    case 'splash':
    case 'play':
    case 'stretch':
    case 'yawn':
    case 'curious':
    case 'sit':
    case 'lie':
    case 'drink':
    case 'shake':
    case 'call':
    case 'wake':
    case 'rest':
    case 'sleep':
    case 'surprise':
    case 'shy':
    case 'celebrate':
      return mood;
    default:
      return 'idle';
  }
}

function SeamLayer({ patches }: { patches: SeamPatch[] }) {
  return (
    <svg
      viewBox="0 0 100 100"
      className="pointer-events-none absolute inset-0 w-full h-full overflow-visible"
      aria-hidden="true"
    >
      {patches.map((p, i) => (
        <ellipse
          key={i}
          cx={p.cx}
          cy={p.cy}
          rx={p.rx}
          ry={p.ry}
          fill={p.color}
          opacity={p.opacity ?? 0.95}
          transform={p.rot ? `rotate(${p.rot} ${p.cx} ${p.cy})` : undefined}
        />
      ))}
    </svg>
  );
}

function MaskedPart({
  src,
  maskId,
  alt = '',
}: {
  src: string;
  maskId: string;
  alt?: string;
}) {
  return (
    <svg
      viewBox="0 0 100 100"
      className="pointer-events-none absolute inset-0 w-full h-full overflow-visible"
      aria-hidden={alt === ''}
      role={alt ? 'img' : undefined}
    >
      <image
        href={src}
        x="0"
        y="0"
        width="100"
        height="100"
        preserveAspectRatio="xMidYMid meet"
        mask={`url(#${maskId})`}
      />
    </svg>
  );
}

function AccessoryOnJoint({
  manifest,
  accessory,
  slot,
  active,
}: {
  manifest: ArticulatedRigManifest;
  accessory?: string;
  slot: 'head' | 'torso';
  active: boolean;
}) {
  if (!accessory || accessory === 'none') return null;
  if (accessory === 'scarf_leaf' && manifest.hasPaintedScarf) return null;

  if (slot === 'head') {
    if (accessory !== 'sun_hat' && accessory !== 'blue_ribbon' && accessory !== 'flower_crown') return null;
    const pt = accessory === 'sun_hat' ? manifest.anchors.hat : manifest.anchors.ribbon;
    return (
      <svg
        viewBox="0 0 100 100"
        className="pointer-events-none absolute inset-0 w-full h-full overflow-visible"
        aria-hidden="true"
      >
        {accessory === 'sun_hat' && (
          <g transform={`translate(${pt.x}, ${pt.y}) rotate(${pt.rot || 0}) scale(${pt.scale || 1})`}>
            <ellipse cx="0" cy="2.5" rx="15" ry="3.8" fill="#E8B44C" stroke="#7A4F0C" strokeWidth="1.2" />
            <path
              d="M -8.8 2 Q -8.4 -8.8 0 -9.6 Q 8.4 -8.8 8.8 2 Z"
              fill="#F6CB63"
              stroke="#7A4F0C"
              strokeWidth="1.2"
            />
            <path d="M -8.8 -0.2 Q 0 2.5 8.8 -0.2 L 8.8 2.4 Q 0 4.8 -8.8 2.4 Z" fill="#1F8A5B" stroke="#145A38" strokeWidth="0.8" />
            <path d="M -4.2 -6 Q -0.5 -7.8 3.6 -6" fill="none" stroke="#FFF5CC" strokeWidth="1" strokeLinecap="round" opacity="0.85" />
          </g>
        )}
        {accessory === 'blue_ribbon' && (
          <g transform={`translate(${pt.x}, ${pt.y}) rotate(${pt.rot || 0}) scale(${pt.scale || 1})`}>
            <path d="M 0 0 Q -6.5 -5.5 -8 -0.5 Q -8.5 4.2 -2 2 Z" fill="#259BE0" stroke="#134E73" strokeWidth="1.1" strokeLinejoin="round" />
            <path d="M 0 0 Q 6.5 -5.5 8 -0.5 Q 8.5 4.2 2 2 Z" fill="#38BDF8" stroke="#134E73" strokeWidth="1.1" strokeLinejoin="round" />
            <path d="M -1.5 2 L -4.5 8 L -0.8 6 L 0 2" fill="#0B74B8" stroke="#134E73" strokeWidth="0.9" strokeLinejoin="round" />
            <path d="M 1.5 2 L 4.5 8 L 0.8 6 L 0 2" fill="#259BE0" stroke="#134E73" strokeWidth="0.9" strokeLinejoin="round" />
            <circle cx="0" cy="0.5" r="2.2" fill="#BAE6FD" stroke="#134E73" strokeWidth="1.1" />
          </g>
        )}
        {accessory === 'flower_crown' && (
          <g
            transform={`translate(${manifest.anchors.hat.x + (manifest.species === 'rabbit' ? 0 : 1)}, ${manifest.anchors.hat.y + (manifest.species === 'rabbit' ? 0.5 : 4.5)}) rotate(${manifest.species === 'rabbit' ? -9 : -2}) scale(${manifest.species === 'rabbit' ? 0.86 : 1})`}
          >
            <path d="M -14 1 Q 0 -3.5 14 1" fill="none" stroke="#2D7A43" strokeWidth="2.4" strokeLinecap="round" />
            <circle cx="-9" cy="-0.3" r="3" fill="#FFF7ED" stroke="#D97706" strokeWidth="0.9" />
            <circle cx="-9" cy="-0.3" r="1.2" fill="#F59E0B" />
            <circle cx="0" cy="-1.6" r="3.4" fill="#FEE2E2" stroke="#E11D48" strokeWidth="0.9" />
            <circle cx="0" cy="-1.6" r="1.3" fill="#FACC15" />
            <circle cx="9.2" cy="-0.2" r="3" fill="#EDE9FE" stroke="#7C3AED" strokeWidth="0.9" />
            <circle cx="9.2" cy="-0.2" r="1.2" fill="#FDE047" />
          </g>
        )}
      </svg>
    );
  }

  if (accessory === 'gold_star') {
    const pt = manifest.anchors.star;
    return (
      <svg
        viewBox="0 0 100 100"
        className="pointer-events-none absolute inset-0 w-full h-full overflow-visible"
        aria-hidden="true"
      >
        <g transform={`translate(${pt.x}, ${pt.y}) scale(${pt.scale || 1})`}>
          <g className={active ? 'mascot-star-twinkle' : ''}>
            <path
              d="M 0 -6.2 L 1.8 -2.1 L 6.2 -1.7 L 2.9 1.3 L 3.8 5.7 L 0 3.4 L -3.8 5.7 L -2.9 1.3 L -6.2 -1.7 L -1.8 -2.1 Z"
              fill="#FFD23F"
              stroke="#9A5B00"
              strokeWidth="1.1"
              strokeLinejoin="round"
            />
            <circle cx="-1" cy="-1.2" r="1.1" fill="#FFFBEB" opacity="0.9" />
          </g>
        </g>
      </svg>
    );
  }

  if (accessory === 'explorer_scarf_red') {
    const isRabbit = manifest.species === 'rabbit';
    return (
      <svg
        viewBox="0 0 100 100"
        className="pointer-events-none absolute inset-0 w-full h-full overflow-visible"
        aria-hidden="true"
      >
        <g transform={isRabbit ? 'translate(-4.5, -3.5) rotate(-4 57 57)' : undefined}>
          {/* Subtle coral ribbon pinned gracefully over the scarf collar while keeping the original silhouette */}
          <path
            d="M 45.5 55.2 Q 57 59.5 69.2 55.6 L 68.5 58.6 Q 57 62.6 46.2 58.2 Z"
            fill="#E11D48"
            stroke="#881337"
            strokeWidth="0.9"
            opacity="0.9"
          />
          <circle cx="69.5" cy="56.5" r="2.2" fill="#FB7185" stroke="#881337" strokeWidth="0.8" />
        </g>
      </svg>
    );
  }

  if (accessory === 'forest_cape') {
    const dy = (manifest.anchors.capeY ?? 59) - 59;
    return (
      <svg
        viewBox="0 0 100 100"
        className="pointer-events-none absolute inset-0 w-full h-full overflow-visible"
        aria-hidden="true"
      >
        <g transform={dy ? `translate(${manifest.species === 'rabbit' ? -7 : 0}, ${dy})` : undefined}>
          <path
            d="M 44 59 Q 41 72 38 80 Q 43 79 47 75 L 47.5 61 Z"
            fill="#1F6F4A"
            stroke="#12422B"
            strokeWidth="1.0"
            strokeLinejoin="round"
          />
          <path
            d="M 73 59 Q 76 72 80 79 Q 75 79 71.5 75 L 71 61 Z"
            fill="#26875A"
            stroke="#12422B"
            strokeWidth="1.0"
            strokeLinejoin="round"
          />
          <circle cx="51" cy="60.5" r="1.9" fill="#FFD23F" stroke="#9A5B00" strokeWidth="0.8" />
        </g>
      </svg>
    );
  }

  if (accessory === 'cozy_vest') {
    const dy = (manifest.anchors.vestY ?? 62) - 62;
    return (
      <svg
        viewBox="0 0 100 100"
        className="pointer-events-none absolute inset-0 w-full h-full overflow-visible"
        aria-hidden="true"
      >
        <g transform={dy ? `translate(${manifest.species === 'rabbit' ? -7 : 0}, ${dy})` : undefined}>
          <path
            d="M 48.5 62.5 Q 50 72 48.5 80.5 L 55.2 80.5 Q 56.2 71.5 55.2 63.2 Z"
            fill="#E5A500"
            stroke="#8A5B00"
            strokeWidth="0.9"
            strokeLinejoin="round"
          />
          <path
            d="M 67.2 63.2 Q 66.2 71.5 67.2 80.5 L 73.5 80.5 Q 72 72 73.5 62.5 Z"
            fill="#F4B930"
            stroke="#8A5B00"
            strokeWidth="0.9"
            strokeLinejoin="round"
          />
          <circle cx="53.6" cy="69" r="1.15" fill="#78350F" />
          <circle cx="53.6" cy="75" r="1.15" fill="#78350F" />
        </g>
      </svg>
    );
  }

  if (accessory === 'sky_poncho') {
    const dy = (manifest.anchors.ponchoY ?? 61) - 61;
    return (
      <svg
        viewBox="0 0 100 100"
        className="pointer-events-none absolute inset-0 w-full h-full overflow-visible"
        aria-hidden="true"
      >
        <g transform={dy ? `translate(${manifest.species === 'rabbit' ? -7 : 0}, ${dy})` : undefined}>
          <path
            d="M 45.2 61 Q 42 70 43 76.5 Q 52 79.5 61 78.2 Q 70 79.5 78.5 76 Q 79.2 69.5 75.5 61 Q 66 64.5 60.5 64.8 Q 54.5 64.5 45.2 61 Z"
            fill="#38BDF8"
            fillOpacity="0.82"
            stroke="#0369A1"
            strokeWidth="1.0"
            strokeLinejoin="round"
          />
          <path
            d="M 44 74 Q 52 76.8 61 75.5 Q 70 76.8 77.5 73.8"
            fill="none"
            stroke="#E0F2FE"
            strokeWidth="1.2"
            strokeLinecap="round"
            strokeDasharray="2 2"
          />
          <circle cx="60.8" cy="66.2" r="2.0" fill="#FDE68A" stroke="#92400E" strokeWidth="0.8" />
        </g>
      </svg>
    );
  }

  if (accessory === 'scarf_leaf' && !manifest.hasPaintedScarf) {
    const pt = manifest.anchors.scarf;
    return (
      <svg
        viewBox="0 0 100 100"
        className="pointer-events-none absolute inset-0 w-full h-full overflow-visible"
        aria-hidden="true"
      >
        <g transform={`translate(${pt.x}, ${pt.y}) rotate(${pt.rot || 0}) scale(${pt.scale || 1})`}>
          <path d="M -12 -1 Q 0 5 12 -1 Q 13 3 10 4.5 Q 0 8.5 -10 4.5 Q -13 3 -12 -1 Z" fill="#348A4B" stroke="#1F5931" strokeWidth="1.2" />
        </g>
      </svg>
    );
  }

  return null;
}

export interface ArticulatedMascotProps {
  mascotId: PetSpecies;
  image?: string;
  name: string;
  mood?: MascotMood | ArticulatedAction;
  accessory?: string;
  sizeClass?: string;
  interactive?: boolean;
  showShadow?: boolean;
  showAccents?: boolean;
  allowAutonomous?: boolean;
  calmMode?: boolean;
  facing?: 'left' | 'right';
  isWet?: boolean;
  dropHighlight?: boolean;
  incomingFood?: ReactNode;
  incomingCup?: ReactNode;
  careOverlay?: ReactNode;
  onTap?: () => void;
  onZoneTap?: (zone: FoxHitZone, suggestedAction: ArticulatedAction, message: string) => void;
  onStrokePet?: () => void;
  onAutonomousAction?: (action: ArticulatedAction) => void;
  className?: string;
}

const FOX_IDLE_POOL: ArticulatedAction[] = ['sniff', 'tail_wag', 'curious', 'stretch', 'yawn'];

/**
 * Renderizador 2D articulado em camadas oficiais (cut-out hierárquico GPU).
 * - Preserva 100% dos pixels e estilo aquarela de `public/assets/mascots/raposa_exploradora.png`
 * - Zero `framer-motion` (CSS `@keyframes` puros — imune ao erro WAAPI no Android WebView)
 * - Fallback automático para `AnimatedMascot` nas espécies ainda sem manifesto articulado.
 */
export function ArticulatedMascot(props: ArticulatedMascotProps) {
  const manifest = ARTICULATED_RIG_MANIFESTS[props.mascotId];

  if (!manifest) {
    return (
      <AnimatedMascot
        mascotId={props.mascotId}
        image={props.image}
        name={props.name}
        mood={props.mood as MascotMood}
        accessory={props.accessory}
        sizeClass={props.sizeClass}
        interactive={props.interactive}
        showShadow={props.showShadow}
        showAccents={props.showAccents}
        allowAutonomous={props.allowAutonomous}
        incomingFood={props.incomingFood}
        onTap={props.onTap}
        className={props.className}
      />
    );
  }

  return <ArticulatedPuppet {...props} manifest={manifest} />;
}

function ArticulatedPuppet({
  manifest,
  image,
  name,
  mood = 'idle',
  accessory = 'none',
  sizeClass = 'w-60 h-60',
  interactive = true,
  showShadow = true,
  showAccents = true,
  allowAutonomous = true,
  calmMode = false,
  facing = 'right',
  isWet = false,
  dropHighlight = false,
  incomingFood = null,
  incomingCup = null,
  careOverlay = null,
  onTap,
  onZoneTap,
  onStrokePet,
  onAutonomousAction,
  className = '',
}: ArticulatedMascotProps & { manifest: ArticulatedRigManifest }) {
  const rawUid = useId();
  const uid = useMemo(() => rawUid.replace(/[^a-zA-Z0-9_-]/g, ''), [rawUid]);
  const officialSrc = image || manifest.image;

  const explicitAction = toArticulatedAction(mood);
  const [autoAction, setAutoAction] = useState<ArticulatedAction | null>(null);
  const [strokeTilt, setStrokeTilt] = useState(0);
  const [isStroking, setIsStroking] = useState(false);

  const stageRef = useRef<HTMLDivElement | null>(null);
  const draggingRef = useRef(false);
  const dragDistRef = useRef(0);
  const startPtRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const lastStrokeEmitRef = useRef(0);
  const zoneTapCountRef = useRef<Record<string, number>>({});
  const lastAutoIdxRef = useRef(-1);

  useEffect(() => {
    if (!allowAutonomous || calmMode || explicitAction !== 'idle' || isStroking) {
      setAutoAction(null);
      return;
    }

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    let cancelled = false;
    let loopTimer: number | null = null;
    let revertTimer: number | null = null;

    const idlePool = manifest.idlePool && manifest.idlePool.length > 0 ? manifest.idlePool : FOX_IDLE_POOL;

    const scheduleNext = () => {
      const waitMs = 5400 + Math.floor(Math.random() * 4200);
      loopTimer = window.setTimeout(() => {
        if (cancelled) return;
        let pick = Math.floor(Math.random() * idlePool.length);
        if (pick === lastAutoIdxRef.current) {
          pick = (pick + 1) % idlePool.length;
        }
        lastAutoIdxRef.current = pick;
        const next = idlePool[pick];
        setAutoAction(next);
        onAutonomousAction?.(next);
        const holdMs = next === 'stretch' || next === 'yawn' ? 2800 : 2300;
        revertTimer = window.setTimeout(() => {
          if (!cancelled) {
            setAutoAction(null);
            scheduleNext();
          }
        }, holdMs);
      }, waitMs);
    };

    scheduleNext();

    return () => {
      cancelled = true;
      if (loopTimer) window.clearTimeout(loopTimer);
      if (revertTimer) window.clearTimeout(revertTimer);
    };
  }, [allowAutonomous, calmMode, explicitAction, isStroking, onAutonomousAction, manifest.idlePool]);

  const activeAction: ArticulatedAction = isStroking
    ? 'pet'
    : explicitAction === 'idle' && autoAction
      ? autoAction
      : explicitAction;

  const toPct = (clientX: number, clientY: number) => {
    const rect = stageRef.current?.getBoundingClientRect();
    if (!rect || rect.width === 0 || rect.height === 0) return { x: 50, y: 50 };
    return {
      x: ((clientX - rect.left) / rect.width) * 100,
      y: ((clientY - rect.top) / rect.height) * 100,
    };
  };

  const handlePointerDown = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (!interactive || careOverlay) return;
      // Mantém o gesto capturado mesmo quando o dedo/mouse ultrapassa a
      // silhueta da mascote; evita interromper o carinho no meio do arraste.
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        // Alguns WebViews podem não oferecer captura para todos os ponteiros.
      }
      draggingRef.current = true;
      dragDistRef.current = 0;
      startPtRef.current = { x: e.clientX, y: e.clientY };
    },
    [interactive, careOverlay]
  );

  const handlePointerMove = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (!draggingRef.current || !interactive || careOverlay) return;
      const dx = e.clientX - startPtRef.current.x;
      const dy = e.clientY - startPtRef.current.y;
      dragDistRef.current += Math.hypot(dx, dy);
      startPtRef.current = { x: e.clientX, y: e.clientY };

      const pt = toPct(e.clientX, e.clientY);
      const lean = Math.max(-7, Math.min(7, (pt.x - 60) * 0.2));
      setStrokeTilt(lean);

      if (dragDistRef.current > 18) {
        if (!isStroking) setIsStroking(true);
        const now = Date.now();
        if (now - lastStrokeEmitRef.current > 650) {
          lastStrokeEmitRef.current = now;
          onStrokePet?.();
        }
      }
    },
    [interactive, careOverlay, isStroking, onStrokePet]
  );

  const handlePointerUp = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (!interactive || careOverlay) return;
      const wasDrag = dragDistRef.current > 18;
      draggingRef.current = false;
      setStrokeTilt(0);
      if (wasDrag) {
        setIsStroking(false);
        return;
      }

      const pt = toPct(e.clientX, e.clientY);
      const zone = manifest.hitZones.find(
        (z) => pt.x >= z.x && pt.x <= z.x + z.w && pt.y >= z.y && pt.y <= z.y + z.h
      );

      if (zone && onZoneTap) {
        const count = zoneTapCountRef.current[zone.id] || 0;
        zoneTapCountRef.current[zone.id] = count + 1;
        const msg = zone.messages[count % zone.messages.length];
        onZoneTap(zone.id, zone.action, msg);
      } else {
        onTap?.();
      }
    },
    [interactive, careOverlay, manifest.hitZones, onZoneTap, onTap]
  );

  const handlePointerCancel = useCallback(() => {
    draggingRef.current = false;
    setIsStroking(false);
    setStrokeTilt(0);
  }, []);

  const showClosedEyes =
    activeAction === 'sleep' ||
    activeAction === 'rest' ||
    activeAction === 'lie' ||
    activeAction === 'yawn' ||
    activeAction === 'shake';
  const pfx = manifest.cssPrefix || 'fox';
  const showHappyEyes =
    activeAction === 'pet' ||
    activeAction === 'celebrate' ||
    activeAction === 'binky' ||
    activeAction === 'splash' ||
    activeAction === 'call' ||
    activeAction === 'drink';
  const showSurprisedEyes = activeAction === 'surprise';
  const showShyEyes = activeAction === 'shy';
  const showChewMouth = activeAction === 'eating';
  const showYawnMouth = activeAction === 'yawn';
  const showBlush =
    activeAction === 'pet' ||
    activeAction === 'celebrate' ||
    activeAction === 'binky' ||
    activeAction === 'eating' ||
    activeAction === 'call' ||
    activeAction === 'shy' ||
    activeAction === 'splash';
  const shadowClass = (() => {
    switch (activeAction) {
      case 'jump':
        return `${pfx}-shadow-jump`;
      case 'binky':
        return `${pfx}-shadow-binky`;
      case 'play':
        return `${pfx}-shadow-play`;
      case 'celebrate':
        return `${pfx}-shadow-celebrate`;
      case 'splash':
        return `${pfx}-shadow-splash`;
      case 'call':
        return `${pfx}-shadow-call`;
      case 'wake':
        return `${pfx}-shadow-wake`;
      case 'surprise':
        return `${pfx}-shadow-surprise`;
      case 'walk':
        return `${pfx}-shadow-walk`;
      case 'run':
        return `${pfx}-shadow-run`;
      case 'sleep':
      case 'rest':
      case 'lie':
      case 'sit':
      case 'shy':
        return `${pfx}-shadow-low`;
      default:
        return `${pfx}-shadow-idle`;
    }
  })();

  const maskId = (part: string) => `${pfx}-m-${uid}-${part}`;
  const blurFilterId = `${pfx}-blur-${uid}`;
  const shadowBlurId = `${pfx}-sblur-${uid}`;
  const pawBlurId = `${pfx}-pblur-${uid}`;

  return (
    <div
      ref={stageRef}
      role={interactive ? 'button' : 'img'}
      tabIndex={interactive && !careOverlay ? 0 : undefined}
      aria-label={interactive ? `Interagir com ${name}. ${manifest.ariaHint || 'Toque nas orelhas, cauda ou arraste para carinho.'}` : name}
      onKeyDown={(e) => {
        if (!interactive || careOverlay) return;
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onTap?.();
        }
      }}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerCancel}
      onPointerLeave={handlePointerCancel}
      style={interactive && !careOverlay ? { touchAction: 'none' } : undefined}
      data-mascot={manifest.species}
      data-rig="articulated-2d"
      data-action={activeAction}
      className={`relative inline-flex items-center justify-center select-none focus:outline-none focus-visible:ring-4 focus-visible:ring-[#DC6819]/35 rounded-[2rem] ${
        interactive && !careOverlay ? 'cursor-pointer' : ''
      } ${calmMode ? 'mascot-calm-mode' : ''} ${sizeClass} ${className}`}
    >
      {/* Definições únicas de máscaras suaves para o PNG oficial (escopadas via useId) */}
      <svg width="0" height="0" className="absolute pointer-events-none" aria-hidden="true">
        <defs>
          <filter id={blurFilterId} x="-10%" y="-10%" width="120%" height="120%">
            <feGaussianBlur stdDeviation="0.55" />
          </filter>
          <filter id={shadowBlurId} x="-25%" y="-80%" width="150%" height="260%">
            <feGaussianBlur stdDeviation="2.1" />
          </filter>
          <filter id={pawBlurId} x="-40%" y="-100%" width="180%" height="300%">
            <feGaussianBlur stdDeviation="0.75" />
          </filter>
          {(Object.keys(manifest.masks) as (keyof typeof manifest.masks)[]).map((part) => (
            <mask id={maskId(part)} key={part} maskUnits="userSpaceOnUse" x="0" y="0" width="100" height="100">
              <path
                d={manifest.masks[part]}
                fill="#FFFFFF"
                filter={part === 'tail' || part === 'head' ? `url(#${blurFilterId})` : undefined}
              />
            </mask>
          ))}
        </defs>
      </svg>

      {/* Halo visual ao arrastar alimento ou brinquedo até a Raposa */}
      {dropHighlight && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-[-6%] rounded-full border-4 border-dashed border-[#DC6819] bg-[#FFC938]/15 fox-drop-target z-20"
        />
      )}

      {/* Espelhamento suave quando a Raposa vira para caminhar à esquerda */}
      <div
        className="relative w-full h-full transition-transform duration-300"
        style={{ transform: facing === 'left' ? 'scaleX(-1)' : undefined }}
      >
        {/* Dupla sombra de contato ancorada nos pixels exatos das patas e sob o corpo/cauda */}
        {showShadow && (
          <svg
            viewBox="0 0 100 100"
            aria-hidden="true"
            className={`pointer-events-none absolute inset-0 w-full h-full overflow-visible ${pfx}-ground-shadow ${shadowClass}`}
          >
            {manifest.shadowEllipses ? (
              manifest.shadowEllipses.map((el, i) => (
                <ellipse
                  key={i}
                  cx={el.cx}
                  cy={el.cy}
                  rx={el.rx}
                  ry={el.ry}
                  fill={el.fill}
                  fillOpacity={el.opacity}
                  filter={`url(#${el.kind === 'paw' ? pawBlurId : shadowBlurId})`}
                />
              ))
            ) : (
              <>
                <ellipse cx={54.5} cy={92.0} rx={22.5} ry={3.8} fill="#301E0E" fillOpacity={0.22} filter={`url(#${shadowBlurId})`} />
                <ellipse cx={36.0} cy={90.8} rx={11.0} ry={2.3} fill="#301E0E" fillOpacity={0.14} filter={`url(#${shadowBlurId})`} />
                <ellipse cx={48.2} cy={90.5} rx={3.9} ry={1.3} fill="#26160A" fillOpacity={0.34} filter={`url(#${pawBlurId})`} />
                <ellipse cx={72.8} cy={89.9} rx={4.0} ry={1.25} fill="#26160A" fillOpacity={0.30} filter={`url(#${pawBlurId})`} />
                <ellipse cx={55.6} cy={92.4} rx={4.8} ry={1.45} fill="#26160A" fillOpacity={0.44} filter={`url(#${pawBlurId})`} />
                <ellipse cx={66.8} cy={92.4} rx={4.6} ry={1.45} fill="#26160A" fillOpacity={0.44} filter={`url(#${pawBlurId})`} />
              </>
            )}
          </svg>
        )}

      {/* RAIZ DO BONECO 2D ARTICULADO */}
      <div className={`relative w-full h-full ${pfx}-root ${pfx}-act-${activeAction}`}>
        {/* 1. CAUDA (atrás do tronco, pivô no quadril) */}
        <div
          className={`absolute inset-0 ${pfx}-part ${pfx}-tail`}
          style={{ transformOrigin: manifest.pivots.tail }}
        >
          <MaskedPart src={officialSrc} maskId={maskId('tail')} />
        </div>

        {/* 2. PERNAS TRASEIRAS */}
        <div
          className={`absolute inset-0 ${pfx}-part ${pfx}-leg-bl`}
          style={{ transformOrigin: manifest.pivots.legBL }}
        >
          <MaskedPart src={officialSrc} maskId={maskId('legBL')} />
        </div>
        <div
          className={`absolute inset-0 ${pfx}-part ${pfx}-leg-br`}
          style={{ transformOrigin: manifest.pivots.legBR }}
        >
          <MaskedPart src={officialSrc} maskId={maskId('legBR')} />
        </div>

        {/* 3. TRONCO */}
        <div
          className={`absolute inset-0 ${pfx}-part ${pfx}-torso`}
          style={{ transformOrigin: manifest.pivots.torso }}
        >
          <SeamLayer patches={manifest.seamPatches.behindTail} />
          <SeamLayer patches={manifest.seamPatches.behindLegs} />
          <SeamLayer patches={manifest.seamPatches.behindHead} />

          <MaskedPart src={officialSrc} maskId={maskId('torso')} alt={name} />

          {/* Patas dianteiras independentes */}
          <div
            className={`absolute inset-0 ${pfx}-part ${pfx}-leg-fl`}
            style={{ transformOrigin: manifest.pivots.legFL }}
          >
            <MaskedPart src={officialSrc} maskId={maskId('legFL')} />
          </div>
          <div
            className={`absolute inset-0 ${pfx}-part ${pfx}-leg-fr`}
            style={{ transformOrigin: manifest.pivots.legFR }}
          >
            <MaskedPart src={officialSrc} maskId={maskId('legFR')} />
          </div>

          <AccessoryOnJoint
            manifest={manifest}
            accessory={accessory}
            slot="torso"
            active={activeAction !== 'idle' && activeAction !== 'sleep'}
          />

          {/* Lenço oficial pintado (somente quando presente no PNG, ex: Raposa) */}
          {manifest.hasPaintedScarf && (
            <div
              className={`absolute inset-0 ${pfx}-part ${pfx}-scarf`}
              style={{ transformOrigin: manifest.pivots.scarf }}
            >
              <MaskedPart src={officialSrc} maskId={maskId('scarf')} />
              <div
                className={`absolute inset-0 ${pfx}-part ${pfx}-scarf-tails`}
                style={{ transformOrigin: manifest.pivots.scarfTails }}
              >
                <MaskedPart src={officialSrc} maskId={maskId('scarfTails')} />
              </div>
            </div>
          )}

          {/* 4. CABEÇA */}
          <div
            className="absolute inset-0 transition-transform duration-150"
            style={{
              transformOrigin: manifest.pivots.head,
              transform: strokeTilt ? `rotate(${strokeTilt}deg)` : undefined,
            }}
          >
            <div
              className={`absolute inset-0 ${pfx}-part ${pfx}-head`}
              style={{ transformOrigin: manifest.pivots.head }}
            >
              <SeamLayer patches={manifest.seamPatches.behindEars} />

              <div
                className={`absolute inset-0 ${pfx}-part ${pfx}-ear-l`}
                style={{ transformOrigin: manifest.pivots.earL }}
              >
                <MaskedPart src={officialSrc} maskId={maskId('earL')} />
              </div>
              <div
                className={`absolute inset-0 ${pfx}-part ${pfx}-ear-r`}
                style={{ transformOrigin: manifest.pivots.earR }}
              >
                <MaskedPart src={officialSrc} maskId={maskId('earR')} />
              </div>

              <MaskedPart src={officialSrc} maskId={maskId('head')} />

              <SeamLayer patches={manifest.seamPatches.behindSnout} />

              <div
                className={`absolute inset-0 ${pfx}-part ${pfx}-snout`}
                style={{ transformOrigin: manifest.pivots.snout }}
              >
                <MaskedPart src={officialSrc} maskId={maskId('snout')} />
              </div>

              {/* Camada facial dinâmica: piscadas CONTÍNUAS, expressões, bocejo e mastigação */}
              {showAccents && (
                <svg
                  viewBox="0 0 100 100"
                  className="pointer-events-none absolute inset-0 w-full h-full overflow-visible"
                  aria-hidden="true"
                >
                  <defs>
                    {manifest.eyes.map((eye, idx) => (
                      <radialGradient key={idx} id={`fox-lid-${uid}-${idx}`} cx="50%" cy="50%" r="50%">
                        <stop offset="56%" stopColor={eye.lidColor} stopOpacity="0.98" />
                        <stop offset="100%" stopColor={eye.lidColor} stopOpacity="0" />
                      </radialGradient>
                    ))}
                    <radialGradient id={`fox-blush-${uid}`} cx="50%" cy="50%" r="50%">
                      <stop offset="0%" stopColor="#F48A7E" stopOpacity="0.55" />
                      <stop offset="100%" stopColor="#F48A7E" stopOpacity="0" />
                    </radialGradient>
                  </defs>

                  {/* Bochechas suavemente coradas no carinho/comida/festa */}
                  {showBlush &&
                    manifest.cheeks.map((ch, idx) => (
                      <ellipse
                        key={`blush-${idx}`}
                        cx={ch.cx}
                        cy={ch.cy}
                        rx={ch.rx}
                        ry={ch.ry}
                        fill={`url(#fox-blush-${uid})`}
                      />
                    ))}

                  {/* Olhos: fechados (sono), felizes (carinho/festa), surpresa, tímida ou piscada natural contínua */}
                  {manifest.eyes.map((eye, idx) => (
                    <g
                      key={`eye-${idx}`}
                      transform={`translate(${eye.cx}, ${eye.cy}) rotate(${eye.rot})`}
                    >
                      {showClosedEyes ? (
                        <>
                          <ellipse cx={0} cy={0} rx={eye.rx * 1.18} ry={eye.ry * 1.14} fill={`url(#fox-lid-${uid}-${idx})`} />
                          <path
                            d={`M ${-eye.rx * 0.78} ${eye.ry * 0.14} Q 0 ${eye.ry * 0.68} ${eye.rx * 0.78} ${eye.ry * 0.14}`}
                            fill="none"
                            stroke={eye.lashColor}
                            strokeWidth="1.08"
                            strokeLinecap="round"
                          />
                        </>
                      ) : showHappyEyes ? (
                        <>
                          <ellipse cx={0} cy={0} rx={eye.rx * 1.18} ry={eye.ry * 1.14} fill={`url(#fox-lid-${uid}-${idx})`} />
                          <path
                            d={`M ${-eye.rx * 0.72} ${eye.ry * 0.25} Q 0 ${-eye.ry * 0.72} ${eye.rx * 0.72} ${eye.ry * 0.25}`}
                            fill="none"
                            stroke={eye.lashColor}
                            strokeWidth="1.15"
                            strokeLinecap="round"
                          />
                        </>
                      ) : showSurprisedEyes ? (
                        <>
                          <path
                            d={`M ${-eye.rx * 0.76} ${-eye.ry * 1.12} Q 0 ${-eye.ry * 1.65} ${eye.rx * 0.76} ${-eye.ry * 1.12}`}
                            fill="none"
                            stroke={eye.lashColor}
                            strokeWidth="0.95"
                            strokeLinecap="round"
                          />
                          <circle cx={-eye.rx * 0.28} cy={-eye.ry * 0.26} r="0.95" fill="#FFFFFF" opacity="0.95" />
                        </>
                      ) : showShyEyes ? (
                        <>
                          <path
                            d={`M ${-eye.rx * 0.74} ${-eye.ry * 0.85} Q 0 ${-eye.ry * 0.42} ${eye.rx * 0.74} ${-eye.ry * 0.85}`}
                            fill="none"
                            stroke={eye.lashColor}
                            strokeWidth="0.88"
                            strokeLinecap="round"
                            opacity="0.85"
                          />
                          <g className={`${pfx}-blink`} style={{ animationDelay: `${idx * 0.04}s` }}>
                            <ellipse cx={0} cy={0} rx={eye.rx * 1.18} ry={eye.ry * 1.12} fill={`url(#fox-lid-${uid}-${idx})`} />
                            <path
                              d={`M ${-eye.rx * 0.74} ${eye.ry * 0.18} Q 0 ${eye.ry * 0.56} ${eye.rx * 0.74} ${eye.ry * 0.18}`}
                              fill="none"
                              stroke={eye.lashColor}
                              strokeWidth="1.02"
                              strokeLinecap="round"
                            />
                          </g>
                        </>
                      ) : (
                        <g className={`${pfx}-blink`} style={{ animationDelay: `${idx * 0.04}s` }}>
                          <ellipse cx={0} cy={0} rx={eye.rx * 1.18} ry={eye.ry * 1.12} fill={`url(#fox-lid-${uid}-${idx})`} />
                          <path
                            d={`M ${-eye.rx * 0.74} ${eye.ry * 0.18} Q 0 ${eye.ry * 0.56} ${eye.rx * 0.74} ${eye.ry * 0.18}`}
                            fill="none"
                            stroke={eye.lashColor}
                            strokeWidth="1.02"
                            strokeLinecap="round"
                          />
                        </g>
                      )}
                    </g>
                  ))}

                  {/* Boca dinâmica de mastigação durante alimentação */}
                  {showChewMouth && (
                    <g transform={`translate(${manifest.mouth.cx}, ${manifest.mouth.cy})`}>
                      <ellipse cx={0} cy={0.3} rx={manifest.mouth.w * 0.95} ry={manifest.mouth.h * 0.95} fill={manifest.mouth.chinColor} opacity="0.96" />
                      <g className={`${pfx}-chew-mouth`}>
                        <path
                          d={`M ${-manifest.mouth.w * 0.42} -0.6 Q 0 ${manifest.mouth.h * 1.05} ${manifest.mouth.w * 0.42} -0.6 Z`}
                          fill={manifest.mouth.insideColor}
                          stroke={manifest.mouth.outlineColor}
                          strokeWidth="0.6"
                        />
                        <ellipse
                          cx={0}
                          cy={manifest.mouth.h * 0.38}
                          rx={manifest.mouth.w * 0.2}
                          ry={manifest.mouth.h * 0.28}
                          fill={manifest.mouth.tongueColor}
                        />
                      </g>
                    </g>
                  )}

                  {/* Bocejo suave durante comportamento espontâneo */}
                  {showYawnMouth && (
                    <g transform={`translate(${manifest.mouth.cx}, ${manifest.mouth.cy + 0.2})`}>
                      <ellipse cx={0} cy={0.2} rx={manifest.mouth.w * 0.55} ry={manifest.mouth.h * 0.85} fill={manifest.mouth.chinColor} opacity="0.96" />
                      <ellipse
                        cx={0}
                        cy={0.4}
                        rx={manifest.mouth.w * 0.34}
                        ry={manifest.mouth.h * 0.72}
                        fill={manifest.mouth.insideColor}
                        stroke={manifest.mouth.outlineColor}
                        strokeWidth="0.6"
                        className={`${pfx}-yawn-mouth`}
                      />
                      <ellipse cx={0} cy={manifest.mouth.h * 0.38} rx={manifest.mouth.w * 0.2} ry={manifest.mouth.h * 0.25} fill={manifest.mouth.tongueColor} />
                    </g>
                  )}

                  {/* Ondas suaves de farejar */}
                  {activeAction === 'sniff' && (
                    <g transform={`translate(${manifest.nosePoint.x + 5}, ${manifest.nosePoint.y})`}>
                      <path
                        d="M 0 -2 Q 4 -5 7 -1"
                        fill="none"
                        stroke={manifest.accentColor}
                        strokeWidth="1.2"
                        strokeLinecap="round"
                        className="mascot-wave-1"
                      />
                      <path
                        d="M 2 3 Q 6 0 9 4"
                        fill="none"
                        stroke={manifest.accentColor}
                        strokeWidth="1.2"
                        strokeLinecap="round"
                        className="mascot-wave-2"
                      />
                    </g>
                  )}

                  {/* Brilho de pelagem molhada no banho/riacho */}
                  {(isWet || activeAction === 'wet' || activeAction === 'splash') && (
                    <g opacity="0.9">
                      <circle cx={pfx === 'rabbit' ? 38 : 48} cy={pfx === 'rabbit' ? 24 : 31} r="1.4" fill="#BAE6FD" stroke="#0284C7" strokeWidth="0.5" className="fox-wet-drop" />
                      <circle cx={pfx === 'rabbit' ? 66 : 71} cy={pfx === 'rabbit' ? 26 : 29} r="1.2" fill="#BAE6FD" stroke="#0284C7" strokeWidth="0.5" className="fox-wet-drop" style={{ animationDelay: '0.25s' }} />
                      <circle cx={pfx === 'rabbit' ? 50 : 56} cy={pfx === 'rabbit' ? 56 : 52} r="1.3" fill="#E0F2FE" stroke="#0284C7" strokeWidth="0.5" className="fox-wet-drop" style={{ animationDelay: '0.5s' }} />
                    </g>
                  )}
                </svg>
              )}

              {/* Chapéu/laço ancorados na cabeça — acompanham todo movimento! */}
              <AccessoryOnJoint
                manifest={manifest}
                accessory={accessory}
                slot="head"
                active={activeAction !== 'idle' && activeAction !== 'sleep'}
              />
            </div>
          </div>
        </div>

        {/* Poeirinha sutil nos passos/salto ou respingos no riacho */}
        {showAccents && (activeAction === 'walk' || activeAction === 'run' || activeAction === 'jump') && (
          <svg
            viewBox="0 0 100 100"
            className="pointer-events-none absolute inset-0 w-full h-full overflow-visible"
            aria-hidden="true"
          >
            <circle cx={42} cy={91} r="2.2" fill="#DFCBB0" className="mascot-dust-l" />
            <circle cx={75} cy={91} r="2.2" fill="#DFCBB0" className="mascot-dust-r" />
          </svg>
        )}
        {showAccents && (activeAction === 'splash' || activeAction === 'wet') && (
          <svg
            viewBox="0 0 100 100"
            className="pointer-events-none absolute inset-0 w-full h-full overflow-visible"
            aria-hidden="true"
          >
            <circle cx={44} cy={88} r="2.6" fill="#7DD3FC" className="mascot-dust-l" />
            <circle cx={74} cy={88} r="2.6" fill="#BAE6FD" className="mascot-dust-r" />
            <circle cx={60} cy={84} r="2.0" fill="#38BDF8" className="fox-wet-drop" />
          </svg>
        )}
        {showAccents && activeAction === 'shake' && (
          <svg
            viewBox="0 0 100 100"
            className="pointer-events-none absolute inset-0 w-full h-full overflow-visible"
            aria-hidden="true"
          >
            <circle cx={34} cy={38} r="2.4" fill="#7DD3FC" className="fox-shake-drop" style={{ '--drop-x': '-22px' } as React.CSSProperties} />
            <circle cx={82} cy={36} r="2.4" fill="#38BDF8" className="fox-shake-drop" style={{ '--drop-x': '24px', animationDelay: '0.12s' } as React.CSSProperties} />
            <circle cx={28} cy={62} r="2.2" fill="#BAE6FD" className="fox-shake-drop" style={{ '--drop-x': '-26px', animationDelay: '0.24s' } as React.CSSProperties} />
            <circle cx={84} cy={58} r="2.1" fill="#7DD3FC" className="fox-shake-drop" style={{ '--drop-x': '22px', animationDelay: '0.18s' } as React.CSSProperties} />
          </svg>
        )}
      </div>
      </div>

      {/* Alimento voando até a boca durante alimentação */}
      {activeAction === 'eating' && incomingFood && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute z-20 mascot-food-fly"
          style={{
            left: `${manifest.mouth.cx - 8}%`,
            top: `${manifest.mouth.cy - 8}%`,
          }}
        >
          {incomingFood}
        </div>
      )}

      {/* Copinho de água animado durante drink */}
      {activeAction === 'drink' && incomingCup && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute z-20 animate-bounce"
          style={{
            left: `${manifest.mouth.cx - 2}%`,
            top: `${manifest.mouth.cy + 1}%`,
          }}
        >
          {incomingCup}
        </div>
      )}

      {/* Partículas afetivas leves (zero emojis) */}
      {showAccents && !calmMode && (
        <div className="pointer-events-none absolute inset-0 z-10" aria-hidden="true">
          {(activeAction === 'pet' || activeAction === 'tail_wag' || activeAction === 'call') && (
            <>
              <Heart className="w-5 h-5 text-[#E11D48] fill-[#FB7185] absolute top-[8%] right-[10%] mascot-fx-1" />
              <Sparkles className="w-4 h-4 text-[#E5A500] absolute top-[18%] left-[14%] mascot-fx-2" />
            </>
          )}
          {(activeAction === 'celebrate' || activeAction === 'binky' || activeAction === 'wake') && (
            <>
              <Star className="w-5 h-5 text-[#E5A500] fill-[#FFC938] absolute top-[6%] left-[12%] mascot-fx-1" />
              <Sparkles className="w-5 h-5 text-[#0B74B8] absolute top-[8%] right-[8%] mascot-fx-2" />
              <Star className="w-4 h-4 text-[#DC6819] fill-[#FF8C3B] absolute top-[28%] right-[2%] mascot-fx-1" />
            </>
          )}
          {activeAction === 'ear_twitch' && (
            <Sparkles className="w-4 h-4 text-[#1F8A5B] absolute top-[8%] left-[16%] mascot-fx-1" />
          )}
          {activeAction === 'surprise' && (
            <svg
              viewBox="0 0 24 24"
              className="w-6 h-6 text-[#DC6819] absolute top-[4%] right-[14%] mascot-fx-1"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.6"
              strokeLinecap="round"
            >
              <line x1="12" y1="3" x2="12" y2="14" />
              <circle cx="12" cy="19" r="1.3" fill="currentColor" stroke="none" />
            </svg>
          )}
          {activeAction === 'shy' && (
            <Wind className="w-4 h-4 text-[#64748B]/80 absolute top-[14%] left-[10%] mascot-fx-2" />
          )}
          {(activeAction === 'eating' || activeAction === 'drink') && (
            <>
              <Sparkles className="w-4 h-4 text-[#1F8A5B] absolute top-[14%] right-[12%] mascot-fx-1" />
              <Heart className="w-4 h-4 text-[#DC6819] fill-[#FDBA74] absolute top-[22%] left-[12%] mascot-fx-2" />
            </>
          )}
          {activeAction === 'play' && (
            <Music className="w-4 h-4 text-[#0B74B8] absolute top-[10%] left-[14%] mascot-fx-note" />
          )}
          {(activeAction === 'rest' || activeAction === 'lie') && (
            <Wind className="w-5 h-5 text-[#0B74B8]/70 absolute top-[18%] right-[10%] mascot-fx-1" />
          )}
          {activeAction === 'sleep' && (
            <div className="font-display font-bold text-[#0B74B8]">
              <span className="absolute top-[10%] right-[14%] text-lg mascot-fx-1">z</span>
              <span className="absolute top-[22%] right-[6%] text-sm mascot-fx-2">Z</span>
            </div>
          )}
        </div>
      )}

      {/* Sobreposições interativas (Banho em 3 passos / Bolinha) */}
      {careOverlay}
    </div>
  );
}

export type { MascotAction };
