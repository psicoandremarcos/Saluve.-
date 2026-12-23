import { useEffect, useState, type ReactNode } from 'react';
import {
  ArrowDownToLine,
  ArrowUpFromLine,
  Feather,
  Footprints,
  Heart,
  Music,
  Play,
  RotateCcw,
  Search,
  Shield,
  Sparkles,
  Star,
  Wind,
  type LucideIcon,
} from 'lucide-react';
import type { PetSpecies } from '../types/saluve';

export type MascotAction =
  | 'idle'
  | 'walk'
  | 'sniff'
  | 'pet'
  | 'eating'
  | 'celebrate'
  | 'rest'
  | 'sleep'
  | 'tail_wag'
  | 'shell_hide'
  | 'shell_peek'
  | 'fly'
  | 'sing'
  | 'wing_flap'
  | 'lie'
  | 'stand'
  | 'curl'
  | 'uncurl'
  | 'jump'
  | 'ear_play'
  | 'play';

export type MascotMood =
  | 'idle'
  | 'happy'
  | 'celebrate'
  | 'eating'
  | 'rest'
  | 'sleep'
  | MascotAction;

export interface SpeciesActionDef {
  id: MascotAction;
  label: string;
  speech: string;
  durationMs: number;
  iconName:
    | 'footprints'
    | 'search'
    | 'sparkles'
    | 'heart'
    | 'shield'
    | 'feather'
    | 'music'
    | 'arrowDown'
    | 'arrowUp'
    | 'rotate'
    | 'play';
}

export function SpeciesActionIcon({
  name,
  className = 'w-3.5 h-3.5',
}: {
  name: SpeciesActionDef['iconName'];
  className?: string;
}) {
  const map: Record<SpeciesActionDef['iconName'], LucideIcon> = {
    footprints: Footprints,
    search: Search,
    sparkles: Sparkles,
    heart: Heart,
    shield: Shield,
    feather: Feather,
    music: Music,
    arrowDown: ArrowDownToLine,
    arrowUp: ArrowUpFromLine,
    rotate: RotateCcw,
    play: Play,
  };
  const Icon = map[name];
  return <Icon className={className} />;
}

/**
 * Fonte visual oficial única dos seis mascotes do Saluve Play.
 * Todas as telas (seleção, prévia, barra superior, mapa da ilha e santuário)
 * renderizam exatamente estas ilustrações 1024x1024 transparentes.
 */
export const OFFICIAL_MASCOT_IMAGES: Record<PetSpecies, string> = {
  fox: '/assets/mascots/raposa_exploradora.png',
  turtle: '/assets/mascots/tartaruga_guardia.png',
  bird: '/assets/mascots/bem_te_vi.png',
  capybara: '/assets/mascots/capivara_acolhedora.png',
  hedgehog: '/assets/mascots/ourico_atento.png',
  rabbit: '/assets/mascots/coelho_saltitante.png',
};

