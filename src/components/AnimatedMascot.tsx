import { type ReactNode } from 'react';
import { Heart, Music, Sparkles, Star, Wind } from 'lucide-react';
import type { PetSpecies } from '../types/saluve';

export type MascotMood = 'idle' | 'happy' | 'celebrate' | 'eating' | 'rest' | 'sleep';

interface EyeSpec {
  cx: number;
  cy: number;
  rx: number;
  ry: number;
  rot?: number;
}

interface MascotRigConfig {
  eyes: EyeSpec[];
  lidColor: string;
  lashColor: string;
  blinkClass: 'mascot-blink-normal' | 'mascot-blink-slow';
  shadowWidth: string;
  shadowOffsetBottom: string;
  idleClass: string;
  tapMessages: string[];
  accentColor: string;
  mouthPoint?: { x: number; y: number };
}

/**
 * Coordenadas calibradas sobre o canvas padronizado 1024x1024 transparente de cada mascote,
 * permitindo piscar natural e olhos suavemente fechados no estado de sono sem deformar o desenho.
 */
export const MASCOT_RIGS: Record<PetSpecies, MascotRigConfig> = {
  fox: {
    eyes: [
      { cx: 54.0, cy: 38.0, rx: 4.5, ry: 3.6, rot: -4 },
      { cx: 67.5, cy: 36.8, rx: 4.2, ry: 3.4, rot: 4 },
    ],
    lidColor: '#F39E38',
    lashColor: '#56290E',
    blinkClass: 'mascot-blink-normal',
    shadowWidth: '58%',
    shadowOffsetBottom: '3%',
    idleClass: 'mascot-anim-fox-idle',
    accentColor: '#DC6819',
    mouthPoint: { x: 61, y: 46 },
    tapMessages: [
      'Orelhas atentas! Que trilha vamos explorar hoje?',
      'A cauda está abanando de alegria por ver você!',
      'Prontinha para descobrir pistas novas na ilha!',
    ],
  },
  turtle: {
    eyes: [
      { cx: 65.5, cy: 23.0, rx: 3.7, ry: 3.6, rot: -6 },
      { cx: 81.5, cy: 22.8, rx: 3.5, ry: 3.5, rot: 6 },
    ],
    lidColor: '#A9BE96',
    lashColor: '#485A3F',
    blinkClass: 'mascot-blink-slow',
    shadowWidth: '68%',
    shadowOffsetBottom: '4%',
    idleClass: 'mascot-anim-turtle-idle',
    accentColor: '#1F8A5B',
    mouthPoint: { x: 74, y: 31 },
    tapMessages: [
      'Cada passo tranquilo leva a uma grande conquista.',
      'Que bom explorar sem pressa ao seu lado!',
      'Casco seguro e coração sereno para aprender.',
    ],
  },
  bird: {
    eyes: [
      { cx: 53.0, cy: 37.5, rx: 4.5, ry: 4.2, rot: -5 },
      { cx: 71.0, cy: 38.0, rx: 4.3, ry: 4.0, rot: 8 },
    ],
    lidColor: '#49A9D8',
    lashColor: '#1B4965',
    blinkClass: 'mascot-blink-normal',
    shadowWidth: '42%',
    shadowOffsetBottom: '3%',
    idleClass: 'mascot-anim-bird-idle',
    accentColor: '#0B74B8',
    mouthPoint: { x: 63, y: 43 },
    tapMessages: [
      'Bem-te-vi! Que alegria cantar para você hoje!',
      'Asas batendo: adoro comemorar cada descoberta!',
      'Vamos soltar a imaginação nas missões da ilha!',
    ],
  },
  capybara: {
    eyes: [{ cx: 52.0, cy: 26.5, rx: 4.3, ry: 4.2, rot: -8 }],
    lidColor: '#C58650',
    lashColor: '#4D2D17',
    blinkClass: 'mascot-blink-slow',
    shadowWidth: '58%',
    shadowOffsetBottom: '2%',
    idleClass: 'mascot-anim-capybara-idle',
    accentColor: '#8C5A3C',
    mouthPoint: { x: 68, y: 38 },
    tapMessages: [
      'Um abraço quentinho e tranquilo para começar!',
      'Tudo fica mais leve quando exploramos juntos.',
      'Que carinho bom! Estou sempre aqui com você.',
    ],
  },
  hedgehog: {
    eyes: [
      { cx: 58.0, cy: 37.5, rx: 4.4, ry: 4.0, rot: -5 },
      { cx: 71.5, cy: 34.5, rx: 3.5, ry: 3.6, rot: 4 },
    ],
    lidColor: '#F3DFBE',
    lashColor: '#56361D',
    blinkClass: 'mascot-blink-normal',
    shadowWidth: '50%',
    shadowOffsetBottom: '2%',
    idleClass: 'mascot-anim-hedgehog-idle',
    accentColor: '#A66A2E',
    mouthPoint: { x: 69, y: 44 },
    tapMessages: [
      'Olha só! Já estou observando cada detalhe!',
      'Curiosidade ligada: qual desafio vem agora?',
      'Adoro prestar atenção nas pistas com você!',
    ],
  },
  rabbit: {
    eyes: [
      { cx: 51.0, cy: 37.0, rx: 4.4, ry: 4.5, rot: -8 },
      { cx: 64.2, cy: 34.0, rx: 3.8, ry: 4.0, rot: 4 },
    ],
    lidColor: '#F0E4CF',
    lashColor: '#5C3C24',
    blinkClass: 'mascot-blink-normal',
    shadowWidth: '48%',
    shadowOffsetBottom: '2%',
    idleClass: 'mascot-anim-rabbit-idle',
    accentColor: '#C98500',
    mouthPoint: { x: 59, y: 45 },
    tapMessages: [
      'Um saltinho de alegria para brincar com você!',
      'Minhas orelhas já estão dançando de entusiasmo!',
      'Bora pular direto para a próxima aventura!',
    ],
  },
};

