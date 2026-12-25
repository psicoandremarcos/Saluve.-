import type { PetSpecies } from '../../types/saluve';

export type ArticulatedAction =
  | 'idle'
  | 'walk'
  | 'run'
  | 'jump'
  | 'sniff'
  | 'tail_wag'
  | 'ear_twitch'
  | 'binky'
  | 'pet'
  | 'eating'
  | 'wet'
  | 'bath'
  | 'splash'
  | 'play'
  | 'stretch'
  | 'yawn'
  | 'curious'
  | 'sit'
  | 'lie'
  | 'drink'
  | 'shake'
  | 'call'
  | 'wake'
  | 'rest'
  | 'sleep'
  | 'surprise'
  | 'shy'
  | 'celebrate';

export type FoxHitZone = 'ears' | 'head' | 'snout' | 'scarf' | 'tail' | 'belly' | 'paws';
export type MascotHitZone = FoxHitZone;

export interface EyeRigSpec {
  cx: number;
  cy: number;
  rx: number;
  ry: number;
  rot: number;
  lidColor: string;
  lashColor: string;
}

export interface AnchorSpec {
  x: number;
  y: number;
  scale?: number;
  rot?: number;
}

export interface SeamPatch {
  cx: number;
  cy: number;
  rx: number;
  ry: number;
  rot?: number;
  color: string;
  opacity?: number;
}

export interface HitZoneSpec {
  id: FoxHitZone;
  label: string;
  x: number;
  y: number;
  w: number;
  h: number;
  action: ArticulatedAction;
  messages: string[];
}

export interface ShadowEllipseSpec {
  cx: number;
  cy: number;
  rx: number;
  ry: number;
  fill: string;
  opacity: number;
  kind: 'ambient' | 'paw';
}

export interface ArticulatedRigManifest {
  species: PetSpecies;
  /** CSS class prefix used for joint keyframes (e.g. 'fox' or 'rabbit'). */
  cssPrefix?: string;
  image: string;
  accentColor: string;
  shadowWidth: string;
  shadowBottom: string;
  /** Exact floor contact anchor in 0..100 image space */
  floorAnchor?: { x: number; y: number };
  /** Custom dual-layer contact shadow ellipses calibrated on the official PNG */
  shadowEllipses?: ShadowEllipseSpec[];
  /** Species-specific spontaneous idle actions */
  idlePool?: ArticulatedAction[];
  /** True when the official illustration already has the green leaf scarf painted on. */
  hasPaintedScarf?: boolean;
  /** Screen-reader hint describing tappable parts */
  ariaHint?: string;
  pivots: {
    torso: string;
    head: string;
    snout: string;
    earL: string;
    earR: string;
    tail: string;
    scarf: string;
    scarfTails: string;
    legFL: string;
    legFR: string;
    legBL: string;
    legBR: string;
  };
  /** Exact SVG paths (0..100 coordinate space) isolating each official PNG layer. */
  masks: {
    tail: string;
    earL: string;
    earR: string;
    head: string;
    snout: string;
    scarf: string;
    scarfTails: string;
    legFL: string;
    legFR: string;
    legBL: string;
    legBR: string;
    torso: string;
  };
  /** Fur-matched under-paint bridges preventing gaps when joints rotate. */
  seamPatches: {
    behindTail: SeamPatch[];
    behindHead: SeamPatch[];
    behindEars: SeamPatch[];
    behindLegs: SeamPatch[];
    behindSnout: SeamPatch[];
  };
  eyes: EyeRigSpec[];
  nosePoint: { x: number; y: number };
  mouth: {
    cx: number;
    cy: number;
    w: number;
    h: number;
    chinColor: string;
    outlineColor: string;
    insideColor: string;
    tongueColor: string;
  };
  cheeks: { cx: number; cy: number; rx: number; ry: number }[];
  anchors: {
    hat: AnchorSpec;
    ribbon: AnchorSpec;
    scarf: AnchorSpec;
    star: AnchorSpec;
    capeY?: number;
    vestY?: number;
    ponchoY?: number;
  };
  hitZones: HitZoneSpec[];
}

/**
 * Manifesto anatômico calibrado diretamente sobre os pixels de
 * `/public/assets/mascots/raposa_exploradora.png` (1024x1024).
 */