export const SPECIES_ACTIONS: Record<PetSpecies, SpeciesActionDef[]> = {
  fox: [
    { id: 'walk', label: 'Caminhar', speech: 'Explorando a trilha com passos leves!', durationMs: 2800, iconName: 'footprints' },
    { id: 'sniff', label: 'Farejar', speech: 'Hmm… senti cheiro de aventura nova!', durationMs: 2600, iconName: 'search' },
    { id: 'tail_wag', label: 'Abanar cauda', speech: 'Minha cauda não para de abanar por você!', durationMs: 2400, iconName: 'sparkles' },
    { id: 'pet', label: 'Carinho', speech: 'Que carinho gostoso nas orelhas!', durationMs: 2400, iconName: 'heart' },
  ],
  turtle: [
    { id: 'walk', label: 'Caminhar', speech: 'Um passo tranquilo de cada vez.', durationMs: 3200, iconName: 'footprints' },
    { id: 'shell_hide', label: 'Entrar no casco', speech: 'Momento quentinho e seguro aqui dentro.', durationMs: 2800, iconName: 'shield' },
    { id: 'shell_peek', label: 'Espiar', speech: 'Olha eu aqui de volta! Pronto para continuar!', durationMs: 3000, iconName: 'search' },
    { id: 'pet', label: 'Carinho', speech: 'Meu casco até brilhou com seu carinho!', durationMs: 2400, iconName: 'heart' },
  ],
  bird: [
    { id: 'fly', label: 'Voo curto', speech: 'Olha que vista linda da Ilha Saluve!', durationMs: 3200, iconName: 'feather' },
    { id: 'sing', label: 'Cantar', speech: 'Bem-te-vi! Uma canção especial para você!', durationMs: 2800, iconName: 'music' },
    { id: 'wing_flap', label: 'Bater asas', speech: 'Asas abertas e prontas para decolar!', durationMs: 2200, iconName: 'sparkles' },
    { id: 'pet', label: 'Carinho', speech: 'Meu topete arrepiou de alegria!', durationMs: 2400, iconName: 'heart' },
  ],
  capybara: [
    { id: 'walk', label: 'Caminhar', speech: 'Passeando bem tranquilo pela clareira.', durationMs: 3000, iconName: 'footprints' },
    { id: 'lie', label: 'Deitar', speech: 'Que gostoso deitar e respirar fundo…', durationMs: 4200, iconName: 'arrowDown' },
    { id: 'stand', label: 'Levantar', speech: 'Prontinha para explorar ao seu lado!', durationMs: 2200, iconName: 'arrowUp' },
    { id: 'pet', label: 'Carinho', speech: 'Um abraço acolhedor bem no coração!', durationMs: 2600, iconName: 'heart' },
  ],
  hedgehog: [
    { id: 'curl', label: 'Enrolar', speech: 'Bolhinha fofa e protegida ativada!', durationMs: 3000, iconName: 'shield' },
    { id: 'uncurl', label: 'Desenrolar', speech: 'Pronto! Voltei curioso para observar!', durationMs: 2600, iconName: 'rotate' },
    { id: 'sniff', label: 'Farejar', speech: 'Meu focinho detectou algo muito legal!', durationMs: 2600, iconName: 'search' },
    { id: 'pet', label: 'Carinho', speech: 'Espinhos macios para receber seu carinho!', durationMs: 2400, iconName: 'heart' },
  ],
  rabbit: [
    { id: 'jump', label: 'Saltar', speech: 'Uhuu! Que salto grandão!', durationMs: 2800, iconName: 'arrowUp' },
    { id: 'ear_play', label: 'Mexer orelhas', speech: 'Uma orelha para lá, outra para cá!', durationMs: 2600, iconName: 'sparkles' },
    { id: 'play', label: 'Brincar', speech: 'Vamos dar pulinhos alegres pela ilha!', durationMs: 3000, iconName: 'play' },
    { id: 'pet', label: 'Carinho', speech: 'Que carinho gostoso! Meu rabinho até mexeu!', durationMs: 2400, iconName: 'heart' },
  ],
};

const SPECIES_SPONTANEOUS: Record<PetSpecies, MascotAction[]> = {
  fox: ['sniff', 'tail_wag', 'walk'],
  turtle: ['shell_peek', 'walk'],
  bird: ['sing', 'wing_flap', 'fly'],
  capybara: ['walk', 'lie'],
  hedgehog: ['sniff', 'curl'],
  rabbit: ['ear_play', 'jump', 'play'],
};

interface EyeSpec {
  cx: number;
  cy: number;
  rx: number;
  ry: number;
  rot?: number;
}

interface AnchorPoint {
  x: number;
  y: number;
  scale?: number;
  rot?: number;
}

interface MascotMeta {
  shadowWidth: string;
  shadowBottom: string;
  accentColor: string;
  pivotOrigin: string;
  blinkClass: 'mascot-blink-normal' | 'mascot-blink-slow';
  idleClass: string;
  hasPaintedScarf?: boolean;
  eyes: EyeSpec[];
  lidColor: string;
  lashColor: string;
  nosePoint: { x: number; y: number };
  mouthPoint: { x: number; y: number };
  hatPoint: AnchorPoint;
  ribbonPoint: AnchorPoint;
  scarfPoint: AnchorPoint;
  starPoint: AnchorPoint;
  tapAction: MascotAction;
  tapMessages: string[];
}

