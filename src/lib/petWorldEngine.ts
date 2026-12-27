import type { FoodKey, PetSpecies, SaluvePet } from '../types/saluve';

export type WorldRoomId =
  | 'living'
  | 'kitchen'
  | 'bathroom'
  | 'bedroom'
  | 'health'
  | 'closet'
  | 'forest'
  | 'gameroom';

export type PetNeedKey =
  | 'hunger'
  | 'hygiene'
  | 'health'
  | 'energy'
  | 'fun'
  | 'wellbeing'
  | 'bladder';

export type PetEmotionMood =
  | 'happy'
  | 'curious'
  | 'affectionate'
  | 'surprised'
  | 'calm'
  | 'sleepy'
  | 'sad'
  | 'frustrated'
  | 'excited'
  | 'scared'
  | 'hungry'
  | 'dirty'
  | 'sick'
  | 'playful';

export type PetPhysicalAction =
  | 'idle'
  | 'walk'
  | 'run'
  | 'come'
  | 'jump'
  | 'sit'
  | 'lie'
  | 'stand'
  | 'stretch'
  | 'dance'
  | 'sniff'
  | 'observe'
  | 'fetch'
  | 'pet'
  | 'eat'
  | 'drink'
  | 'bath_scrub'
  | 'bath_rinse'
  | 'bath_shake'
  | 'toilet'
  | 'sleep'
  | 'wake'
  | 'yawn'
  | 'sneeze'
  | 'treat'
  | 'refuse'
  | 'lake_jump'
  | 'tug'
  | 'chase'
  | 'investigate'
  | 'stack_cheer'
  | 'sofa_sit'
  | 'rug_lie';

export type HealthConditionId = 'cold' | 'sneeze' | 'tired' | 'tummy';

export interface PetNeeds {
  /** 0 = muita fome, 100 = saciado */
  hunger: number;
  /** 0 = precisando banho, 100 = limpinho */
  hygiene: number;
  /** 0 = indisposto, 100 = saudável */
  health: number;
  /** 0 = muito cansado, 100 = descansado */
  energy: number;
  /** 0 = entediado, 100 = super divertido */
  fun: number;
  /** 0 = precisando carinho, 100 = radiante */
  wellbeing: number;
  /** 0 = tranquilo, 100 = precisando ir ao banheiro */
  bladder: number;
}

export interface PetHistoryEntry {
  id: string;
  at: number;
  room: WorldRoomId;
  text: string;
}

export interface PetMiniGameProgress {
  starsBest: number;
  starsWins: number;
  memoryWins: number;
  languagesWins: number;
  totalPlayed: number;
}

export type KitchenItemKey =
  | FoodKey
  | 'water'
  | 'juice'
  | 'salad'
  | 'soup'
  | 'sandwich'
  | 'pear';

export type KitchenStorageZone = 'fridge' | 'cupboard' | 'fruitbowl';

export interface KitchenItemDef {
  key: KitchenItemKey;
  label: string;
  shortLabel: string;
  zone: KitchenStorageZone;
  kind: 'food' | 'drink';
  hungerBoost: number;
  energyBoost: number;
  funBoost: number;
  bladderIncrease: number;
  healthBoost: number;
  xpBonus: number;
  coinCost: number;
  color: string;
  bg: string;
  firestoreFoodKey?: FoodKey;
}