export const FOX_RIG_MANIFEST: ArticulatedRigManifest = {
  species: 'fox',
  cssPrefix: 'fox',
  image: '/assets/mascots/raposa_exploradora.png',
  accentColor: '#DC6819',
  shadowWidth: '58%',
  shadowBottom: '5.5%',
  floorAnchor: { x: 60.8, y: 92.6 },
  hasPaintedScarf: true,
  ariaHint: 'Toque nas orelhas, focinho, rosto, lenço, cauda ou patas — ou arraste para carinho.',
  idlePool: ['ear_twitch', 'sniff', 'tail_wag', 'curious', 'stretch', 'yawn'],
  pivots: {
    torso: '60% 88%',
    head: '60.5% 53.5%',
    snout: '60.8% 46.2%',
    earL: '45.5% 27.5%',
    earR: '71.5% 25.5%',
    tail: '46.2% 81.5%',
    scarf: '59.5% 55.5%',
    scarfTails: '69.0% 55.2%',
    legFL: '55.8% 71.5%',
    legFR: '66.4% 71.5%',
    legBL: '49.2% 76.5%',
    legBR: '73.5% 76.5%',
  },
  masks: {
    tail:
      'M 10 94 L 10 64 L 40 64 C 45 64 47.5 70 47.5 78 C 47.5 84 46.2 89 45.2 94 Z',
    earL:
      'M 27 33 L 28 5 L 54 5 L 52 21 C 50 26 46 31 40 34 Z',
    earR:
      'M 65 20 L 66 2 L 92 2 L 90 31 L 78 33 C 73 30 68 25 65 20 Z',
    head:
      'M 30 56 L 30 22 C 35 15 47 16 58 16 C 69 16 80 18 89 24 L 90 55 C 80 54.2 71 53.6 60 54.8 C 49 56 39 56.5 30 56 Z',
    snout:
      'M 54.5 43.2 Q 61.0 41.2 67.2 43.0 Q 69.2 47.8 66.2 51.8 Q 61.0 53.5 55.6 51.8 Q 52.8 48.0 54.5 43.2 Z',
    scarf:
      'M 42.5 52.8 C 51 54.5 63 53.2 71 52.0 L 71.5 63.5 C 62 65.2 51 66.2 42.5 64.5 Z',
    scarfTails:
      'M 68.5 51.8 L 81.5 51.5 L 81.5 63.2 L 68.5 62.5 Z',
    legFL:
      'M 50.8 68.5 C 53.5 67.5 58.2 67.5 60.4 68.5 L 60.6 94.5 L 50.2 94.5 Z',
    legFR:
      'M 61.8 68.5 C 64.2 67.5 68.8 67.5 71.5 68.5 L 71.8 94.5 L 61.4 94.5 Z',
    legBL:
      'M 43.2 69.5 L 52.0 69.5 L 51.8 93.8 L 43.0 93.8 Z',
    legBR:
      'M 70.0 69.5 L 79.8 69.5 L 80.2 93.8 L 69.8 93.8 Z',
    torso:
      'M 44 52 L 77 52 L 77 92 L 44 92 Z',
  },
  seamPatches: {
    behindTail: [
      { cx: 47.0, cy: 80.5, rx: 4.5, ry: 7.5, rot: -10, color: '#dc973c', opacity: 0.96 },
      { cx: 51.0, cy: 78.0, rx: 4.5, ry: 6.5, color: '#e88e20', opacity: 0.92 },
    ],
    behindHead: [
      { cx: 59.8, cy: 56.5, rx: 11.5, ry: 5.5, color: '#fbf0d4', opacity: 0.98 },
      { cx: 50.0, cy: 54.5, rx: 6.5, ry: 4.2, color: '#e88e20', opacity: 0.94 },
      { cx: 70.0, cy: 54.5, rx: 6.2, ry: 4.2, color: '#f5bc4b', opacity: 0.94 },
    ],
    behindEars: [
      { cx: 44.5, cy: 25.5, rx: 5.2, ry: 4.2, rot: -22, color: '#ed9b24', opacity: 0.95 },
      { cx: 73.5, cy: 24.5, rx: 5.0, ry: 4.0, rot: 22, color: '#ed9b24', opacity: 0.95 },
      { cx: 42.5, cy: 27.5, rx: 3.4, ry: 3.0, color: '#c18561', opacity: 0.65 },
      { cx: 75.5, cy: 26.0, rx: 3.4, ry: 3.0, color: '#d7ac89', opacity: 0.65 },
    ],
    behindLegs: [
      { cx: 56.0, cy: 72.5, rx: 5.0, ry: 6.5, color: '#fbf0d4', opacity: 0.96 },
      { cx: 66.2, cy: 72.5, rx: 5.0, ry: 6.5, color: '#fbf0d4', opacity: 0.96 },
      { cx: 61.0, cy: 78.5, rx: 6.8, ry: 11.5, color: '#fbf0d4', opacity: 0.96 },
      { cx: 48.0, cy: 76.5, rx: 4.8, ry: 8.5, color: '#e88e20', opacity: 0.92 },
      { cx: 73.5, cy: 76.5, rx: 4.8, ry: 8.5, color: '#f5bc4b', opacity: 0.92 },
    ],
    behindSnout: [
      { cx: 60.8, cy: 47.6, rx: 7.4, ry: 4.9, color: '#fbedd1', opacity: 0.98 },
    ],
  },
  eyes: [
    { cx: 52.3, cy: 39.7, rx: 4.6, ry: 4.1, rot: -4, lidColor: '#eb9029', lashColor: '#4e260e' },
    { cx: 68.2, cy: 38.2, rx: 4.4, ry: 3.9, rot: 4, lidColor: '#e18522', lashColor: '#4e260e' },
  ],
  nosePoint: { x: 61.2, y: 46.0 },
  mouth: {
    cx: 61.2,
    cy: 49.6,
    w: 7.4,
    h: 3.6,
    chinColor: '#fbedd1',
    outlineColor: '#4e260e',
    insideColor: '#6d2f24',
    tongueColor: '#e47a74',
  },
  cheeks: [
    { cx: 46.8, cy: 45.4, rx: 4.2, ry: 2.3 },
    { cx: 73.4, cy: 44.0, rx: 4.2, ry: 2.3 },
  ],
  anchors: {
    hat: { x: 58.2, y: 19.5, scale: 0.98, rot: -3 },
    ribbon: { x: 75.5, y: 19.0, scale: 0.86, rot: 18 },
    scarf: { x: 60.0, y: 58.0, scale: 0.95 },
    star: { x: 60.5, y: 69.5, scale: 0.88 },
  },
  hitZones: [
    {
      id: 'ears',
      label: 'Orelhas',
      x: 28,
      y: 6,
      w: 59,
      h: 24,
      action: 'ear_twitch',
      messages: [
        'Mexi as orelhas! Ouvi uma pista nova na trilha!',
        'Adoro carinho bem atrás das orelhas!',
        'Orelhas em pé, pronta para explorar!',
      ],
    },
    {
      id: 'snout',
      label: 'Focinho',
      x: 52,
      y: 41,
      w: 18,
      h: 13,
      action: 'sniff',
      messages: [
        'Snif snif! Que cheirinho bom de fruta fresquinha!',
        'Cócegas no focinho! Estou farejando novidades!',
        'Meu narizinho detectou uma aventura!',
      ],
    },
    {
      id: 'head',
      label: 'Rosto',
      x: 34,
      y: 30,
      w: 52,
      h: 23,
      action: 'pet',
      messages: [
        'Que carinho gostoso! Fiquei super feliz!',
        'Oba! Adoro quando você faz cafuné!',
        'Meu sorriso ficou ainda maior!',
      ],
    },
    {
      id: 'scarf',
      label: 'Lenço',
      x: 44,
      y: 53,
      w: 34,
      h: 11,
      action: 'celebrate',
      messages: [
        'Esse é meu lenço verde de exploradora!',
        'Pronta para trilhas e descobertas na ilha!',
      ],
    },
    {
      id: 'tail',
      label: 'Cauda',
      x: 15,
      y: 65,
      w: 31,
      h: 26,
      action: 'tail_wag',
      messages: [
        'Abanando a cauda bem fofa de alegria!',
        'Cócegas na cauda! Que divertido!',
        'Minha cauda fofa não para de dançar!',
      ],
    },
    {
      id: 'paws',
      label: 'Patas',
      x: 44,
      y: 76,
      w: 34,
      h: 18,
      action: 'jump',
      messages: [
        'Hihi! Pulinho de alegria com as quatro patas!',
        'Patas firmes e prontas para correr e saltitar!',
        'Vamos dar um salto bem alto juntos?',
      ],
    },
    {
      id: 'belly',
      label: 'Barriga',
      x: 46,
      y: 64,
      w: 30,
      h: 14,
      action: 'pet',
      messages: [
        'Hihi! Cócegas gostosas na barriguinha!',
        'Adoro carinho bem macio na barriga!',
        'Fiquei toda feliz e acolhida!',
      ],
    },
  ],
};