export const MASCOT_RIGS: Record<PetSpecies, MascotMeta> = {
  fox: {
    shadowWidth: '56%',
    shadowBottom: '5%',
    accentColor: '#DC6819',
    pivotOrigin: '56% 90%',
    blinkClass: 'mascot-blink-normal',
    idleClass: 'mascot-anim-fox-idle',
    hasPaintedScarf: true,
    eyes: [
      { cx: 52.2, cy: 39.2, rx: 4.6, ry: 4.1, rot: -5 },
      { cx: 67.8, cy: 37.6, rx: 4.3, ry: 3.9, rot: 4 },
    ],
    lidColor: '#F6B143',
    lashColor: '#56290E',
    nosePoint: { x: 61.5, y: 45.2 },
    mouthPoint: { x: 61.8, y: 49.0 },
    hatPoint: { x: 56.5, y: 20.5, scale: 0.96, rot: -4 },
    ribbonPoint: { x: 74.5, y: 18.0, scale: 0.85, rot: 18 },
    scarfPoint: { x: 61.0, y: 58.0, scale: 0.95 },
    starPoint: { x: 61.0, y: 71.0, scale: 0.9 },
    tapAction: 'pet',
    tapMessages: [
      'Orelhas atentas! Que trilha vamos explorar hoje?',
      'A cauda está abanando de alegria por ver você!',
      'Prontinha para farejar pistas novas na ilha!',
    ],
  },
  turtle: {
    shadowWidth: '68%',
    shadowBottom: '6%',
    accentColor: '#1F8A5B',
    pivotOrigin: '50% 88%',
    blinkClass: 'mascot-blink-slow',
    idleClass: 'mascot-anim-turtle-idle',
    eyes: [
      { cx: 64.2, cy: 23.0, rx: 3.9, ry: 4.0, rot: -6 },
      { cx: 81.2, cy: 22.8, rx: 3.6, ry: 3.9, rot: 6 },
    ],
    lidColor: '#A9BE96',
    lashColor: '#485A3F',
    nosePoint: { x: 74.5, y: 26.8 },
    mouthPoint: { x: 74.2, y: 31.8 },
    hatPoint: { x: 72.5, y: 10.5, scale: 0.92, rot: 4 },
    ribbonPoint: { x: 59.0, y: 14.5, scale: 0.82, rot: -20 },
    scarfPoint: { x: 69.5, y: 46.5, scale: 0.9 },
    starPoint: { x: 37.5, y: 42.5, scale: 1.05 },
    tapAction: 'shell_peek',
    tapMessages: [
      'Cada passo tranquilo leva a uma grande conquista.',
      'Que bom explorar sem pressa ao seu lado!',
      'Casco seguro e coração sereno para aprender.',
    ],
  },
  bird: {
    shadowWidth: '44%',
    shadowBottom: '5%',
    accentColor: '#0B74B8',
    pivotOrigin: '55% 91%',
    blinkClass: 'mascot-blink-normal',
    idleClass: 'mascot-anim-bird-idle',
    eyes: [
      { cx: 52.8, cy: 40.2, rx: 4.9, ry: 4.6, rot: -6 },
      { cx: 70.6, cy: 39.2, rx: 4.3, ry: 4.3, rot: 8 },
    ],
    lidColor: '#5CC2DA',
    lashColor: '#1B4965',
    nosePoint: { x: 63.0, y: 44.2 },
    mouthPoint: { x: 63.2, y: 46.2 },
    hatPoint: { x: 56.0, y: 15.5, scale: 0.88, rot: -8 },
    ribbonPoint: { x: 43.0, y: 28.0, scale: 0.8, rot: -18 },
    scarfPoint: { x: 61.5, y: 60.0, scale: 0.95 },
    starPoint: { x: 60.5, y: 72.5, scale: 0.92 },
    tapAction: 'sing',
    tapMessages: [
      'Bem-te-vi! Que alegria cantar para você hoje!',
      'Asas batendo: adoro comemorar cada descoberta!',
      'Vamos soltar a imaginação nas missões da ilha!',
    ],
  },
  capybara: {
    shadowWidth: '58%',
    shadowBottom: '5%',
    accentColor: '#8C5A3C',
    pivotOrigin: '52% 91%',
    blinkClass: 'mascot-blink-slow',
    idleClass: 'mascot-anim-capybara-idle',
    eyes: [{ cx: 53.2, cy: 24.4, rx: 4.8, ry: 4.2, rot: -8 }],
    lidColor: '#C88F56',
    lashColor: '#4D2D17',
    nosePoint: { x: 74.5, y: 30.0 },
    mouthPoint: { x: 71.0, y: 40.2 },
    hatPoint: { x: 51.0, y: 9.0, scale: 0.95, rot: -6 },
    ribbonPoint: { x: 40.5, y: 14.5, scale: 0.86, rot: -16 },
    scarfPoint: { x: 60.0, y: 50.5, scale: 1.05, rot: -6 },
    starPoint: { x: 58.0, y: 67.5, scale: 0.95 },
    tapAction: 'pet',
    tapMessages: [
      'Um abraço quentinho e tranquilo para começar!',
      'Tudo fica mais leve quando exploramos juntos.',
      'Que carinho bom! Estou sempre aqui com você.',
    ],
  },
  hedgehog: {
    shadowWidth: '52%',
    shadowBottom: '5%',
    accentColor: '#A66A2E',
    pivotOrigin: '52% 91%',
    blinkClass: 'mascot-blink-normal',
    idleClass: 'mascot-anim-hedgehog-idle',
    eyes: [
      { cx: 60.8, cy: 38.2, rx: 4.5, ry: 4.1, rot: -4 },
      { cx: 75.2, cy: 36.2, rx: 3.4, ry: 3.9, rot: 4 },
    ],
    lidColor: '#F5E2C2',
    lashColor: '#56361D',
    nosePoint: { x: 75.8, y: 42.6 },
    mouthPoint: { x: 70.5, y: 47.0 },
    hatPoint: { x: 60.0, y: 17.0, scale: 0.92, rot: -4 },
    ribbonPoint: { x: 45.5, y: 27.5, scale: 0.82, rot: -16 },
    scarfPoint: { x: 64.5, y: 56.5, scale: 0.92, rot: -4 },
    starPoint: { x: 61.5, y: 72.5, scale: 0.9 },
    tapAction: 'sniff',
    tapMessages: [
      'Olha só! Já estou observando cada detalhe!',
      'Curiosidade ligada: qual desafio vem agora?',
      'Adoro prestar atenção nas pistas com você!',
    ],
  },
  rabbit: {
    shadowWidth: '48%',
    shadowBottom: '5%',
    accentColor: '#C98500',
    pivotOrigin: '50% 92%',
    blinkClass: 'mascot-blink-normal',
    idleClass: 'mascot-anim-rabbit-idle',
    eyes: [
      { cx: 49.4, cy: 39.2, rx: 4.6, ry: 4.5, rot: -8 },
      { cx: 64.6, cy: 33.8, rx: 3.9, ry: 4.1, rot: 6 },
    ],
    lidColor: '#EFE2CC',
    lashColor: '#5C3C24',
    nosePoint: { x: 59.8, y: 41.8 },
    mouthPoint: { x: 59.0, y: 46.2 },
    hatPoint: { x: 50.5, y: 22.0, scale: 0.88, rot: -8 },
    ribbonPoint: { x: 41.5, y: 25.5, scale: 0.84, rot: -22 },
    scarfPoint: { x: 56.5, y: 56.5, scale: 0.9, rot: -6 },
    starPoint: { x: 56.0, y: 70.0, scale: 0.88 },
    tapAction: 'jump',
    tapMessages: [
      'Um saltinho de alegria para brincar com você!',
      'Minhas orelhas já estão dançando de entusiasmo!',
      'Bora pular direto para a próxima aventura!',
    ],
  },
};

