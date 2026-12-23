import { useCallback, useEffect, useRef, useState } from 'react';
import { Carrot, Check, CircleDot, Droplets, Flower2, Leaf, Minus, Sparkles, Wind } from 'lucide-react';
import type { PetToyId } from '../../lib/petWorldTypes';

export type BathStep = 'wet' | 'soap' | 'rinse' | 'dry' | 'done';

interface FoamBubble {
  id: number;
  x: number;
  y: number;
  size: number;
}

interface WaterDrop {
  id: number;
  x: number;
  y: number;
}

interface FoxCareOverlayProps {
  mode: 'bath' | 'play';
  bathStep: BathStep;
  toy?: PetToyId;
  cleanLabel?: string;
  onBathStepChange: (step: BathStep) => void;
  onBathComplete: () => void;
  onPlayBallHit: (toy: PetToyId) => void;
  onScrubPulse?: (step: BathStep) => void;
  calmMode?: boolean;
}

/**
 * Sobreposição interativa para banho completo em 4 passos
 * (Molhar -> Ensaboar -> Enxaguar -> Secar)
 * e brincadeiras com brinquedos interativos.
 */
export function FoxCareOverlay({
  mode,
  bathStep,
  toy = 'ball',
  cleanLabel = 'Limpinha e cheirosa!',
  onBathStepChange,
  onBathComplete,
  onPlayBallHit,
  onScrubPulse,
  calmMode = false,
}: FoxCareOverlayProps) {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const nextIdRef = useRef(1);
  const lastEmitRef = useRef(0);

  const [wetProgress, setWetProgress] = useState(0);
  const [bubbles, setBubbles] = useState<FoamBubble[]>([]);
  const [drops, setDrops] = useState<WaterDrop[]>([]);
  const [dryProgress, setDryProgress] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [cursor, setCursor] = useState<{ x: number; y: number } | null>(null);
  const [toyPos, setToyPos] = useState<{ x: number; y: number; hop: boolean }>({
    x: 80,
    y: 72,
    hop: false,
  });
  const [playBubbles, setPlayBubbles] = useState<{ id: number; x: number; y: number; size: number }[]>([
    { id: 1, x: 22, y: 26, size: 28 },
    { id: 2, x: 78, y: 22, size: 24 },
    { id: 3, x: 84, y: 54, size: 22 },
  ]);

  useEffect(() => {
    if (mode === 'bath' && bathStep === 'wet') {
      setWetProgress(0);
      setBubbles([]);
      setDrops([]);
      setDryProgress(0);
    }
  }, [mode, bathStep]);

  const toLocalPct = (clientX: number, clientY: number) => {
    const rect = stageRef.current?.getBoundingClientRect();
    if (!rect || rect.width === 0 || rect.height === 0) return { x: 50, y: 50 };
    return {
      x: Math.min(92, Math.max(8, ((clientX - rect.left) / rect.width) * 100)),
      y: Math.min(90, Math.max(10, ((clientY - rect.top) / rect.height) * 100)),
    };
  };

  const applyBathActionAt = useCallback(
    (x: number, y: number) => {
      const now = Date.now();
      if (now - lastEmitRef.current < 75) return;
      lastEmitRef.current = now;

      if (bathStep === 'wet') {
        const dropId = nextIdRef.current++;
        setDrops((prev) => [...prev.slice(-14), { id: dropId, x, y }]);
        setWetProgress((p) => Math.min(100, p + 16));
        onScrubPulse?.('wet');
      } else if (bathStep === 'soap') {
        setBubbles((prev) => {
          if (prev.length >= 26) return prev;
          const id = nextIdRef.current++;
          return [
            ...prev,
            {
              id,
              x: x + (Math.random() - 0.5) * 8,
              y: y + (Math.random() - 0.5) * 8,
              size: 16 + Math.random() * 18,
            },
          ];
        });
        onScrubPulse?.('soap');
      } else if (bathStep === 'rinse') {
        const dropId = nextIdRef.current++;
        setDrops((prev) => [...prev.slice(-14), { id: dropId, x, y }]);
        setBubbles((prev) => prev.filter((b) => Math.hypot(b.x - x, b.y - y) > 20));
        onScrubPulse?.('rinse');
      } else if (bathStep === 'dry') {
        setDryProgress((p) => Math.min(100, p + 14));
        onScrubPulse?.('dry');
      }
    },
    [bathStep, onScrubPulse]
  );

  // Auto-advance between completed bath stages
  useEffect(() => {
    if (mode !== 'bath') return;
    if (bathStep === 'wet' && wetProgress >= 100) {
      const t = window.setTimeout(() => onBathStepChange('soap'), 360);
      return () => window.clearTimeout(t);
    }
  }, [mode, bathStep, wetProgress, onBathStepChange]);

  useEffect(() => {
    if (mode !== 'bath') return;
    if (bathStep === 'rinse' && bubbles.length === 0) {
      const t = window.setTimeout(() => onBathStepChange('dry'), 320);
      return () => window.clearTimeout(t);
    }
  }, [mode, bathStep, bubbles.length, onBathStepChange]);

  useEffect(() => {
    if (mode !== 'bath') return;
    if (bathStep === 'dry' && dryProgress >= 100) {
      onBathStepChange('done');
      onBathComplete();
    }
  }, [mode, bathStep, dryProgress, onBathStepChange, onBathComplete]);

  useEffect(() => {
    if (drops.length === 0) return;
    const t = window.setTimeout(() => setDrops((prev) => prev.slice(1)), 420);
    return () => window.clearTimeout(t);
  }, [drops]);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (mode !== 'bath' || bathStep === 'done') return;
    e.currentTarget.setPointerCapture?.(e.pointerId);
    setIsDragging(true);
    const pt = toLocalPct(e.clientX, e.clientY);
    setCursor(pt);
    applyBathActionAt(pt.x, pt.y);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging || mode !== 'bath' || bathStep === 'done') return;
    const pt = toLocalPct(e.clientX, e.clientY);
    setCursor(pt);
    applyBathActionAt(pt.x, pt.y);
  };

  const handlePointerUp = () => {
    setIsDragging(false);
    setCursor(null);
  };

  const triggerToy = () => {
    const spots = [
      { x: 18, y: 74 },
      { x: 82, y: 70 },
      { x: 24, y: 24 },
      { x: 78, y: 22 },
      { x: 52, y: 14 },
    ];
    const next = spots[Math.floor(Math.random() * spots.length)];
    setToyPos({ ...next, hop: true });
    onPlayBallHit(toy);
    window.setTimeout(() => setToyPos((p) => ({ ...p, hop: false })), 450);
  };

  const popPlayBubble = (id: number) => {
    onPlayBallHit('bubbles');
    setPlayBubbles((prev) => {
      const remaining = prev.filter((b) => b.id !== id);
      if (remaining.length >= 2) return remaining;
      return [
        ...remaining,
        {
          id: nextIdRef.current++ + 100,
          x: 15 + Math.random() * 70,
          y: 16 + Math.random() * 52,
          size: 20 + Math.random() * 14,
        },
        {
          id: nextIdRef.current++ + 101,
          x: 15 + Math.random() * 70,
          y: 16 + Math.random() * 52,
          size: 22 + Math.random() * 14,
        },
      ];
    });
  };

  const handleQuickWet = () => {
    setDrops([
      { id: nextIdRef.current++, x: 46, y: 24 },
      { id: nextIdRef.current++, x: 64, y: 30 },
      { id: nextIdRef.current++, x: 55, y: 52 },
      { id: nextIdRef.current++, x: 42, y: 66 },
    ]);
    setWetProgress(100);
    onScrubPulse?.('wet');
  };

  const handleQuickSoap = () => {
    const presets: FoamBubble[] = [
      { id: nextIdRef.current++, x: 46, y: 38, size: 22 },
      { id: nextIdRef.current++, x: 64, y: 36, size: 26 },
      { id: nextIdRef.current++, x: 54, y: 58, size: 28 },
      { id: nextIdRef.current++, x: 34, y: 74, size: 24 },
      { id: nextIdRef.current++, x: 68, y: 70, size: 22 },
      { id: nextIdRef.current++, x: 50, y: 25, size: 18 },
      { id: nextIdRef.current++, x: 74, y: 50, size: 20 },
      { id: nextIdRef.current++, x: 42, y: 52, size: 24 },
    ];
    setBubbles((prev) => [...prev.slice(-14), ...presets].slice(0, 26));
    onScrubPulse?.('soap');
  };

  const handleQuickRinse = () => {
    setDrops([
      { id: nextIdRef.current++, x: 45, y: 28 },
      { id: nextIdRef.current++, x: 60, y: 32 },
      { id: nextIdRef.current++, x: 55, y: 55 },
      { id: nextIdRef.current++, x: 36, y: 68 },
    ]);
    setBubbles([]);
    onScrubPulse?.('rinse');
  };

  const handleQuickDry = () => {
    setDryProgress(100);
    onScrubPulse?.('dry');
  };

  if (mode === 'play') {
    if (toy === 'bubbles') {
      return (
        <div className="pointer-events-none absolute inset-0 z-20">
          {playBubbles.map((b) => (
            <button
              key={b.id}
              type="button"
              onClick={() => popPlayBubble(b.id)}
              aria-label="Estourar bolha"
              style={{
                left: `${b.x}%`,
                top: `${b.y}%`,
                width: `${b.size + 16}px`,
                height: `${b.size + 16}px`,
              }}
              className={`pointer-events-auto absolute -translate-x-1/2 -translate-y-1/2 rounded-full bg-gradient-to-br from-white/90 via-[#E0F2FE]/80 to-[#BAE6FD]/70 border-2 border-white shadow-[0_4px_12px_rgba(11,116,184,0.28)] cursor-pointer active:scale-75 transition-transform ${
                calmMode ? '' : 'fox-bubble-float'
              }`}
            >
              <span className="block w-1/3 h-1/3 rounded-full bg-white/95 m-[16%]" />
            </button>
          ))}
        </div>
      );
    }

    return (
      <div className="pointer-events-none absolute inset-0 z-20">
        <button
          type="button"
          onClick={triggerToy}
          aria-label={
            toy === 'leaf'
              ? 'Brincar com a folha dançante'
              : toy === 'stick'
                ? 'Jogar o graveto'
                : toy === 'plush_carrot'
                  ? 'Brincar com a cenourinha fofa'
                  : toy === 'clover_ring'
                    ? 'Brincar com a argola de trevo'
                    : toy === 'meadow_ball'
                      ? 'Brincar com a bola do prado'
                      : 'Brincar com a bolinha'
          }
          className={`pointer-events-auto absolute -translate-x-1/2 -translate-y-1/2 w-12 h-12 rounded-full border-2 border-white shadow-lg flex items-center justify-center transition-all duration-500 cursor-pointer active:scale-90 ${
            toy === 'leaf' || toy === 'clover_ring'
              ? 'bg-gradient-to-br from-[#34D399] to-[#1F8A5B]'
              : toy === 'stick'
                ? 'bg-gradient-to-br from-[#C08A5B] to-[#7C4A22]'
                : toy === 'plush_carrot'
                  ? 'bg-gradient-to-br from-[#FB923C] via-[#F97316] to-[#C2410C]'
                  : toy === 'meadow_ball'
                    ? 'bg-gradient-to-br from-[#FDE047] via-[#84CC16] to-[#16A34A]'
                    : 'bg-gradient-to-br from-[#FFD23F] via-[#F59E0B] to-[#DC6819]'
          } ${toyPos.hop && !calmMode ? 'scale-125 rotate-12' : 'scale-100'}`}
          style={{ left: `${toyPos.x}%`, top: `${toyPos.y}%` }}
        >
          {toy === 'leaf' ? (
            <Leaf className="w-6 h-6 text-white drop-shadow-sm" />
          ) : toy === 'stick' ? (
            <Minus className="w-7 h-7 text-[#FEF3C7] -rotate-45 stroke-[3.5]" />
          ) : toy === 'plush_carrot' ? (
            <Carrot className="w-6 h-6 text-white drop-shadow-sm" />
          ) : toy === 'clover_ring' ? (
            <Flower2 className="w-6 h-6 text-white drop-shadow-sm" />
          ) : (
            <CircleDot className="w-6 h-6 text-white drop-shadow-sm" />
          )}
        </button>
      </div>
    );
  }

  // Modo Banho interativo (4 passos reais: Molhar -> Ensaboar -> Enxaguar -> Secar)
  return (
    <>
      <div
        ref={stageRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        style={{ touchAction: 'none' }}
        aria-label="Área interativa do banho"
        className={`absolute inset-0 z-20 rounded-[2rem] ${
          bathStep === 'done' ? 'pointer-events-none' : 'cursor-pointer'
        }`}
      >
        {bubbles.map((b) => (
          <div
            key={b.id}
            style={{
              left: `${b.x}%`,
              top: `${b.y}%`,
              width: `${b.size}px`,
              height: `${b.size}px`,
            }}
            className={`pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 rounded-full bg-gradient-to-br from-white/95 via-[#E0F2FE]/90 to-[#BAE6FD]/80 border border-white shadow-[0_2px_8px_rgba(14,165,233,0.28)] ${
              calmMode ? '' : 'fox-bubble-float'
            }`}
          >
            <span className="block w-1/3 h-1/3 rounded-full bg-white/95 m-[16%]" />
          </div>
        ))}

        {drops.map((d) => (
          <Droplets
            key={d.id}
            style={{ left: `${d.x}%`, top: `${d.y}%` }}
            className={`pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 w-6 h-6 text-[#0284C7] fill-[#7DD3FC] ${
              calmMode ? '' : 'fox-water-drop'
            }`}
          />
        ))}

        {cursor && (bathStep === 'wet' || bathStep === 'rinse') && (
          <div
            style={{ left: `${cursor.x}%`, top: `${cursor.y}%` }}
            className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 w-11 h-11 rounded-full bg-[#38BDF8] border-2 border-white shadow-md flex items-center justify-center"
          >
            <Droplets className="w-5 h-5 text-white" />
          </div>
        )}

        {cursor && bathStep === 'soap' && (
          <div
            style={{ left: `${cursor.x}%`, top: `${cursor.y}%` }}
            className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 w-12 h-9 rounded-2xl bg-[#FDE047] border-2 border-[#CA8A04] shadow-md flex items-center justify-center"
          >
            <Sparkles className="w-4 h-4 text-[#854D0E]" />
          </div>
        )}

        {cursor && bathStep === 'dry' && (
          <div
            style={{ left: `${cursor.x}%`, top: `${cursor.y}%` }}
            className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 w-13 h-10 rounded-xl bg-[#FDF2F8] border-2 border-[#F472B6] shadow-md flex items-center justify-center"
          >
            <Wind className="w-5 h-5 text-[#DB2777]" />
          </div>
        )}

        {bathStep === 'done' && (
          <div className="pointer-events-none absolute inset-0 flex items-start justify-center pt-2">
            <Sparkles className="w-7 h-7 text-[#0EA5E9] fox-clean-sparkle" />
          </div>
        )}
      </div>

      {/* Barra compacta de etapas e atalhos de um toque */}
      <div className="absolute -bottom-3 left-1/2 -translate-x-1/2 z-30 flex items-center gap-1.5 bg-white/95 border border-[#BAE6FD] shadow-sm rounded-2xl px-2.5 py-1.5 whitespace-nowrap">
        {bathStep === 'wet' && (
          <button
            type="button"
            onClick={handleQuickWet}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-[#0284C7] text-white text-[11px] font-bold cursor-pointer"
          >
            <Droplets className="w-3.5 h-3.5" />
            1. Molhar ({wetProgress}%)
          </button>
        )}
        {bathStep === 'soap' && (
          <>
            <button
              type="button"
              onClick={handleQuickSoap}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-[#FEF9C3] text-[#854D0E] text-[11px] font-bold cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5" />
              2. Ensaboar ({bubbles.length})
            </button>
            {bubbles.length >= 4 && (
              <button
                type="button"
                onClick={() => onBathStepChange('rinse')}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-[#0B74B8] text-white text-[11px] font-bold cursor-pointer"
              >
                <Droplets className="w-3.5 h-3.5" />
                3. Enxaguar
              </button>
            )}
          </>
        )}
        {bathStep === 'rinse' && (
          <button
            type="button"
            onClick={handleQuickRinse}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-[#0284C7] text-white text-[11px] font-bold cursor-pointer"
          >
            <Droplets className="w-3.5 h-3.5" />
            3. Enxaguar ({bubbles.length})
          </button>
        )}
        {bathStep === 'dry' && (
          <button
            type="button"
            onClick={handleQuickDry}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-[#DB2777] text-white text-[11px] font-bold cursor-pointer"
          >
            <Wind className="w-3.5 h-3.5" />
            4. Secar ({dryProgress}%)
          </button>
        )}
        {bathStep === 'done' && (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 text-[#16794E] text-[11px] font-bold">
            <Check className="w-3.5 h-3.5" />
            {cleanLabel}
          </span>
        )}
      </div>
    </>
  );
}