export const KITCHEN_CATALOG: KitchenItemDef[] = [
  {
    key: 'apple',
    label: 'Maçã fresca',
    shortLabel: 'Maçã',
    zone: 'fruitbowl',
    kind: 'food',
    hungerBoost: 18,
    energyBoost: 4,
    funBoost: 5,
    bladderIncrease: 8,
    healthBoost: 3,
    xpBonus: 18,
    coinCost: 0,
    color: '#E11D48',
    bg: '#FFE4E6',
    firestoreFoodKey: 'apple',
  },
  {
    key: 'banana',
    label: 'Banana dourada',
    shortLabel: 'Banana',
    zone: 'fruitbowl',
    kind: 'food',
    hungerBoost: 20,
    energyBoost: 8,
    funBoost: 4,
    bladderIncrease: 9,
    healthBoost: 2,
    xpBonus: 16,
    coinCost: 0,
    color: '#CA8A04',
    bg: '#FEF9C3',
    firestoreFoodKey: 'banana',
  },
  {
    key: 'strawberry',
    label: 'Morango doce',
    shortLabel: 'Morango',
    zone: 'fruitbowl',
    kind: 'food',
    hungerBoost: 14,
    energyBoost: 3,
    funBoost: 8,
    bladderIncrease: 7,
    healthBoost: 3,
    xpBonus: 20,
    coinCost: 0,
    color: '#E11D48',
    bg: '#FFE4E6',
    firestoreFoodKey: 'strawberry',
  },
  {
    key: 'pear',
    label: 'Pera suculenta',
    shortLabel: 'Pera',
    zone: 'fruitbowl',
    kind: 'food',
    hungerBoost: 16,
    energyBoost: 4,
    funBoost: 5,
    bladderIncrease: 10,
    healthBoost: 4,
    xpBonus: 12,
    coinCost: 0,
    color: '#65A30D',
    bg: '#ECFCCB',
  },
  {
    key: 'melon',
    label: 'Melão da ilha',
    shortLabel: 'Melão',
    zone: 'fridge',
    kind: 'food',
    hungerBoost: 22,
    energyBoost: 5,
    funBoost: 7,
    bladderIncrease: 12,
    healthBoost: 4,
    xpBonus: 22,
    coinCost: 0,
    color: '#16A34A',
    bg: '#DCFCE7',
    firestoreFoodKey: 'melon',
  },
  {
    key: 'carrot',
    label: 'Cenoura crocante',
    shortLabel: 'Cenoura',
    zone: 'fridge',
    kind: 'food',
    hungerBoost: 17,
    energyBoost: 5,
    funBoost: 5,
    bladderIncrease: 7,
    healthBoost: 5,
    xpBonus: 16,
    coinCost: 0,
    color: '#EA580C',
    bg: '#FFEDD5',
    firestoreFoodKey: 'carrot',
  },
  {
    key: 'salad',
    label: 'Salada colorida',
    shortLabel: 'Salada',
    zone: 'fridge',
    kind: 'food',
    hungerBoost: 24,
    energyBoost: 6,
    funBoost: 4,
    bladderIncrease: 10,
    healthBoost: 8,
    xpBonus: 15,
    coinCost: 0,
    color: '#15803D',
    bg: '#DCFCE7',
  },
  {
    key: 'juice',
    label: 'Suco de laranja',
    shortLabel: 'Suco',
    zone: 'fridge',
    kind: 'drink',
    hungerBoost: 10,
    energyBoost: 9,
    funBoost: 8,
    bladderIncrease: 16,
    healthBoost: 5,
    xpBonus: 10,
    coinCost: 0,
    color: '#EA580C',
    bg: '#FFEDD5',
  },
  {
    key: 'water',
    label: 'Água fresca',
    shortLabel: 'Água',
    zone: 'fridge',
    kind: 'drink',
    hungerBoost: 6,
    energyBoost: 6,
    funBoost: 3,
    bladderIncrease: 14,
    healthBoost: 6,
    xpBonus: 8,
    coinCost: 0,
    color: '#0284C7',
    bg: '#E0F2FE',
  },
  {
    key: 'seed',
    label: 'Mix de sementes',
    shortLabel: 'Sementes',
    zone: 'cupboard',
    kind: 'food',
    hungerBoost: 16,
    energyBoost: 7,
    funBoost: 6,
    bladderIncrease: 6,
    healthBoost: 4,
    xpBonus: 15,
    coinCost: 0,
    color: '#0369A1',
    bg: '#E0F2FE',
    firestoreFoodKey: 'seed',
  },
  {
    key: 'soup',
    label: 'Sopinha morna',
    shortLabel: 'Sopa',
    zone: 'cupboard',
    kind: 'food',
    hungerBoost: 28,
    energyBoost: 10,
    funBoost: 6,
    bladderIncrease: 12,
    healthBoost: 9,
    xpBonus: 16,
    coinCost: 0,
    color: '#D97706',
    bg: '#FEF3C7',
  },
  {
    key: 'sandwich',
    label: 'Sanduíche natural',
    shortLabel: 'Sanduíche',
    zone: 'cupboard',
    kind: 'food',
    hungerBoost: 30,
    energyBoost: 12,
    funBoost: 7,
    bladderIncrease: 10,
    healthBoost: 3,
    xpBonus: 18,
    coinCost: 0,
    color: '#B45309',
    bg: '#FEF3C7',
  },
];

export interface HealthConditionDef {
  id: HealthConditionId;
  label: string;
  symptomLine: string;
  temperature: string;
  careHint: string;
  accent: string;
}

export const HEALTH_CONDITIONS: Record<HealthConditionId, HealthConditionDef> = {
  cold: {
    id: 'cold',
    label: 'Resfriado leve',
    symptomLine: 'Atchim! Estou um pouquinho resfriado…',
    temperature: '37,6°',
    careHint: 'Use a compressa ou ofereça o Chá de Estrelas.',
    accent: '#3978F6',
  },
  sneeze: {
    id: 'sneeze',
    label: 'Espirros bobos',
    symptomLine: 'Atchim! Coceirinha no nariz…',
    temperature: '37,2°',
    careHint: 'Passe as Gotas da Brisa ou a compressa suave.',
    accent: '#55C5E8',
  },
  tired: {
    id: 'tired',
    label: 'Cansaço',
    symptomLine: 'Uaaah… minhas patinhas estão cansadas.',
    temperature: '36,9°',
    careHint: 'Ofereça o Elixir de Sol ou descanse no quarto.',
    accent: '#9670E8',
  },
  tummy: {
    id: 'tummy',
    label: 'Mal-estar leve',
    symptomLine: 'Minha barriguinha quer um cuidado gentil.',
    temperature: '37,4°',
    careHint: 'O Chá de Estrelas e a compressa morna ajudam!',
    accent: '#FF9848',
  },
};