function getAnimationClass(species: PetSpecies, action: MascotAction): string {
  switch (action) {
    case 'walk':
      return species === 'turtle' || species === 'capybara' ? 'mascot-anim-walk-slow' : 'mascot-anim-walk';
    case 'sniff':
      return 'mascot-anim-sniff';
    case 'tail_wag':
      return 'mascot-anim-tail-wag';
    case 'pet':
      return 'mascot-anim-pet';
    case 'shell_hide':
      return 'mascot-anim-shell-hide';
    case 'shell_peek':
      return 'mascot-anim-shell-peek';
    case 'fly':
      return 'mascot-anim-fly';
    case 'sing':
      return 'mascot-anim-sing';
    case 'wing_flap':
      return 'mascot-anim-wing-flap';
    case 'lie':
      return 'mascot-anim-lie';
    case 'stand':
      return 'mascot-anim-stand';
    case 'curl':
      return 'mascot-anim-curl';
    case 'uncurl':
      return 'mascot-anim-uncurl';
    case 'jump':
      return 'mascot-anim-jump';
    case 'ear_play':
      return 'mascot-anim-ear-play';
    case 'play':
      return 'mascot-anim-play';
    case 'celebrate':
      return 'mascot-anim-celebrate';
    case 'eating':
      return 'mascot-anim-eating';
    case 'rest':
      return 'mascot-anim-rest';
    case 'sleep':
      return 'mascot-anim-sleep';
    case 'idle':
    default:
      return MASCOT_RIGS[species].idleClass;
  }
}