/**
 * Manifesto anatômico do Coelho Saltitante calibrado diretamente sobre os pixels de
 * `/public/assets/mascots/coelho_saltitante.png` (1024x1024 RGBA).
 *
 * - Orelha esquerda longa e ereta (x=19..42, y=6..33, pivô em 40.5% 30.5%)
 * - Orelha direita dobradinha independente (x=51..76, y=8..24, pivô em 54.5% 23.0%)
 * - Cabeça (x=36..72, y=21..53, pivô no pescoço 53% 51.5%)
 * - Focinho/nariz/dente independente (cx=59.5, cy=44.5)
 * - Braço dianteiro direito acenando com almofadinhas rosa (x=62..81, y=39..60)
 * - Pata dianteira esquerda recolhida no peito (x=47..63, y=55..69)
 * - Perna traseira esquerda apoiada no piso (y=93.75%) e perna direita em salto (y=85.9%)
 * - Caudinha de algodão (x=24..36, y=58..75)
 */
export const RABBIT_RIG_MANIFEST: ArticulatedRigManifest = {
  species: 'rabbit',
  cssPrefix: 'rabbit',
  image: '/assets/mascots/coelho_saltitante.png',
  accentColor: '#1F8A5B',
  shadowWidth: '56%',
  shadowBottom: '5.5%',
  floorAnchor: { x: 48.0, y: 93.6 },
  hasPaintedScarf: false,
  ariaHint: 'Toque nas orelhas, focinho, patinhas ou cauda fofinha — ou arraste para carinho.',
  idlePool: ['ear_twitch', 'sniff', 'curious', 'jump', 'stretch'],
  shadowEllipses: [
    // Sombra ambiente suave sob o corpo e a perna em salto
    { cx: 47.0, cy: 93.2, rx: 22.0, ry: 3.5, fill: '#2B2118', opacity: 0.20, kind: 'ambient' },
    { cx: 66.0, cy: 92.2, rx: 10.5, ry: 2.2, fill: '#2B2118', opacity: 0.13, kind: 'ambient' },
    // Sombra firme de contato diretamente sob a pata traseira esquerda apoiada no chão (y=93.75)
    { cx: 30.0, cy: 93.6, rx: 5.8, ry: 1.55, fill: '#241A10', opacity: 0.42, kind: 'paw' },
    // Sombra leve sob a cauda de algodão
    { cx: 30.5, cy: 91.5, rx: 4.2, ry: 1.15, fill: '#2B2118', opacity: 0.12, kind: 'ambient' },
  ],
  pivots: {
    torso: '49% 83%',
    head: '52.5% 51.5%',
    snout: '59.8% 43.0%',
    earL: '40.5% 30.5%',
    earR: '54.5% 23.0%',
    tail: '34.5% 68.5%',
    scarf: '53.5% 54.0%',
    scarfTails: '62.5% 55.5%',
    legFL: '50.0% 58.0%',
    legFR: '63.5% 54.5%',
    legBL: '35.5% 74.5%',
    legBR: '59.5% 74.5%',
  },
  masks: {
    // Caudinha redonda de algodão à esquerda do observador
    tail:
      'M 21 75 L 21 57 L 33 57 C 35.8 60 35.5 68 33.8 75 Z',
    // Orelha esquerda longa e ereta (gap natural entre x=42 e 45 em y=25)
    earL:
      'M 17 34 L 18 4 L 44 4 L 43 24 C 42 29 40 32.5 36 34.5 Z',
    // Orelha direita dobradinha no topo da cabeça
    earR:
      'M 50 24.5 L 50 6 L 78 6 L 78 23.5 C 72 23 61 23 50 24.5 Z',
    // Cabeça arredondada completa acima do pescoço (sem cortar a patinha erguida em x=71..81)
    head:
      'M 34 53 L 34 25 C 39 21 48 21.5 57 22 C 65 22.5 72 27 74 35 C 74.5 41 72 47 67 51 C 61 53.2 50 53.5 34 53 Z',
    // Focinho independente (nariz pêssego + bochechinhas do sorriso + dentinho)
    snout:
      'M 53.8 39.8 Q 60.0 38.2 65.5 40.0 Q 66.8 45.2 63.8 49.4 Q 59.4 51.0 54.4 49.0 Q 52.0 44.5 53.8 39.8 Z',
    // Máscaras vazias de lenço (coelho não tem lenço pintado; usa acessório dinâmico)
    scarf: 'M 0 0 L 0.1 0 L 0.1 0.1 Z',
    scarfTails: 'M 0 0 L 0.1 0 L 0.1 0.1 Z',
    // Pata dianteira esquerda recolhida no peito creme
    legFL:
      'M 46.5 55.5 C 51 54.5 58 55 62.5 57.5 L 62.5 68.5 C 57 69.8 50.5 69.0 46.5 66.0 Z',
    // Pata dianteira direita erguida acenando (com almofadinhas rosa à mostra!)
    legFR:
      'M 61.5 50.5 L 67.5 46.0 L 72.5 39.5 L 82.5 40.0 L 82.5 52.5 L 74.5 59.5 L 62.5 59.0 Z',
    // Perna traseira esquerda longa apoiada no piso (y=93.75%)
    legBL:
      'M 22.5 71.0 L 38.5 71.0 L 40.5 85.0 L 35.5 96.0 L 22.0 96.0 Z',
    // Perna traseira direita erguida em salto (mostrando patinha com almofadinhas!)
    legBR:
      'M 56.5 71.0 L 66.0 69.5 L 79.5 69.5 L 81.0 81.5 L 68.0 88.5 L 56.0 86.5 Z',
    // Tronco fofinho creme + bege
    torso:
      'M 30 50 L 68 50 L 68 85 L 30 85 Z',
  },
  seamPatches: {
    behindTail: [
      { cx: 34.5, cy: 67.5, rx: 4.5, ry: 6.5, rot: -12, color: '#e6caa5', opacity: 0.96 },
      { cx: 37.5, cy: 70.0, rx: 4.8, ry: 6.0, color: '#f3e1c4', opacity: 0.92 },
    ],
    behindHead: [
      { cx: 52.0, cy: 54.0, rx: 11.0, ry: 5.2, color: '#f6e9cf', opacity: 0.98 },
      { cx: 43.5, cy: 53.5, rx: 6.0, ry: 4.5, color: '#e5ccad', opacity: 0.94 },
      { cx: 61.5, cy: 53.0, rx: 6.2, ry: 4.2, color: '#d7b793', opacity: 0.92 },
    ],
    behindEars: [
      { cx: 42.5, cy: 29.0, rx: 4.8, ry: 4.0, rot: -20, color: '#e8d0b1', opacity: 0.95 },
      { cx: 54.0, cy: 23.8, rx: 4.8, ry: 3.8, rot: 12, color: '#f0dbc0', opacity: 0.95 },
    ],
    behindLegs: [
      // Sob pata dianteira esquerda
      { cx: 54.0, cy: 62.5, rx: 6.5, ry: 5.5, color: '#f6e9cf', opacity: 0.97 },
      // Sob ombro da pata erguida direita
      { cx: 63.0, cy: 54.0, rx: 4.8, ry: 4.8, color: '#e6caa5', opacity: 0.96 },
      // Sob quadril esquerdo
      { cx: 35.5, cy: 75.0, rx: 5.2, ry: 6.5, color: '#e6caa5', opacity: 0.94 },
      // Sob quadril direito
      { cx: 60.0, cy: 76.5, rx: 5.5, ry: 6.5, color: '#fcedd6', opacity: 0.95 },
    ],
    behindSnout: [
      { cx: 59.4, cy: 44.8, rx: 7.4, ry: 5.6, color: '#f8f0db', opacity: 0.98 },
    ],
  },
  // Centros reais conferidos diretamente no mapa de luminância ASCII de coelho_saltitante.png
  eyes: [
    { cx: 49.0, cy: 38.2, rx: 4.9, ry: 4.9, rot: -10, lidColor: '#f4e3c9', lashColor: '#5c3418' },
    { cx: 63.8, cy: 35.8, rx: 4.2, ry: 4.6, rot: -12, lidColor: '#f9e7d0', lashColor: '#5c3418' },
  ],
  nosePoint: { x: 60.1, y: 41.4 },
  mouth: {
    cx: 59.4,
    cy: 46.2,
    w: 8.8,
    h: 4.2,
    chinColor: '#f8f0db',
    outlineColor: '#5c3418',
    insideColor: '#8d3f31',
    tongueColor: '#f08a7e',
  },
  cheeks: [
    { cx: 46.5, cy: 45.5, rx: 4.6, ry: 2.6 },
    { cx: 67.5, cy: 39.5, rx: 4.0, ry: 2.3 },
  ],
  anchors: {
    hat: { x: 50.0, y: 24.5, scale: 0.9, rot: -9 },
    ribbon: { x: 56.0, y: 22.8, scale: 0.85, rot: 12 },
    scarf: { x: 53.5, y: 54.0, scale: 1.0, rot: -4 },
    star: { x: 53.5, y: 69.0, scale: 0.82 },
    capeY: 54,
    vestY: 56,
    ponchoY: 54,
  },
  hitZones: [
    {
      id: 'ears',
      label: 'Orelhas',
      x: 18,
      y: 6,
      w: 58,
      h: 25,
      action: 'ear_twitch',
      messages: [
        'Mexi as orelhas! Ouvi um passarinho no jardim!',
        'Que gostoso carinho nas minhas orelhas macias!',
        'Uma orelha em pé e outra dobradinha ouvindo tudo!',
      ],
    },
    {
      id: 'snout',
      label: 'Focinho',
      x: 52,
      y: 38,
      w: 16,
      h: 13,
      action: 'sniff',
      messages: [
        'Snif snif! Senti cheirinho de cenoura fresquinha!',
        'Meu focinho não para de mexer de felicidade!',
      ],
    },
    {
      id: 'head',
      label: 'Rosto',
      x: 34,
      y: 31,
      w: 39,
      h: 21,
      action: 'pet',
      messages: [
        'Que cafuné bom nas minhas bochechas!',
        'Hihi, cócegas gostosas no rosto!',
      ],
    },
    {
      id: 'scarf',
      label: 'Patinha',
      x: 62,
      y: 39,
      w: 20,
      h: 20,
      action: 'binky',
      messages: [
        'Oiê! Bate aqui com a minha patinha fofa!',
        'Uhuu! Salto de alegria com você!',
      ],
    },
    {
      id: 'tail',
      label: 'Cauda de algodão',
      x: 21,
      y: 57,
      w: 15,
      h: 18,
      action: 'tail_wag',
      messages: [
        'Hihi! Minha caudinha de algodão balançou!',
        'Cócegas no rabinho fofinho!',
      ],
    },
    {
      id: 'paws',
      label: 'Patas',
      x: 24,
      y: 74,
      w: 54,
      h: 19,
      action: 'jump',
      messages: [
        'Boing! Pronto para saltar pelas pedras do jardim!',
        'Pernas fortes para pular bem alto!',
      ],
    },
    {
      id: 'belly',
      label: 'Barriga',
      x: 36,
      y: 55,
      w: 32,
      h: 20,
      action: 'pet',
      messages: [
        'Hihi! Que carinho fofinho na barriga!',
        'Vamos dar um pulinho juntos?',
      ],
    },
  ],
};

export const ARTICULATED_RIG_MANIFESTS: Partial<Record<PetSpecies, ArticulatedRigManifest>> = {
  fox: FOX_RIG_MANIFEST,
  rabbit: RABBIT_RIG_MANIFEST,
};

export function hasArticulatedRig(species: PetSpecies): boolean {
  return Boolean(ARTICULATED_RIG_MANIFESTS[species]);
}