export interface PotionDef {
  id: 'tea_stars' | 'sun_elixir' | 'breeze_drops';
  label: string;
  description: string;
  color: string;
  liquid: string;
  healthBoost: number;
  energyBoost: number;
  wellbeingBoost: number;
  clears: HealthConditionId[];
}

export const HEALTH_POTIONS: PotionDef[] = [
  {
    id: 'tea_stars',
    label: 'Chá de Estrelas',
    description: 'Infusão mágica quentinha (fictícia).',
    color: '#9670E8',
    liquid: '#C4A8FF',
    healthBoost: 24,
    energyBoost: 8,
    wellbeingBoost: 12,
    clears: ['cold', 'tummy'],
  },
  {
    id: 'sun_elixir',
    label: 'Elixir de Sol',
    description: 'Energia brilhante da ilha (fictícia).',
    color: '#FF9848',
    liquid: '#FFD34E',
    healthBoost: 20,
    energyBoost: 22,
    wellbeingBoost: 10,
    clears: ['tired', 'cold'],
  },
  {
    id: 'breeze_drops',
    label: 'Gotas da Brisa',
    description: 'Frescor leve para o narizinho (fictício).',
    color: '#21B8A8',
    liquid: '#55C5E8',
    healthBoost: 24,
    energyBoost: 6,
    wellbeingBoost: 10,
    clears: ['sneeze', 'cold', 'tummy'],
  },
];

export interface SpeciesProfile {
  id: PetSpecies;
  label: string;
  shortLabel: string;
  personality: string;
  accent: string;
  image: string;
  vocalWord: string;
  hungerLine: string;
  sleepLine: string;
  dirtyLine: string;
  bladderLine: string;
  sadLine: string;
  sickLine: string;
  boredLine: string;
  petLine: string;
  refuseLine: string;
}