/* -------------------------------------------------------------------------- */
/* Wearable Accessories anchored onto the exact moving official PNG           */
/* -------------------------------------------------------------------------- */

function WearableAccessoryOverlay({
  mascotId,
  accessory,
  action,
}: {
  mascotId: PetSpecies;
  accessory?: string;
  action: MascotAction;
}) {
  if (!accessory || accessory === 'none') return null;
  const meta = MASCOT_RIGS[mascotId];

  // Raposa já possui seu lenço verde de folhas pintado na ilustração oficial.
  if (accessory === 'scarf_leaf' && meta.hasPaintedScarf) return null;

  const isActive =
    action === 'walk' ||
    action === 'fly' ||
    action === 'jump' ||
    action === 'celebrate' ||
    action === 'play';

  return (
    <svg
      viewBox="0 0 100 100"
      className="pointer-events-none absolute inset-0 w-full h-full overflow-visible"
      aria-hidden="true"
    >
      {accessory === 'scarf_leaf' && (
        <g
          transform={`translate(${meta.scarfPoint.x}, ${meta.scarfPoint.y}) rotate(${meta.scarfPoint.rot || 0}) scale(${meta.scarfPoint.scale || 1})`}
        >
          <path
            d="M 4 2 Q 11 6 13 13 Q 8 14 4 10 Q 1 7 1 2 Z"
            fill="#479C5B"
            stroke="#1F5931"
            strokeWidth="1.2"
            strokeLinejoin="round"
            className={isActive ? 'mascot-scarf-sway-fast' : 'mascot-scarf-sway'}
          />
          <path
            d="M -12 -1 Q 0 5 12 -1 Q 13 3 10 4.5 Q 0 8.5 -10 4.5 Q -13 3 -12 -1 Z"
            fill="#348A4B"
            stroke="#1F5931"
            strokeWidth="1.2"
            strokeLinejoin="round"
          />
          <path d="M -8 1 Q 0 4.5 8 1" fill="none" stroke="#9EE3B0" strokeWidth="0.9" strokeLinecap="round" opacity="0.85" />
          <circle cx="0" cy="3" r="2.3" fill="#5DB873" stroke="#1F5931" strokeWidth="1" />
        </g>
      )}

      {accessory === 'sun_hat' && (
        <g
          transform={`translate(${meta.hatPoint.x}, ${meta.hatPoint.y}) rotate(${meta.hatPoint.rot || 0}) scale(${meta.hatPoint.scale || 1})`}
        >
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
        <g
          transform={`translate(${meta.ribbonPoint.x}, ${meta.ribbonPoint.y}) rotate(${meta.ribbonPoint.rot || 0}) scale(${meta.ribbonPoint.scale || 1})`}
        >
          <path d="M 0 0 Q -6.5 -5.5 -8 -0.5 Q -8.5 4.2 -2 2 Z" fill="#259BE0" stroke="#134E73" strokeWidth="1.1" strokeLinejoin="round" />
          <path d="M 0 0 Q 6.5 -5.5 8 -0.5 Q 8.5 4.2 2 2 Z" fill="#38BDF8" stroke="#134E73" strokeWidth="1.1" strokeLinejoin="round" />
          <path d="M -1.5 2 L -4.5 8 L -0.8 6 L 0 2" fill="#0B74B8" stroke="#134E73" strokeWidth="0.9" strokeLinejoin="round" />
          <path d="M 1.5 2 L 4.5 8 L 0.8 6 L 0 2" fill="#259BE0" stroke="#134E73" strokeWidth="0.9" strokeLinejoin="round" />
          <circle cx="0" cy="0.5" r="2.2" fill="#BAE6FD" stroke="#134E73" strokeWidth="1.1" />
        </g>
      )}

      {accessory === 'gold_star' && (
        <g
          transform={`translate(${meta.starPoint.x}, ${meta.starPoint.y}) scale(${meta.starPoint.scale || 1})`}
        >
          <g className="mascot-star-twinkle">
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
      )}
    </svg>
  );
}