export interface AnimatedMascotProps {
  mascotId: PetSpecies;
  image: string;
  name: string;
  mood?: MascotMood;
  sizeClass?: string;
  interactive?: boolean;
  showShadow?: boolean;
  showAccents?: boolean;
  incomingFood?: ReactNode;
  onTap?: () => void;
  className?: string;
}

export function AnimatedMascot({
  mascotId,
  image,
  name,
  mood = 'idle',
  sizeClass = 'w-56 h-56',
  interactive = true,
  showShadow = true,
  showAccents = true,
  incomingFood = null,
  onTap,
  className = '',
}: AnimatedMascotProps) {
  const rig = MASCOT_RIGS[mascotId];

  const animationClass =
    mood === 'happy'
      ? 'mascot-anim-happy'
      : mood === 'celebrate'
        ? 'mascot-anim-celebrate'
        : mood === 'eating'
          ? 'mascot-anim-eating'
          : mood === 'rest'
            ? 'mascot-anim-rest'
            : mood === 'sleep'
              ? 'mascot-anim-sleep'
              : rig.idleClass;

  const isHopping =
    mood === 'happy' ||
    mood === 'celebrate' ||
    (mood === 'idle' && (mascotId === 'rabbit' || mascotId === 'bird'));

  const isEyesClosed = mood === 'sleep' || mood === 'rest';
  const showSingingNote =
    showAccents && mascotId === 'bird' && (mood === 'idle' || mood === 'happy' || mood === 'celebrate');

  const content = (
    <div className={`relative inline-flex items-center justify-center select-none ${sizeClass} ${className}`}>
      {/* Dynamic grounded shadow */}
      {showShadow && (
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute left-1/2 -translate-x-1/2 rounded-full bg-[#152836]/25 blur-[6px] ${
            isHopping ? 'mascot-shadow-hop' : 'mascot-shadow-idle'
          }`}
          style={{
            width: rig.shadowWidth,
            height: '8%',
            bottom: rig.shadowOffsetBottom,
          }}
        />
      )}

      {/* Articulated character stage */}
      <div className={`relative w-full h-full will-change-transform ${animationClass}`}>
        <img
          src={image}
          alt={name}
          referrerPolicy="no-referrer"
          draggable={false}
          className="w-full h-full object-contain drop-shadow-[0_12px_20px_rgba(21,40,54,0.16)]"
        />

        {/* Calibrated natural blinking / resting / sleeping eyelids overlay */}
        {showAccents && (
          <svg
            viewBox="0 0 100 100"
            className="pointer-events-none absolute inset-0 w-full h-full overflow-visible"
            aria-hidden="true"
          >
            {rig.eyes.map((eye, idx) => (
              <g
                key={idx}
                transform={`translate(${eye.cx}, ${eye.cy}) rotate(${eye.rot || 0})`}
              >
                {isEyesClosed ? (
                  <g>
                    <ellipse
                      cx={0}
                      cy={0}
                      rx={eye.rx * 1.1}
                      ry={eye.ry * 1.05}
                      fill={rig.lidColor}
                    />
                    <path
                      d={`M ${-eye.rx * 0.85} ${eye.ry * 0.1} Q 0 ${eye.ry * (mood === 'sleep' ? 0.72 : 0.45)} ${eye.rx * 0.85} ${eye.ry * 0.1}`}
                      fill="none"
                      stroke={rig.lashColor}
                      strokeWidth="1.05"
                      strokeLinecap="round"
                    />
                  </g>
                ) : (
                  <g
                    className={rig.blinkClass}
                    style={{
                      transformBox: 'fill-box',
                      transformOrigin: '50% 0%',
                      animationDelay: `${idx * 0.04}s`,
                    }}
                  >
                    <ellipse
                      cx={0}
                      cy={0}
                      rx={eye.rx * 1.08}
                      ry={eye.ry * 1.06}
                      fill={rig.lidColor}
                    />
                    <path
                      d={`M ${-eye.rx * 0.82} ${eye.ry * 0.25} Q 0 ${eye.ry * 0.65} ${eye.rx * 0.82} ${eye.ry * 0.25}`}
                      fill="none"
                      stroke={rig.lashColor}
                      strokeWidth="1"
                      strokeLinecap="round"
                    />
                  </g>
                )}
              </g>
            ))}
          </svg>
        )}
      </div>

      {/* Incoming food approach + shrink animation during eating */}
      {mood === 'eating' && incomingFood && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute z-20 mascot-food-fly"
          style={{
            left: `${(rig.mouthPoint?.x || 55) - 6}%`,
            top: `${(rig.mouthPoint?.y || 45) - 6}%`,
          }}
        >
          {incomingFood}
        </div>
      )}

      {/* Living Vector Mood Accents (Zero Emojis) */}
      {showAccents && mood === 'happy' && (
        <div className="pointer-events-none absolute inset-0" aria-hidden="true">
          <Heart className="w-5 h-5 text-[#E11D48] fill-[#FB7185] absolute top-[12%] right-[14%] mascot-fx-1" />
          <Sparkles className="w-4 h-4 text-[#E5A500] absolute top-[20%] left-[12%] mascot-fx-2" />
        </div>
      )}

      {showAccents && mood === 'celebrate' && (
        <div className="pointer-events-none absolute inset-0" aria-hidden="true">
          <Star className="w-5 h-5 text-[#E5A500] fill-[#FFC938] absolute top-[8%] left-[14%] mascot-fx-1" />
          <Sparkles className="w-5 h-5 text-[#0B74B8] absolute top-[10%] right-[12%] mascot-fx-2" />
          <Star className="w-4 h-4 text-[#DC6819] fill-[#FF8C3B] absolute top-[28%] right-[4%] mascot-fx-1" />
        </div>
      )}

      {showAccents && mood === 'eating' && (
        <div className="pointer-events-none absolute inset-0" aria-hidden="true">
          <Sparkles className="w-4 h-4 text-[#1F8A5B] absolute top-[14%] right-[16%] mascot-fx-1" />
          <Heart className="w-4 h-4 text-[#DC6819] fill-[#FDBA74] absolute top-[22%] left-[14%] mascot-fx-2" />
        </div>
      )}

      {showAccents && mood === 'rest' && (
        <div className="pointer-events-none absolute inset-0" aria-hidden="true">
          <Wind className="w-5 h-5 text-[#0B74B8]/70 absolute top-[14%] right-[10%] mascot-fx-1" />
        </div>
      )}

      {showAccents && mood === 'sleep' && (
        <div className="pointer-events-none absolute inset-0 font-display font-bold text-[#0B74B8]" aria-hidden="true">
          <span className="absolute top-[12%] right-[12%] text-base mascot-fx-1">z</span>
          <span className="absolute top-[20%] right-[2%] text-xs mascot-fx-2">Z</span>
        </div>
      )}

      {showSingingNote && (
        <div className="pointer-events-none absolute inset-0" aria-hidden="true">
          <Music className="w-4 h-4 text-[#0B74B8] absolute top-[22%] right-[8%] mascot-fx-note" />
          <svg
            viewBox="0 0 100 100"
            className="absolute inset-0 w-full h-full overflow-visible opacity-60"
          >
            <path
              d="M 14 58 Q 28 48 40 54"
              fill="none"
              stroke="#259BE0"
              strokeWidth="1.2"
              strokeDasharray="3 4"
              strokeLinecap="round"
            />
          </svg>
        </div>
      )}

      {showAccents && mood === 'idle' && mascotId === 'fox' && (
        <div className="pointer-events-none absolute inset-0" aria-hidden="true">
          <Sparkles className="w-3.5 h-3.5 text-[#DC6819]/75 absolute top-[18%] right-[14%] mascot-fx-2" />
        </div>
      )}

      {showAccents && mood === 'idle' && mascotId === 'capybara' && (
        <div className="pointer-events-none absolute inset-0" aria-hidden="true">
          <Heart className="w-3.5 h-3.5 text-[#C56E52]/70 fill-[#FDBA74]/50 absolute top-[18%] left-[18%] mascot-fx-1" />
        </div>
      )}

      {showAccents && mood === 'idle' && mascotId === 'hedgehog' && (
        <div className="pointer-events-none absolute inset-0" aria-hidden="true">
          <Sparkles className="w-3.5 h-3.5 text-[#A66A2E]/75 absolute top-[24%] right-[12%] mascot-fx-1" />
        </div>
      )}

      {showAccents && mood === 'idle' && mascotId === 'rabbit' && (
        <div className="pointer-events-none absolute inset-0" aria-hidden="true">
          <Star className="w-3.5 h-3.5 text-[#E5A500]/75 fill-[#FFC938]/55 absolute top-[14%] left-[14%] mascot-fx-2" />
        </div>
      )}
    </div>
  );

  if (!interactive) return content;

  return (
    <button
      type="button"
      onClick={onTap}
      aria-label={`Interagir com ${name}`}
      className="group inline-flex items-center justify-center rounded-[2rem] focus:outline-none focus-visible:ring-4 focus-visible:ring-[#DC6819]/35 active:scale-[0.97] transition-transform cursor-pointer"
    >
      {content}
    </button>
  );
}