export const SPECIES_PROFILES: Record<PetSpecies, SpeciesProfile> = {
  fox: {
    id: 'fox',
    label: 'Raposa Exploradora',
    shortLabel: 'Raposa',
    personality: 'Curiosa e exploradora',
    accent: '#FF9848',
    image: '/assets/mascots/raposa_exploradora.png',
    vocalWord: 'Yip-yip!',
    hungerLine: 'Minha barriguinha roncando… vamos à cozinha?',
    sleepLine: 'Uaaah… minha cauda quer a cama quentinha.',
    dirtyLine: 'Ufa, acho que explorei lama demais! Que tal banho?',
    bladderLine: 'Preciso ir ao tapete do banheiro rapidinho!',
    sadLine: 'Yip… faz um carinho nas minhas orelhas?',
    sickLine: 'Atchim… meu focinho quer cuidado no laboratório.',
    boredLine: 'Vamos correr atrás da bola ou jogar?',
    petLine: 'Yip-yip! Que carinho bom atrás das orelhas!',
    refuseLine: 'Estou cheinha! Guarde esse lanchinho para depois.',
  },
  turtle: {
    id: 'turtle',
    label: 'Tartaruga Guardiã',
    shortLabel: 'Tartaruga',
    personality: 'Calma e persistente',
    accent: '#21B8A8',
    image: '/assets/mascots/tartaruga_guardia.png',
    vocalWord: 'Plim-plom…',
    hungerLine: 'Um passo devagar até a cozinha… estou com fome.',
    sleepLine: 'Bocejo calminho… vou procurar minha cama.',
    dirtyLine: 'Meu casco ficou sujinho. Hora do banho com espuma!',
    bladderLine: 'Preciso passar no banheiro, sem pressa!',
    sadLine: 'Um carinho no casco deixaria meu dia melhor.',
    sickLine: 'Hoje estou meio devagarinho… vamos ao laboratório?',
    boredLine: 'Vamos brincar no nosso ritmo?',
    petLine: 'Meu casco até brilhou com seu carinho!',
    refuseLine: 'Já estou satisfeita, obrigado pelo carinho!',
  },
  bird: {
    id: 'bird',
    label: 'Bem-te-vi da Ilha',
    shortLabel: 'Bem-te-vi',
    personality: 'Alegre e cantador',
    accent: '#3978F6',
    image: '/assets/mascots/bem_te_vi.png',
    vocalWord: 'Bem-te-vi!',
    hungerLine: 'Piu-piu! Vamos ver as frutinhas na cozinha?',
    sleepLine: 'Minhas asas querem descansar na cama agora.',
    dirtyLine: 'Piu! Minhas penas precisam de um banho gostoso!',
    bladderLine: 'Preciso ir ao banheiro, piu-piu!',
    sadLine: 'Piu tristinho… canta e faz carinho comigo?',
    sickLine: 'Atchim-piu! Preciso de cuidados no laboratório.',
    boredLine: 'Bem-te-vi! Vamos dançar ou jogar?',
    petLine: 'Bem-te-vi! Meu topete ficou todo arrepiado de alegria!',
    refuseLine: 'Piu! Papinho cheio! Vamos brincar mais tarde!',
  },
  capybara: {
    id: 'capybara',
    label: 'Capivara Acolhedora',
    shortLabel: 'Capivara',
    personality: 'Tranquila e amiga',
    accent: '#A8D94D',
    image: '/assets/mascots/capivara_acolhedora.png',
    vocalWord: 'Huum-cuic!',
    hungerLine: 'Huum… um lanchinho na cozinha seria ótimo.',
    sleepLine: 'Hora de um cochilo bem aconchegante na cama.',
    dirtyLine: 'Preciso de um banho relaxante com água morninha.',
    bladderLine: 'Estou indo avisar: preciso usar o banheiro!',
    sadLine: 'Quero ficar pertinho de você ganhando carinho.',
    sickLine: 'Atchim… vamos dar um pulinho no laboratório?',
    boredLine: 'Que tal um passeio ou joguinho leve?',
    petLine: 'Huum-cuic! Que abraço acolhedor!',
    refuseLine: 'Barriguinha feliz e cheia! Muito obrigada!',
  },
  hedgehog: {
    id: 'hedgehog',
    label: 'Ouriço Atento',
    shortLabel: 'Ouriço',
    personality: 'Observador e esperto',
    accent: '#9670E8',
    image: '/assets/mascots/ourico_atento.png',
    vocalWord: 'Snif-pip!',
    hungerLine: 'Meu focinho detectou fome! Vamos à cozinha?',
    sleepLine: 'Bocejei… hora de me enrolar na cama macia.',
    dirtyLine: 'Meus espinhos precisam de espuma e água fresca!',
    bladderLine: 'Aviso importante: preciso ir ao banheiro!',
    sadLine: 'Quero um carinho gentil para desenrolar feliz.',
    sickLine: 'Atchim! Uma poção mágica no laboratório ia bem.',
    boredLine: 'Notei uma pista! Vamos para a sala de jogos?',
    petLine: 'Snif-pip! Espinhos macios para seu carinho!',
    refuseLine: 'Já estou bem satisfeito! Valeu mesmo!',
  },
  rabbit: {
    id: 'rabbit',
    label: 'Coelho Saltitante',
    shortLabel: 'Coelho',
    personality: 'Alegre e energético',
    accent: '#FF6F61',
    image: '/assets/mascots/coelho_saltitante.png',
    vocalWord: 'Boing-tuim!',
    hungerLine: 'Boing! Cenoura e frutinhas na cozinha, por favor?',
    sleepLine: 'Minhas orelhas pesaram… quero minha cama!',
    dirtyLine: 'Pulei demais na poeira! Hora do banho!',
    bladderLine: 'Pulo rápido até o banheiro!',
    sadLine: 'Baixei as orelhinhas… aceita me dar carinho?',
    sickLine: 'Atchim! Vamos cuidar de mim no laboratório?',
    boredLine: 'Vamos dar saltos e brincar na sala de jogos?',
    petLine: 'Boing! Meu rabinho mexeu de tanta alegria!',
    refuseLine: 'Tô cheinho de energia e comida! Obrigado!',
  },
};

export type ClosetHatId = 'none' | 'explorer' | 'crown' | 'cap' | 'flower_crown' | 'wizard';
export type ClosetGlassesId = 'none' | 'round' | 'star' | 'sun';
export type ClosetNeckId = 'none' | 'scarf_leaf' | 'scarf_coral' | 'bow_blue' | 'medal';
export type ClosetOutfitId = 'none' | 'cape_forest' | 'vest_cozy' | 'poncho_sky' | 'tutu_stars';
export type ClosetShoesId = 'none' | 'boots_teal' | 'sneakers_coral';
export type ClosetWallpaperId = 'default' | 'stars' | 'leaves' | 'rainbow' | 'waves';
export type ClosetRoomDecorId = 'none' | 'banners' | 'lanterns' | 'plants';

export interface ClosetOutfit {
  hat: ClosetHatId;
  glasses: ClosetGlassesId;
  neck: ClosetNeckId;
  outfit: ClosetOutfitId;
  shoes: ClosetShoesId;
  wallpaper: ClosetWallpaperId;
  roomDecor: ClosetRoomDecorId;
}