/* -------------------------------------------------------------------------- */
/* AnimatedMascot — Preserves Official 3D/Watercolor PNGs Everywhere          */
/* -------------------------------------------------------------------------- */

function resolveEffectiveAction(mood: MascotMood): MascotAction {
  if (mood === 'happy') return 'pet';
  return mood;
}

export interface AnimatedMascotProps {
  mascotId: PetSpecies;
  image?: string;
  name: string;
  mood?: MascotMood;
  accessory?: string;
  sizeClass?: string;
  interactive?: boolean;
  showShadow?: boolean;
  showAccents?: boolean;
  allowAutonomous?: boolean;
  incomingFood?: ReactNode;
  onTap?: () => void;
  className?: string;
}

export function AnimatedMascot({
  mascotId,
  image,
  name,
  mood = 'idle',
  accessory = 'none',
  sizeClass = 'w-56 h-56',
  interactive = true,
  showShadow = true,
  showAccents = true,
  allowAutonomous = true,
  incomingFood = null,
  onTap,
  className = '',
}: AnimatedMascotProps) {
  const meta = MASCOT_RIGS[mascotId];
  const officialSrc = image || OFFICIAL_MASCOT_IMAGES[mascotId];
  const explicitAction = resolveEffectiveAction(mood);
  const [autoAction, setAutoAction] = useState<MascotAction | null>(null);

  useEffect(() => {
    if (!allowAutonomous || explicitAction !== 'idle') {
      setAutoAction(null);
      return;
    }

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    let revertTimer: number | null = null;
    let cancelled = false;
    let idx = 0;

    const interval = window.setInterval(() => {
      if (cancelled) return;
      const pool = SPECIES_SPONTANEOUS[mascotId];
      const next = pool[idx % pool.length];
      idx += 1;
      setAutoAction(next);
      revertTimer = window.setTimeout(() => {
        if (!cancelled) setAutoAction(null);
      }, next === 'fly' || next === 'lie' || next === 'curl' ? 2800 : 2100);
    }, 7800);

    return () => {
      cancelled = true;
      window.clearInterval(interval);
      if (revertTimer) window.clearTimeout(revertTimer);
    };
  }, [mascotId, explicitAction, allowAutonomous]);

  const activeAction: MascotAction = explicitAction === 'idle' && autoAction ? autoAction : explicitAction;
  const animClass = getAnimationClass(mascotId, activeAction);

  const isAirborne =
    activeAction === 'jump' ||
    activeAction === 'fly' ||
    activeAction === 'celebrate' ||
    activeAction === 'play';

  const isLow =
    activeAction === 'lie' ||
    activeAction === 'sleep' ||
    activeAction === 'rest' ||
    activeAction === 'curl' ||
    activeAction === 'shell_hide';

  const showClosedLids =
    showAccents &&
    (activeAction === 'sleep' || activeAction === 'rest' || activeAction === 'shell_hide' || activeAction === 'lie');

  const shadowClass = isAirborne
    ? 'mascot-shadow-hop'
    : isLow
      ? 'mascot-shadow-low'
      : 'mascot-shadow-idle';

  const content = (
    <div
      className={`relative inline-flex items-center justify-center select-none ${sizeClass} ${className}`}
      data-mascot={mascotId}
      data-action={activeAction}
    >
      {/* Grounded Dynamic Shadow synchronized with jumps, flight, and lying down */}
      {showShadow && (
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute left-1/2 -translate-x-1/2 rounded-full bg-[#152836]/22 blur-[6px] ${shadowClass}`}
          style={{
            width: meta.shadowWidth,
            height: '8.5%',
            bottom: meta.shadowBottom,
          }}
        />
      )}

      {/* Official High-Detail Plush Illustration + Pure CSS Physics + Attached Accessory */}
      <div
        className={`relative w-full h-full will-change-transform ${animClass}`}
        style={{ transformOrigin: meta.pivotOrigin }}
      >
        <img
          src={officialSrc}
          alt={name}
          referrerPolicy="no-referrer"
          draggable={false}
          className="w-full h-full object-contain drop-shadow-[0_10px_18px_rgba(21,40,54,0.16)]"
        />

        {/* Feathered natural blink & serene closed eyelids during sleep/rest/lie */}
        {showAccents && (
          <svg
            viewBox="0 0 100 100"
            className="pointer-events-none absolute inset-0 w-full h-full overflow-visible"
            aria-hidden="true"
          >
            <defs>
              <radialGradient id={`lidFade-${mascotId}`} cx="50%" cy="50%" r="50%">
                <stop offset="55%" stopColor={meta.lidColor} stopOpacity="0.98" />
                <stop offset="100%" stopColor={meta.lidColor} stopOpacity="0" />
              </radialGradient>
            </defs>
            {meta.eyes.map((eye, idx) =>
              showClosedLids ? (
                <g
                  key={idx}
                  transform={`translate(${eye.cx}, ${eye.cy}) rotate(${eye.rot || 0})`}
                >
                  <ellipse cx={0} cy={0} rx={eye.rx * 1.2} ry={eye.ry * 1.15} fill={`url(#lidFade-${mascotId})`} />
                  <path
                    d={`M ${-eye.rx * 0.78} ${eye.ry * 0.12} Q 0 ${eye.ry * 0.68} ${eye.rx * 0.78} ${eye.ry * 0.12}`}
                    fill="none"
                    stroke={meta.lashColor}
                    strokeWidth="1.05"
                    strokeLinecap="round"
                  />
                </g>
              ) : activeAction === 'idle' ? (
                <g
                  key={idx}
                  transform={`translate(${eye.cx}, ${eye.cy}) rotate(${eye.rot || 0})`}
                >
                  <g className={meta.blinkClass} style={{ animationDelay: `${idx * 0.03}s` }}>
                    <ellipse cx={0} cy={0} rx={eye.rx * 1.2} ry={eye.ry * 1.12} fill={`url(#lidFade-${mascotId})`} />
                    <path
                      d={`M ${-eye.rx * 0.75} ${eye.ry * 0.22} Q 0 ${eye.ry * 0.6} ${eye.rx * 0.75} ${eye.ry * 0.22}`}
                      fill="none"
                      stroke={meta.lashColor}
                      strokeWidth="1"
                      strokeLinecap="round"
                    />
                  </g>
                </g>
              ) : null
            )}
          </svg>
        )}

        {/* Accessory rendered directly onto the moving official character */}
        <WearableAccessoryOverlay mascotId={mascotId} accessory={accessory} action={activeAction} />

        {/* Species-anchored localized SVG action cues */}
        {showAccents && (
          <svg
            viewBox="0 0 100 100"
            className="pointer-events-none absolute inset-0 w-full h-full overflow-visible"
            aria-hidden="true"
          >
            {activeAction === 'sniff' && (
              <g transform={`translate(${meta.nosePoint.x + 4}, ${meta.nosePoint.y})`}>
                <path
                  d="M 0 -2 Q 4 -5 7 -1"
                  fill="none"
                  stroke={meta.accentColor}
                  strokeWidth="1.2"
                  strokeLinecap="round"
                  className="mascot-wave-1"
                />
                <path
                  d="M 2 3 Q 6 0 9 4"
                  fill="none"
                  stroke={meta.accentColor}
                  strokeWidth="1.2"
                  strokeLinecap="round"
                  className="mascot-wave-2"
                />
              </g>
            )}

            {activeAction === 'sing' && (
              <g transform={`translate(${meta.mouthPoint.x + 7}, ${meta.mouthPoint.y - 2})`}>
                <path
                  d="M 0 -4 Q 4 0 0 4"
                  fill="none"
                  stroke="#0B74B8"
                  strokeWidth="1.3"
                  strokeLinecap="round"
                  className="mascot-wave-1"
                />
                <path
                  d="M 5 -7 Q 10 0 5 7"
                  fill="none"
                  stroke="#0B74B8"
                  strokeWidth="1.3"
                  strokeLinecap="round"
                  className="mascot-wave-2"
                />
              </g>
            )}

            {(activeAction === 'shell_hide' || activeAction === 'curl') && (
              <circle
                cx="50"
                cy="52"
                r="38"
                fill="none"
                stroke={meta.accentColor}
                strokeWidth="1.4"
                strokeDasharray="4 4"
                className="mascot-aura-pulse"
              />
            )}

            {(activeAction === 'walk' || activeAction === 'play' || activeAction === 'jump') && (
              <g>
                <circle cx={30} cy={90} r="2.4" fill="#DFCBB0" className="mascot-dust-l" />
                <circle cx={72} cy={90} r="2.4" fill="#DFCBB0" className="mascot-dust-r" />
              </g>
            )}

            {activeAction === 'wing_flap' && (
              <g>
                <path
                  d="M 22 52 Q 14 48 16 40"
                  fill="none"
                  stroke="#0B74B8"
                  strokeWidth="1.3"
                  strokeLinecap="round"
                  className="mascot-dust-l"
                />
                <path
                  d="M 78 52 Q 86 48 84 40"
                  fill="none"
                  stroke="#0B74B8"
                  strokeWidth="1.3"
                  strokeLinecap="round"
                  className="mascot-dust-r"
                />
              </g>
            )}
          </svg>
        )}
      </div>

      {/* Curved Food-to-Mouth Trajectory during Feeding */}
      {activeAction === 'eating' && incomingFood && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute z-20 mascot-food-fly"
          style={{
            left: `${meta.mouthPoint.x - 8}%`,
            top: `${meta.mouthPoint.y - 8}%`,
          }}
        >
          {incomingFood}
        </div>
      )}

      {/* Living Vector Mood Particles (Zero Emojis) */}
      {showAccents && (
        <div className="pointer-events-none absolute inset-0" aria-hidden="true">
          {(activeAction === 'pet' || activeAction === 'tail_wag') && (
            <>
              <Heart className="w-5 h-5 text-[#E11D48] fill-[#FB7185] absolute top-[10%] right-[12%] mascot-fx-1" />
              <Sparkles className="w-4 h-4 text-[#E5A500] absolute top-[18%] left-[12%] mascot-fx-2" />
            </>
          )}

          {activeAction === 'celebrate' && (
            <>
              <Star className="w-5 h-5 text-[#E5A500] fill-[#FFC938] absolute top-[8%] left-[12%] mascot-fx-1" />
              <Sparkles className="w-5 h-5 text-[#0B74B8] absolute top-[10%] right-[10%] mascot-fx-2" />
              <Star className="w-4 h-4 text-[#DC6819] fill-[#FF8C3B] absolute top-[28%] right-[2%] mascot-fx-1" />
            </>
          )}

          {activeAction === 'sing' && (
            <>
              <Music className="w-5 h-5 text-[#0B74B8] absolute top-[18%] right-[8%] mascot-fx-note" />
              <Music className="w-4 h-4 text-[#1F8A5B] absolute top-[30%] right-[4%] mascot-fx-2" />
            </>
          )}

          {activeAction === 'eating' && (
            <>
              <Sparkles className="w-4 h-4 text-[#1F8A5B] absolute top-[14%] right-[14%] mascot-fx-1" />
              <Heart className="w-4 h-4 text-[#DC6819] fill-[#FDBA74] absolute top-[22%] left-[12%] mascot-fx-2" />
            </>
          )}

          {(activeAction === 'rest' || activeAction === 'lie') && (
            <Wind className="w-5 h-5 text-[#0B74B8]/70 absolute top-[18%] right-[10%] mascot-fx-1" />
          )}

          {activeAction === 'sleep' && (
            <div className="font-display font-bold text-[#0B74B8]">
              <span className="absolute top-[12%] right-[14%] text-lg mascot-fx-1">z</span>
              <span className="absolute top-[22%] right-[6%] text-sm mascot-fx-2">Z</span>
            </div>
          )}

          {(activeAction === 'fly' || activeAction === 'jump' || activeAction === 'ear_play') && (
            <Sparkles className="w-4 h-4 text-[#E5A500] absolute top-[12%] left-[10%] mascot-fx-1" />
          )}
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