export const DEFAULT_CLOSET_OUTFIT: ClosetOutfit = {
  hat: 'none',
  glasses: 'none',
  neck: 'none',
  outfit: 'none',
  shoes: 'none',
  wallpaper: 'default',
  roomDecor: 'none',
};

export interface EmotionMeta {
  id: PetEmotionMood;
  label: string;
  color: string;
  bg: string;
}

export const EMOTION_LABELS: Record<PetEmotionMood, EmotionMeta> = {
  happy: { id: 'happy', label: 'Alegria', color: '#155B52', bg: '#A8D94D' },
  curious: { id: 'curious', label: 'Curiosidade', color: '#FFFFFF', bg: '#3978F6' },
  affectionate: { id: 'affectionate', label: 'Carinho', color: '#FFFFFF', bg: '#FF6F61' },
  surprised: { id: 'surprised', label: 'Surpresa', color: '#123F46', bg: '#FFD34E' },
  calm: { id: 'calm', label: 'Tranquilidade', color: '#123F46', bg: '#55C5E8' },
  sleepy: { id: 'sleepy', label: 'Sono', color: '#FFFFFF', bg: '#9670E8' },
  sad: { id: 'sad', label: 'Tristeza leve', color: '#FFFFFF', bg: '#5B6EE1' },
  frustrated: { id: 'frustrated', label: 'Frustração leve', color: '#FFFFFF', bg: '#E07A22' },
  excited: { id: 'excited', label: 'Empolgação', color: '#123F46', bg: '#FF9848' },
  scared: { id: 'scared', label: 'Susto leve', color: '#FFFFFF', bg: '#7E54DB' },
  hungry: { id: 'hungry', label: 'Com fome', color: '#123F46', bg: '#FFD34E' },
  dirty: { id: 'dirty', label: 'Hora do banho', color: '#FFFFFF', bg: '#3978F6' },
  sick: { id: 'sick', label: 'Cuidado extra', color: '#FFFFFF', bg: '#FF6F61' },
  playful: { id: 'playful', label: 'Quer brincar', color: '#123F46', bg: '#21B8A8' },
};

export type WorldToyId =
  | 'ball_classic'
  | 'ball_big'
  | 'ball_mini'
  | 'rope'
  | 'blocks'
  | 'squeaky'
  | 'butterfly'
  | 'mystery_box'
  | 'pillow'
  | 'basket';

export interface WorldToyDef {
  id: WorldToyId;
  label: string;
  hint: string;
  bounce?: number;
  size?: number;
}

export const WORLD_TOYS_CATALOG: WorldToyDef[] = [
  { id: 'ball_classic', label: 'Bola Solar', hint: 'Lance para buscar', bounce: 0.72, size: 46 },
  { id: 'ball_big', label: 'Bola Azulão', hint: 'Quique suave e alto', bounce: 0.82, size: 54 },
  { id: 'ball_mini', label: 'Bola Coral', hint: 'Rápida e saltitante', bounce: 0.65, size: 36 },
  { id: 'rope', label: 'Corda', hint: 'Puxe e ele puxa!', bounce: 0.3 },
  { id: 'blocks', label: 'Blocos', hint: 'Arraste e empilhe', bounce: 0.25 },
  { id: 'squeaky', label: 'Sonoro', hint: 'Toca nota e dança', bounce: 0.5 },
  { id: 'butterfly', label: 'Borboleta', hint: 'Ele persegue no ar!', bounce: 0.9 },
  { id: 'mystery_box', label: 'Caixa', hint: 'Surpresa gentil', bounce: 0.2 },
  { id: 'pillow', label: 'Travesseiro', hint: 'Leve p/ qualquer cômodo', bounce: 0.2 },
  { id: 'basket', label: 'Cesto', hint: 'Guarde a bola nele', bounce: 0.15 },
];

export type ForestItemId = 'leaf' | 'flower' | 'stone' | 'mushroom';

export const FOREST_ITEMS: { id: ForestItemId; label: string; speech: string; coins: number; funBoost: number }[] = [
  { id: 'leaf', label: 'Folha', speech: 'Snif snif… que folha verdinha e macia!', coins: 3, funBoost: 6 },
  { id: 'flower', label: 'Flor', speech: 'Que cheirinho doce! Adorei essa flor!', coins: 4, funBoost: 8 },
  { id: 'stone', label: 'Pedra', speech: 'Olha essa pedra lisinha do riacho!', coins: 3, funBoost: 6 },
  { id: 'mushroom', label: 'Cogumelo', speech: 'Uau! Um cogumelo mágico da floresta!', coins: 6, funBoost: 10 },
];

export interface PetWorldState {
  version: 2;
  needs: PetNeeds;
  mood: PetEmotionMood;
  room: WorldRoomId;
  action: PetPhysicalAction;
  actionStartedAt: number;
  actionEndsAt: number;
  queuedAction: PetPhysicalAction | null;
  coins: number;
  xpBonus: number;
  poopPresent: boolean;
  poopSpot: { x: number; y: number };
  condition: HealthConditionId | null;
  conditionRecovery: number; // 0..100
  lightOn: boolean;
  pillowPlaced: boolean;
  blanketOn: boolean;
  isSleeping: boolean;
  soapCoverage: number; // 0..100 (ephemeral bath progress persisted cleanly)
  rinseCoverage: number; // 0..100
  outfit: ClosetOutfit;
  discoveredForest: ForestItemId[];
  voiceReplyEnabled: boolean;
  shortHistory: PetHistoryEntry[];
  minigameProgress: PetMiniGameProgress;
  soundVolume: number;
  soundMuted: boolean;
  reducedMotion: boolean;
  lastTickAt: number;
  lastMealAt: number;
  mealsSinceToilet: number;
}

export function clamp(val: number, min = 0, max = 100): number {
  return Math.max(min, Math.min(max, Number.isFinite(val) ? val : min));
}

export function computeWellbeing(needs: Omit<PetNeeds, 'wellbeing'>): number {
  const bladderComfort = 100 - needs.bladder;
  const raw =
    needs.hunger * 0.22 +
    needs.hygiene * 0.16 +
    needs.health * 0.2 +
    needs.energy * 0.16 +
    needs.fun * 0.16 +
    bladderComfort * 0.1;
  return Math.round(clamp(raw, 10, 100));
}

export function deriveMoodAndHint(
  state: PetWorldState,
  species: PetSpecies
): { mood: PetEmotionMood; hint: string | null; targetRoom: WorldRoomId | null } {
  const p = SPECIES_PROFILES[species];
  const n = state.needs;
  if (state.isSleeping) return { mood: 'sleepy', hint: null, targetRoom: 'bedroom' };
  if (state.condition || n.health < 55) return { mood: 'sick', hint: p.sickLine, targetRoom: 'health' };
  if (n.bladder >= 75 || state.poopPresent) {
    return {
      mood: 'dirty',
      hint: state.poopPresent ? 'Opa! Vamos recolher com a pá no banheiro!' : p.bladderLine,
      targetRoom: 'bathroom',
    };
  }
  if (n.hunger < 45) return { mood: 'hungry', hint: p.hungerLine, targetRoom: 'kitchen' };
  if (n.energy < 38) return { mood: 'sleepy', hint: p.sleepLine, targetRoom: 'bedroom' };
  if (n.hygiene < 48) return { mood: 'dirty', hint: p.dirtyLine, targetRoom: 'bathroom' };
  if (n.wellbeing < 45) return { mood: 'sad', hint: p.sadLine, targetRoom: 'living' };
  if (n.fun < 45) return { mood: 'playful', hint: p.boredLine, targetRoom: 'gameroom' };
  if (n.wellbeing >= 80 && n.fun >= 70) return { mood: 'happy', hint: null, targetRoom: null };
  return { mood: 'curious', hint: null, targetRoom: null };
}

export function getDirtStage(hygiene: number): 0 | 1 | 2 | 3 {
  if (hygiene >= 78) return 0; // limpo
  if (hygiene >= 55) return 1; // levemente sujo
  if (hygiene >= 34) return 2; // sujo
  return 3; // precisando de banho
}

export function getDirtLabel(hygiene: number): string {
  const stage = getDirtStage(hygiene);
  if (stage === 0) return 'Limpinho';
  if (stage === 1) return 'Levemente sujo';
  if (stage === 2) return 'Sujinho';
  return 'Precisando de banho';
}

export function pushHistory(
  state: PetWorldState,
  text: string,
  room: WorldRoomId = state.room
): PetHistoryEntry[] {
  const entry: PetHistoryEntry = {
    id: `${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    at: Date.now(),
    room,
    text: text.slice(0, 120),
  };
  return [entry, ...state.shortHistory].slice(0, 15);
}

/**
 * State Machine: impede ações incompatíveis simultâneas e sugere fila/cancelamento gracioso.
 */
const EXCLUSIVE_ACTIONS = new Set<PetPhysicalAction>([
  'sleep',
  'bath_scrub',
  'bath_rinse',
  'eat',
  'drink',
  'toilet',
]);

export function canStartAction(
  current: PetPhysicalAction,
  isSleeping: boolean,
  requested: PetPhysicalAction
): { allowed: boolean; reason?: string; shouldWake?: boolean; shouldQueue?: boolean } {
  if (requested === 'wake') return { allowed: true };
  if (requested === 'pet') {
    if (isSleeping) return { allowed: true, shouldWake: true, reason: 'Acordei devagarinho com seu carinho!' };
    return { allowed: true };
  }
  if (isSleeping && requested !== 'sleep') {
    if (requested === 'bath_scrub' || requested === 'bath_rinse' || requested === 'eat' || requested === 'drink' || requested === 'toilet') {
      return {
        allowed: false,
        reason: 'Estou dormindo agora! Toque em acordar primeiro para fazer isso.',
        shouldQueue: true,
      };
    }
    return {
      allowed: false,
      reason: 'Shhh… estou tirando uma soneca! Toque em acordar para brincar.',
      shouldQueue: true,
    };
  }
  if ((current === 'bath_scrub' || current === 'bath_rinse') && (requested === 'eat' || requested === 'drink' || requested === 'sleep' || requested === 'fetch')) {
    return {
      allowed: false,
      reason: 'Primeiro termine o banho com espuma e enxágue!',
      shouldQueue: true,
    };
  }
  if ((current === 'eat' || current === 'drink') && (requested === 'bath_scrub' || requested === 'bath_rinse' || requested === 'sleep')) {
    return {
      allowed: false,
      reason: 'Espere eu terminar meu lanchinho primeiro!',
      shouldQueue: true,
    };
  }
  if (current === 'toilet' && requested !== 'toilet' && requested !== 'idle') {
    return {
      allowed: false,
      reason: 'Só um minutinho no banheiro…',
      shouldQueue: true,
    };
  }
  if (current === 'fetch' && requested === 'sleep') {
    return {
      allowed: false,
      reason: 'Vou terminar de buscar a bola antes de dormir!',
      shouldQueue: true,
    };
  }
  if (EXCLUSIVE_ACTIONS.has(current) && requested === current) {
    return { allowed: true };
  }
  return { allowed: true };
}

/**
 * Evolução gentil das necessidades com tempo real decorrido (inclusive offline).
 * Nunca pune nem zera até a morte.
 */
export function applyElapsedTime(state: PetWorldState, nowMs = Date.now()): PetWorldState {
  const rawDeltaMs = Math.max(0, nowMs - (state.lastTickAt || nowMs));
  // Cap offline elapsed time at 8 hours so pet stays gentle and welcoming
  const cappedMinutes = Math.min(rawDeltaMs / 60000, 480);
  if (cappedMinutes < 0.08) return state;

  const n = { ...state.needs };
  if (state.isSleeping) {
    // Energy recovers gently while sleeping (0 to 100 in ~2 min real or fast offline!)
    n.energy = clamp(n.energy + cappedMinutes * 26, 20, 100);
    n.hunger = clamp(n.hunger - cappedMinutes * 0.6, 18, 100);
    n.hygiene = clamp(n.hygiene - cappedMinutes * 0.3, 22, 100);
    n.fun = clamp(n.fun - cappedMinutes * 0.4, 20, 100);
    n.bladder = clamp(n.bladder + cappedMinutes * 0.9, 0, 92);
    if (state.condition === 'tired' && n.energy >= 82) {
      n.health = clamp(n.health + 18, 35, 100);
    }
  } else {
    n.hunger = clamp(n.hunger - cappedMinutes * 1.4, 18, 100);
    n.hygiene = clamp(n.hygiene - cappedMinutes * 0.85, 22, 100);
    n.energy = clamp(n.energy - cappedMinutes * 1.1, 20, 100);
    n.fun = clamp(n.fun - cappedMinutes * 1.25, 20, 100);
    n.bladder = clamp(n.bladder + cappedMinutes * 1.35, 0, 92);
    if (state.condition) {
      n.health = clamp(n.health - cappedMinutes * 0.35, 35, 100);
    } else if (n.hygiene < 38 || n.hunger < 30 || n.energy < 28) {
      n.health = clamp(n.health - cappedMinutes * 0.4, 35, 100);
    } else {
      n.health = clamp(n.health + cappedMinutes * 0.25, 35, 100);
    }
  }

  let nextCondition = state.condition;
  let nextRecovery = state.conditionRecovery;
  if (state.condition === 'tired' && state.isSleeping && n.energy >= 85) {
    nextCondition = null;
    nextRecovery = 0;
  }

  let poopPresent = state.poopPresent;
  if (!poopPresent && !state.isSleeping && n.bladder >= 88) {
    poopPresent = true;
    n.bladder = 78;
    n.hygiene = clamp(n.hygiene - 6, 22, 100);
  }

  const wellbeing = computeWellbeing(n);
  const next: PetWorldState = {
    ...state,
    needs: { ...n, wellbeing },
    condition: nextCondition,
    conditionRecovery: nextRecovery,
    poopPresent,
    lastTickAt: nowMs,
  };
  return next;
}

export function createDefaultPetWorldState(pet: SaluvePet): PetWorldState {
  const now = Date.now();
  const baseHunger = clamp(pet.careStats?.feeding ?? 78, 18, 100);
  const baseHygiene = clamp(pet.careStats?.hygiene ?? 72, 22, 100);
  const baseEnergy = clamp(pet.careStats?.rest ?? 80, 20, 100);
  const baseFun = clamp(pet.careStats?.fun ?? 76, 20, 100);
  const baseHealth = 92;
  const baseBladder = 28;
  const needsWithoutWellbeing = {
    hunger: baseHunger,
    hygiene: baseHygiene,
    health: baseHealth,
    energy: baseEnergy,
    fun: baseFun,
    bladder: baseBladder,
  };
  const state: PetWorldState = {
    version: 2,
    needs: {
      ...needsWithoutWellbeing,
      wellbeing: computeWellbeing(needsWithoutWellbeing),
    },
    mood: 'happy',
    room: 'living',
    action: 'idle',
    actionStartedAt: now,
    actionEndsAt: 0,
    queuedAction: null,
    coins: Math.max(40, (pet.missionsCompleted || 0) * 20 + (pet.feedsCount || 0) * 5 + 40),
    xpBonus: 0,
    poopPresent: false,
    poopSpot: { x: 66, y: 74 },
    condition: null,
    conditionRecovery: 0,
    lightOn: true,
    pillowPlaced: true,
    blanketOn: false,
    isSleeping: false,
    soapCoverage: 0,
    rinseCoverage: 0,
    outfit: { ...DEFAULT_CLOSET_OUTFIT },
    discoveredForest: [],
    voiceReplyEnabled: false,
    shortHistory: [
      {
        id: `init_${now}`,
        at: now,
        room: 'living',
        text: `${pet.name} entrou no Mundo dos Mascotes!`,
      },
    ],
    minigameProgress: {
      starsBest: 0,
      starsWins: 0,
      memoryWins: 0,
      languagesWins: 0,
      totalPlayed: 0,
    },
    soundVolume: 0.6,
    soundMuted: false,
    reducedMotion: false,
    lastTickAt: now,
    lastMealAt: 0,
    mealsSinceToilet: 0,
  };
  return state;
}

const STORAGE_PREFIX = 'saluve_pet_world_v2_';

export function loadPetWorldState(patientId: string, pet: SaluvePet): PetWorldState {
  const fallback = createDefaultPetWorldState(pet);
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(`${STORAGE_PREFIX}${patientId}`);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<PetWorldState>;
    const mergedNeeds: Omit<PetNeeds, 'wellbeing'> = {
      hunger: clamp(parsed.needs?.hunger ?? fallback.needs.hunger, 18, 100),
      hygiene: clamp(parsed.needs?.hygiene ?? fallback.needs.hygiene, 22, 100),
      health: clamp(parsed.needs?.health ?? fallback.needs.health, 35, 100),
      energy: clamp(parsed.needs?.energy ?? fallback.needs.energy, 20, 100),
      fun: clamp(parsed.needs?.fun ?? fallback.needs.fun, 20, 100),
      bladder: clamp(parsed.needs?.bladder ?? fallback.needs.bladder, 0, 100),
    };
    const merged: PetWorldState = {
      ...fallback,
      ...parsed,
      version: 2,
      needs: {
        ...mergedNeeds,
        wellbeing: computeWellbeing(mergedNeeds),
      },
      action: parsed.isSleeping ? 'sleep' : 'idle',
      actionEndsAt: 0,
      queuedAction: null,
      outfit: {
        ...DEFAULT_CLOSET_OUTFIT,
        ...(parsed.outfit || {}),
      },
      discoveredForest: Array.isArray(parsed.discoveredForest) ? parsed.discoveredForest : [],
      voiceReplyEnabled: Boolean(parsed.voiceReplyEnabled),
      shortHistory: Array.isArray(parsed.shortHistory) ? parsed.shortHistory.slice(0, 15) : fallback.shortHistory,
      minigameProgress: {
        ...fallback.minigameProgress,
        ...(parsed.minigameProgress || {}),
      },
      poopSpot: parsed.poopSpot || fallback.poopSpot,
      lastTickAt: Number(parsed.lastTickAt) || Date.now(),
    };
    return applyElapsedTime(merged, Date.now());
  } catch {
    return fallback;
  }
}

export function savePetWorldState(patientId: string, state: PetWorldState): void {
  if (typeof window === 'undefined') return;
  try {
    const persist: PetWorldState = {
      ...state,
      action: state.isSleeping ? 'sleep' : 'idle',
      queuedAction: null,
    };
    window.localStorage.setItem(`${STORAGE_PREFIX}${patientId}`, JSON.stringify(persist));
  } catch {
    // Ignore storage quota errors gracefully
  }
}
