import type { FoodKey, PetSpecies, SaluvePet, SaluvePetWorldPayload } from '../types/saluve';

export type WorldRoomId =
  | 'living'
  | 'kitchen'
  | 'bathroom'
  | 'bedroom'
  | 'health'
  | 'closet'
  | 'forest'
  | 'gameroom'
  | 'shop';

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
  | 'plush'
  | 'disc'
  | 'rattle'
  | 'sorter'
  | 'bubbles'
  | 'sensory'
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
  category?: 'launch' | 'pull' | 'comfort' | 'sensory' | 'cognitive';
  bounce?: number;
  size?: number;
}

export const WORLD_TOYS_CATALOG: WorldToyDef[] = [
  { id: 'ball_classic', label: 'Bola Solar', hint: 'Lance para buscar', category: 'launch', bounce: 0.72, size: 46 },
  { id: 'ball_big', label: 'Bola Azulão', hint: 'Quique suave e alto', category: 'launch', bounce: 0.82, size: 54 },
  { id: 'ball_mini', label: 'Bola Coral', hint: 'Rápida e saltitante', category: 'launch', bounce: 0.65, size: 36 },
  { id: 'rope', label: 'Corda', hint: 'Arraste e puxe!', category: 'pull', bounce: 0.3 },
  { id: 'plush', label: 'Pelúcia', hint: 'Abraçar e descansar', category: 'comfort', bounce: 0.15 },
  { id: 'disc', label: 'Disco', hint: 'Jogue longe no ar', category: 'launch', bounce: 0.45 },
  { id: 'rattle', label: 'Chocalho', hint: 'Sacuda p/ chamar', category: 'sensory', bounce: 0.25 },
  { id: 'sorter', label: 'Encaixe', hint: 'Encaixe as formas', category: 'cognitive', bounce: 0.15 },
  { id: 'bubbles', label: 'Bolhas', hint: 'Estoure flutuando', category: 'sensory', bounce: 0.1 },
  { id: 'sensory', label: 'Estimulação', hint: 'Cores, sons e formas', category: 'sensory', bounce: 0.1 },
  { id: 'blocks', label: 'Blocos', hint: 'Arraste e empilhe', category: 'cognitive', bounce: 0.25 },
  { id: 'squeaky', label: 'Sonoro', hint: 'Toca nota e dança', category: 'sensory', bounce: 0.5 },
  { id: 'butterfly', label: 'Borboleta', hint: 'Ele persegue no ar!', category: 'launch', bounce: 0.9 },
  { id: 'mystery_box', label: 'Caixa', hint: 'Surpresa gentil', category: 'cognitive', bounce: 0.2 },
  { id: 'pillow', label: 'Travesseiro', hint: 'Leve p/ descansar', category: 'comfort', bounce: 0.2 },
  { id: 'basket', label: 'Cesto', hint: 'Guarde a bola nele', category: 'launch', bounce: 0.15 },
];

export interface SpeciesToyGrip {
  mode: 'mouth' | 'paw';
  label: string;
  /** Offset in % from mascot center X toward facing direction for rope/ball mouth anchor */
  anchorOffsetX: number;
  /** Vertical offset in px from mascot top (inside 176-208px mascot box) */
  anchorOffsetY: number;
}

export const SPECIES_TOY_GRIP: Record<PetSpecies, SpeciesToyGrip> = {
  fox: { mode: 'mouth', label: 'boca', anchorOffsetX: 10, anchorOffsetY: 94 },
  turtle: { mode: 'paw', label: 'patas', anchorOffsetX: 9, anchorOffsetY: 108 },
  bird: { mode: 'paw', label: 'bico e patinhas', anchorOffsetX: 8, anchorOffsetY: 88 },
  capybara: { mode: 'mouth', label: 'boca', anchorOffsetX: 10, anchorOffsetY: 96 },
  hedgehog: { mode: 'mouth', label: 'boca', anchorOffsetX: 9, anchorOffsetY: 104 },
  rabbit: { mode: 'mouth', label: 'boca', anchorOffsetX: 9, anchorOffsetY: 96 },
};

export type ForestItemId = 'leaf' | 'flower' | 'stone' | 'mushroom';

export const FOREST_ITEMS: { id: ForestItemId; label: string; speech: string; coins: number; funBoost: number }[] = [
  { id: 'leaf', label: 'Folha', speech: 'Snif snif… que folha verdinha e macia!', coins: 3, funBoost: 6 },
  { id: 'flower', label: 'Flor', speech: 'Que cheirinho doce! Adorei essa flor!', coins: 4, funBoost: 8 },
  { id: 'stone', label: 'Pedra', speech: 'Olha essa pedra lisinha do riacho!', coins: 3, funBoost: 6 },
  { id: 'mushroom', label: 'Cogumelo', speech: 'Uau! Um cogumelo mágico da floresta!', coins: 6, funBoost: 10 },
];

export type DifficultyLevel = 'facil' | 'medio' | 'desafiador';

export type ExpandedMiniGameId =
  | 'stars'
  | 'memory_seq'
  | 'languages'
  | 'memory_pairs'
  | 'association'
  | 'colors'
  | 'shapes'
  | 'odd_one_out'
  | 'logic'
  | 'counting'
  | 'problem_solving';

export interface MiniGameStatEntry {
  wins: number;
  attempts: number;
  accuracyAvg: number; // 0..100
}

export interface CoinLedgerEntry {
  id: string;
  at: number;
  delta: number;
  reason: string;
}

export interface TherapistSettings {
  reduceSounds: boolean;
  reduceAnimations: boolean;
  lowStimulus: boolean;
  shortInstructions: boolean;
  difficultyMode: 'auto' | DifficultyLevel;
  manualDifficulty: DifficultyLevel;
}

export const DEFAULT_THERAPIST_SETTINGS: TherapistSettings = {
  reduceSounds: false,
  reduceAnimations: false,
  lowStimulus: false,
  shortInstructions: false,
  difficultyMode: 'auto',
  manualDifficulty: 'facil',
};

export type ShopCategory = 'food' | 'toy' | 'accessory' | 'outfit' | 'decor' | 'special';

export interface ShopItemDef {
  id: string;
  label: string;
  category: ShopCategory;
  price: number;
  requiredLevel: number;
  description: string;
  accent: string;
  firestoreFoodKey?: FoodKey;
  closetCategory?: keyof ClosetOutfit;
  closetValue?: string;
  toyId?: WorldToyId;
  specialEffect?: 'sparkle_boost' | 'vitality_elixir' | 'joy_charm';
}

export const SHOP_CATALOG: ShopItemDef[] = [
  // Alimentos (sincronizam com inventory do Firestore quando têm firestoreFoodKey!)
  { id: 'shop_food_apple', label: 'Maçã fresca', category: 'food', price: 8, requiredLevel: 1, description: 'Vai direto para a mochila e Cozinha.', accent: '#E11D48', firestoreFoodKey: 'apple' },
  { id: 'shop_food_banana', label: 'Banana dourada', category: 'food', price: 9, requiredLevel: 1, description: 'Lanche energético para a mochila.', accent: '#CA8A04', firestoreFoodKey: 'banana' },
  { id: 'shop_food_carrot', label: 'Cenoura crocante', category: 'food', price: 10, requiredLevel: 1, description: 'Reforça saúde e diversão.', accent: '#EA580C', firestoreFoodKey: 'carrot' },
  { id: 'shop_food_strawberry', label: 'Morango doce', category: 'food', price: 12, requiredLevel: 2, description: 'Ótimo bônus de XP ao servir.', accent: '#FF6F61', firestoreFoodKey: 'strawberry' },
  { id: 'shop_food_melon', label: 'Melão da ilha', category: 'food', price: 14, requiredLevel: 2, description: 'Hidrata e sacia bastante.', accent: '#16A34A', firestoreFoodKey: 'melon' },
  { id: 'shop_food_seed', label: 'Sementes mágicas', category: 'food', price: 11, requiredLevel: 1, description: 'Mix nutritivo na mochila.', accent: '#0284C7', firestoreFoodKey: 'seed' },
  // Brinquedos
  { id: 'shop_toy_ball_big', label: 'Bola Azulão', category: 'toy', price: 18, requiredLevel: 1, description: 'Quique mais alto e leve.', accent: '#3978F6', toyId: 'ball_big' },
  { id: 'shop_toy_ball_mini', label: 'Bola Coral', category: 'toy', price: 16, requiredLevel: 1, description: 'Rápida para corridas.', accent: '#FF6F61', toyId: 'ball_mini' },
  { id: 'shop_toy_blocks', label: 'Blocos Coloridos', category: 'toy', price: 24, requiredLevel: 2, description: 'Empilhe 3+ para comemorar.', accent: '#9670E8', toyId: 'blocks' },
  { id: 'shop_toy_butterfly', label: 'Borboleta Viva', category: 'toy', price: 28, requiredLevel: 3, description: 'Voa suave para perseguir.', accent: '#FF6F61', toyId: 'butterfly' },
  // Acessórios (Closet)
  { id: 'shop_acc_explorer', label: 'Chapéu Explorador', category: 'accessory', price: 22, requiredLevel: 1, description: 'Visual de aventura no Closet.', accent: '#FF9848', closetCategory: 'hat', closetValue: 'explorer' },
  { id: 'shop_acc_crown', label: 'Coroa Dourada', category: 'accessory', price: 40, requiredLevel: 3, description: 'Brilho especial no topo.', accent: '#FFD34E', closetCategory: 'hat', closetValue: 'crown' },
  { id: 'shop_acc_flower', label: 'Coroa de Flores', category: 'accessory', price: 26, requiredLevel: 2, description: 'Delicada para passeios.', accent: '#FF6F61', closetCategory: 'hat', closetValue: 'flower_crown' },
  { id: 'shop_acc_wizard', label: 'Chapéu Mágico', category: 'accessory', price: 48, requiredLevel: 4, description: 'Estrelas para grandes níveis.', accent: '#9670E8', closetCategory: 'hat', closetValue: 'wizard' },
  { id: 'shop_acc_star_glasses', label: 'Óculos Estrela', category: 'accessory', price: 30, requiredLevel: 2, description: 'Estilo alegre e divertido.', accent: '#FFD34E', closetCategory: 'glasses', closetValue: 'star' },
  { id: 'shop_acc_medal', label: 'Medalha de Honra', category: 'accessory', price: 35, requiredLevel: 3, description: 'Celebra suas conquistas.', accent: '#3978F6', closetCategory: 'neck', closetValue: 'medal' },
  // Roupas (Closet)
  { id: 'shop_out_vest', label: 'Colete Alegre', category: 'outfit', price: 28, requiredLevel: 1, description: 'Confortável em todos os cômodos.', accent: '#FF9848', closetCategory: 'outfit', closetValue: 'vest_cozy' },
  { id: 'shop_out_cape', label: 'Capa da Floresta', category: 'outfit', price: 38, requiredLevel: 2, description: 'Para explorar o bosque.', accent: '#155B52', closetCategory: 'outfit', closetValue: 'cape_forest' },
  { id: 'shop_out_poncho', label: 'Poncho do Céu', category: 'outfit', price: 36, requiredLevel: 3, description: 'Azul vibrante e leve.', accent: '#3978F6', closetCategory: 'outfit', closetValue: 'poncho_sky' },
  { id: 'shop_out_tutu', label: 'Fantasia Estrelas', category: 'outfit', price: 44, requiredLevel: 4, description: 'Para dançar com brilho.', accent: '#9670E8', closetCategory: 'outfit', closetValue: 'tutu_stars' },
  // Decorações / Papéis de parede
  { id: 'shop_dec_stars', label: 'Parede Estrelinhas', category: 'decor', price: 20, requiredLevel: 1, description: 'Fundo cintilante nos cômodos.', accent: '#FFD34E', closetCategory: 'wallpaper', closetValue: 'stars' },
  { id: 'shop_dec_leaves', label: 'Parede Folhagens', category: 'decor', price: 22, requiredLevel: 2, description: 'Clima natural alegre.', accent: '#A8D94D', closetCategory: 'wallpaper', closetValue: 'leaves' },
  { id: 'shop_dec_rainbow', label: 'Parede Arco-íris', category: 'decor', price: 32, requiredLevel: 3, description: 'Cores vivas em todo espaço.', accent: '#FF6F61', closetCategory: 'wallpaper', closetValue: 'rainbow' },
  { id: 'shop_dec_banners', label: 'Bandeirinhas Festa', category: 'decor', price: 24, requiredLevel: 2, description: 'Decoração suspensa colorida.', accent: '#21B8A8', closetCategory: 'roomDecor', closetValue: 'banners' },
  // Itens especiais (só moedas do jogo)
  { id: 'shop_sp_vitality', label: 'Tônico de Vitalidade', category: 'special', price: 26, requiredLevel: 1, description: 'Recupera energia e saúde gentilmente.', accent: '#21B8A8', specialEffect: 'vitality_elixir' },
  { id: 'shop_sp_joy', label: 'Amuleto da Alegria', category: 'special', price: 32, requiredLevel: 2, description: 'Aumenta diversão e bem-estar.', accent: '#FF9848', specialEffect: 'joy_charm' },
  { id: 'shop_sp_sparkle', label: 'Estrela de XP (+25)', category: 'special', price: 36, requiredLevel: 2, description: 'Avança a barra de crescimento.', accent: '#9670E8', specialEffect: 'sparkle_boost' },
];

export interface AchievementDef {
  id: string;
  title: string;
  description: string;
  rewardCoins: number;
  rewardXp: number;
  accent: string;
}

export const ACHIEVEMENTS_CATALOG: AchievementDef[] = [
  { id: 'first_meal', title: 'Primeiro Lanchinho', description: 'Alimente o mascote na cozinha.', rewardCoins: 10, rewardXp: 10, accent: '#FF9848' },
  { id: 'clean_shine', title: 'Cheiroso e Brilhando', description: 'Complete um banho com sabão e chuveiro.', rewardCoins: 15, rewardXp: 15, accent: '#3978F6' },
  { id: 'forest_explorer', title: 'Explorador da Floresta', description: 'Descubra os 4 itens da floresta.', rewardCoins: 25, rewardXp: 25, accent: '#A8D94D' },
  { id: 'game_starter', title: 'Mente Curiosa', description: 'Conclua 3 minijogos na sala Jogos.', rewardCoins: 20, rewardXp: 20, accent: '#21B8A8' },
  { id: 'game_master', title: 'Campeão da Ilha', description: 'Conclua 10 minijogos na sala Jogos.', rewardCoins: 45, rewardXp: 40, accent: '#9670E8' },
  { id: 'first_purchase', title: 'Primeira Compra', description: 'Adquira um item na Loja com moedas.', rewardCoins: 12, rewardXp: 12, accent: '#FFD34E' },
  { id: 'coin_saver', title: 'Cofre Cheio', description: 'Acumule 100 moedas no jogo.', rewardCoins: 20, rewardXp: 15, accent: '#FF6F61' },
  { id: 'level_three', title: 'Crescendo Feliz', description: 'Alcance o nível 3 de amizade.', rewardCoins: 30, rewardXp: 25, accent: '#155B52' },
];

export interface PetLevelInfo {
  level: number;
  xpInLevel: number;
  xpForNext: number;
  progressPct: number;
  growthScale: number;
  phaseLabel: string;
}

export function computePetLevel(totalXp: number): PetLevelInfo {
  const safeXp = Math.max(0, Math.round(totalXp));
  const step = 100;
  const level = Math.floor(safeXp / step) + 1;
  const xpInLevel = safeXp % step;
  const progressPct = Math.round((xpInLevel / step) * 100);
  const growthScale = Math.min(1.12, 0.9 + (level - 1) * 0.03);
  const phaseLabel =
    level >= 8 ? 'Companheiro Sábio' : level >= 5 ? 'Grande Explorador' : level >= 3 ? 'Aventureiro' : 'Filhote Curioso';
  return { level, xpInLevel, xpForNext: step, progressPct, growthScale, phaseLabel };
}

export function computeNextDifficulty(
  current: DifficultyLevel,
  accuracy: number
): DifficultyLevel {
  if (accuracy >= 85) {
    if (current === 'facil') return 'medio';
    if (current === 'medio') return 'desafiador';
    return 'desafiador';
  }
  if (accuracy < 55) {
    if (current === 'desafiador') return 'medio';
    if (current === 'medio') return 'facil';
    return 'facil';
  }
  return current;
}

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
  ownedShopIds: string[];
  unlockedAchievements: string[];
  coinLedger: CoinLedgerEntry[];
  careCount: number;
  bathCount: number;
  feedCount: number;
  playCount: number;
  shopPurchases: number;
  minigameStats: Record<string, MiniGameStatEntry>;
  adaptiveDifficulty: DifficultyLevel;
  therapistSettings: TherapistSettings;
  shortHistory: PetHistoryEntry[];
  minigameProgress: PetMiniGameProgress;
  soundVolume: number;
  soundMuted: boolean;
  reducedMotion: boolean;
  lastTickAt: number;
  lastInteractionAt: number;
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
    ownedShopIds: ['shop_toy_ball_big', 'shop_acc_explorer'],
    unlockedAchievements: [],
    coinLedger: [
      {
        id: `coin_init_${now}`,
        at: now,
        delta: Math.max(40, (pet.missionsCompleted || 0) * 20 + (pet.feedsCount || 0) * 5 + 40),
        reason: 'Moedas iniciais da ilha',
      },
    ],
    careCount: 0,
    bathCount: 0,
    feedCount: pet.feedsCount || 0,
    playCount: 0,
    shopPurchases: 0,
    minigameStats: {},
    adaptiveDifficulty: 'facil',
    therapistSettings: { ...DEFAULT_THERAPIST_SETTINGS },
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
    lastInteractionAt: now,
    lastMealAt: 0,
    mealsSinceToilet: 0,
  };
  return state;
}

const STORAGE_PREFIX = 'saluve_pet_world_v2_';
const DIRTY_PREFIX = 'saluve_pet_world_dirty_v2_';

const ALLOWED_ROOMS = new Set<WorldRoomId>([
  'living',
  'kitchen',
  'bathroom',
  'bedroom',
  'health',
  'closet',
  'forest',
  'gameroom',
  'shop',
]);

const ALLOWED_MOODS = new Set<PetEmotionMood>([
  'happy',
  'curious',
  'affectionate',
  'surprised',
  'calm',
  'sleepy',
  'sad',
  'frustrated',
  'excited',
  'scared',
  'hungry',
  'dirty',
  'sick',
  'playful',
]);

const ALLOWED_CONDITIONS = new Set<HealthConditionId>(['cold', 'sneeze', 'tired', 'tummy']);

function sanitizeRoom(room: unknown): WorldRoomId {
  return typeof room === 'string' && ALLOWED_ROOMS.has(room as WorldRoomId)
    ? (room as WorldRoomId)
    : 'living';
}

function sanitizeMood(mood: unknown): PetEmotionMood {
  return typeof mood === 'string' && ALLOWED_MOODS.has(mood as PetEmotionMood)
    ? (mood as PetEmotionMood)
    : 'happy';
}

function sanitizeCondition(cond: unknown): HealthConditionId | null {
  return typeof cond === 'string' && ALLOWED_CONDITIONS.has(cond as HealthConditionId)
    ? (cond as HealthConditionId)
    : null;
}

function sanitizeDifficulty(d: unknown): DifficultyLevel {
  return d === 'medio' || d === 'desafiador' ? d : 'facil';
}

function clampEpoch(val: unknown, fallback = 0): number {
  const n = Number(val);
  if (!Number.isFinite(n) || n < 0) return fallback;
  return Math.min(9999999999999, Math.round(n));
}

function clampInt(val: unknown, min: number, max: number): number {
  const n = Number(val);
  if (!Number.isFinite(n)) return min;
  return Math.max(min, Math.min(max, Math.round(n)));
}

function sanitizeStrList(val: unknown, maxLen: number, maxItemLen = 80): string[] {
  if (!Array.isArray(val)) return [];
  const out: string[] = [];
  const seen = new Set<string>();
  for (const item of val) {
    if (typeof item !== 'string') continue;
    const s = item.trim().slice(0, maxItemLen);
    if (!s || seen.has(s)) continue;
    seen.add(s);
    out.push(s);
    if (out.length >= maxLen) break;
  }
  return out;
}

function sanitizeMinigameStats(val: unknown): Record<string, MiniGameStatEntry> {
  const out: Record<string, MiniGameStatEntry> = {};
  if (!val || typeof val !== 'object') return out;
  const entries = Object.entries(val as Record<string, unknown>).slice(0, 20);
  for (const [key, raw] of entries) {
    const safeKey = key.trim().slice(0, 40);
    if (!safeKey || !raw || typeof raw !== 'object') continue;
    const r = raw as Partial<MiniGameStatEntry>;
    out[safeKey] = {
      wins: clampInt(r.wins ?? 0, 0, 1000000),
      attempts: clampInt(r.attempts ?? 0, 0, 1000000),
      accuracyAvg: clampInt(r.accuracyAvg ?? 0, 0, 100),
    };
  }
  return out;
}

function normalizeCoinLedger(arr: unknown): CoinLedgerEntry[] {
  if (!Array.isArray(arr)) return [];
  const out: CoinLedgerEntry[] = [];
  for (const raw of arr) {
    if (!raw || typeof raw !== 'object') continue;
    const e = raw as Partial<CoinLedgerEntry>;
    const id = typeof e.id === 'string' && e.id.trim() ? e.id.trim().slice(0, 80) : `c_${Date.now()}`;
    out.push({
      id,
      at: clampEpoch(e.at, Date.now()),
      delta: clampInt(e.delta ?? 0, -100000, 100000),
      reason: typeof e.reason === 'string' ? e.reason.trim().slice(0, 120) : 'Atividade',
    });
    if (out.length >= 25) break;
  }
  return out;
}

function normalizeShortHistory(arr: unknown): PetHistoryEntry[] {
  if (!Array.isArray(arr)) return [];
  const out: PetHistoryEntry[] = [];
  for (const raw of arr) {
    if (!raw || typeof raw !== 'object') continue;
    const e = raw as Partial<PetHistoryEntry>;
    const id = typeof e.id === 'string' && e.id.trim() ? e.id.trim().slice(0, 80) : `h_${Date.now()}`;
    out.push({
      id,
      at: clampEpoch(e.at, Date.now()),
      room: sanitizeRoom(e.room),
      text: typeof e.text === 'string' ? e.text.trim().slice(0, 140) : '',
    });
    if (out.length >= 15) break;
  }
  return out;
}

export function hasLocalPetWorldCache(patientId: string): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.localStorage.getItem(`${STORAGE_PREFIX}${patientId}`) !== null;
  } catch {
    return false;
  }
}

export function isPetWorldDirty(patientId: string): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.localStorage.getItem(`${DIRTY_PREFIX}${patientId}`) === '1';
  } catch {
    return false;
  }
}

export function setPetWorldDirty(patientId: string, dirty: boolean): void {
  if (typeof window === 'undefined') return;
  try {
    if (dirty) {
      window.localStorage.setItem(`${DIRTY_PREFIX}${patientId}`, '1');
    } else {
      window.localStorage.removeItem(`${DIRTY_PREFIX}${patientId}`);
    }
  } catch {
    // ignore storage errors
  }
}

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
      mood: sanitizeMood(parsed.mood),
      room: sanitizeRoom(parsed.room),
      action: parsed.isSleeping ? 'sleep' : 'idle',
      actionEndsAt: 0,
      queuedAction: null,
      condition: sanitizeCondition(parsed.condition),
      outfit: {
        ...DEFAULT_CLOSET_OUTFIT,
        ...(parsed.outfit || {}),
      },
      discoveredForest: sanitizeStrList(parsed.discoveredForest, 8, 32) as ForestItemId[],
      voiceReplyEnabled: Boolean(parsed.voiceReplyEnabled),
      ownedShopIds: Array.isArray(parsed.ownedShopIds)
        ? sanitizeStrList(parsed.ownedShopIds, 80, 64)
        : fallback.ownedShopIds,
      unlockedAchievements: sanitizeStrList(parsed.unlockedAchievements, 40, 64),
      coinLedger: Array.isArray(parsed.coinLedger)
        ? normalizeCoinLedger(parsed.coinLedger)
        : fallback.coinLedger,
      careCount: clampInt(parsed.careCount ?? 0, 0, 1000000),
      bathCount: clampInt(parsed.bathCount ?? 0, 0, 1000000),
      feedCount: clampInt(parsed.feedCount ?? 0, 0, 1000000),
      playCount: clampInt(parsed.playCount ?? 0, 0, 1000000),
      shopPurchases: clampInt(parsed.shopPurchases ?? 0, 0, 1000000),
      minigameStats: sanitizeMinigameStats(parsed.minigameStats),
      adaptiveDifficulty: sanitizeDifficulty(parsed.adaptiveDifficulty),
      therapistSettings: {
        ...DEFAULT_THERAPIST_SETTINGS,
        ...(parsed.therapistSettings || {}),
      },
      shortHistory: Array.isArray(parsed.shortHistory)
        ? normalizeShortHistory(parsed.shortHistory)
        : fallback.shortHistory,
      minigameProgress: {
        ...fallback.minigameProgress,
        ...(parsed.minigameProgress || {}),
      },
      poopSpot: parsed.poopSpot
        ? { x: clamp(parsed.poopSpot.x, 0, 100), y: clamp(parsed.poopSpot.y, 0, 100) }
        : fallback.poopSpot,
      lastTickAt: clampEpoch(parsed.lastTickAt, Date.now()),
      lastInteractionAt: clampEpoch(parsed.lastInteractionAt, Date.now()),
      lastMealAt: clampEpoch(parsed.lastMealAt, 0),
      mealsSinceToilet: clampInt(parsed.mealsSinceToilet ?? 0, 0, 1000),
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

export function extractPetWorldFirestorePayload(
  state: PetWorldState,
  opts?: { accessory?: string; decoration?: string }
): SaluvePetWorldPayload {
  const safeNeeds = {
    hunger: clampInt(state.needs.hunger, 0, 100),
    hygiene: clampInt(state.needs.hygiene, 0, 100),
    health: clampInt(state.needs.health, 0, 100),
    energy: clampInt(state.needs.energy, 0, 100),
    fun: clampInt(state.needs.fun, 0, 100),
    wellbeing: clampInt(state.needs.wellbeing, 0, 100),
    bladder: clampInt(state.needs.bladder, 0, 100),
  };
  const safeOutfit = {
    hat: String(state.outfit.hat || 'none').trim().slice(0, 32) || 'none',
    glasses: String(state.outfit.glasses || 'none').trim().slice(0, 32) || 'none',
    neck: String(state.outfit.neck || 'none').trim().slice(0, 32) || 'none',
    outfit: String(state.outfit.outfit || 'none').trim().slice(0, 32) || 'none',
    shoes: String(state.outfit.shoes || 'none').trim().slice(0, 32) || 'none',
    wallpaper: String(state.outfit.wallpaper || 'default').trim().slice(0, 32) || 'default',
    roomDecor: String(state.outfit.roomDecor || 'none').trim().slice(0, 32) || 'none',
  };
  const safeDiff = sanitizeDifficulty(state.adaptiveDifficulty);
  const safeManualDiff = sanitizeDifficulty(state.therapistSettings.manualDifficulty);
  const safeDiffMode =
    state.therapistSettings.difficultyMode === 'auto'
      ? 'auto'
      : sanitizeDifficulty(state.therapistSettings.difficultyMode);
  const safeVol = Number.isFinite(state.soundVolume)
    ? Math.round(Math.max(0, Math.min(1, state.soundVolume)) * 100) / 100
    : 0.6;

  const payload: SaluvePetWorldPayload = {
    careStats: {
      feeding: safeNeeds.hunger,
      hygiene: safeNeeds.hygiene,
      rest: safeNeeds.energy,
      fun: safeNeeds.fun,
    },
    worldVersion: 2,
    needs: safeNeeds,
    mood: sanitizeMood(state.mood),
    currentRoom: sanitizeRoom(state.room),
    coins: clampInt(state.coins, 0, 10000000),
    xpBonus: clampInt(state.xpBonus, 0, 1000000),
    poopPresent: Boolean(state.poopPresent),
    poopSpot: {
      x: clampInt(state.poopSpot?.x ?? 66, 0, 100),
      y: clampInt(state.poopSpot?.y ?? 74, 0, 100),
    },
    condition: sanitizeCondition(state.condition),
    conditionRecovery: clampInt(state.conditionRecovery, 0, 100),
    lightOn: Boolean(state.lightOn),
    pillowPlaced: Boolean(state.pillowPlaced),
    blanketOn: Boolean(state.blanketOn),
    isSleeping: Boolean(state.isSleeping),
    soapCoverage: clampInt(state.soapCoverage, 0, 100),
    rinseCoverage: clampInt(state.rinseCoverage, 0, 100),
    outfit: safeOutfit,
    roomTheme: String(opts?.decoration || safeOutfit.wallpaper || 'default').trim().slice(0, 40) || 'default',
    discoveredForest: sanitizeStrList(state.discoveredForest, 8, 32),
    voiceReplyEnabled: Boolean(state.voiceReplyEnabled),
    soundVolume: safeVol,
    soundMuted: Boolean(state.soundMuted),
    reducedMotion: Boolean(state.reducedMotion),
    ownedShopIds: sanitizeStrList(state.ownedShopIds, 80, 64),
    unlockedAchievements: sanitizeStrList(state.unlockedAchievements, 40, 64),
    coinLedger: normalizeCoinLedger(state.coinLedger),
    careCount: clampInt(state.careCount, 0, 1000000),
    bathCount: clampInt(state.bathCount, 0, 1000000),
    feedCount: clampInt(state.feedCount, 0, 1000000),
    playCount: clampInt(state.playCount, 0, 1000000),
    shopPurchases: clampInt(state.shopPurchases, 0, 1000000),
    minigameStats: sanitizeMinigameStats(state.minigameStats),
    adaptiveDifficulty: safeDiff,
    therapistSettings: {
      reduceSounds: Boolean(state.therapistSettings.reduceSounds),
      reduceAnimations: Boolean(state.therapistSettings.reduceAnimations),
      lowStimulus: Boolean(state.therapistSettings.lowStimulus),
      shortInstructions: Boolean(state.therapistSettings.shortInstructions),
      difficultyMode: safeDiffMode,
      manualDifficulty: safeManualDiff,
    },
    shortHistory: normalizeShortHistory(state.shortHistory),
    minigameProgress: {
      starsBest: clampInt(state.minigameProgress.starsBest, 0, 1000000),
      starsWins: clampInt(state.minigameProgress.starsWins, 0, 1000000),
      memoryWins: clampInt(state.minigameProgress.memoryWins, 0, 1000000),
      languagesWins: clampInt(state.minigameProgress.languagesWins, 0, 1000000),
      totalPlayed: clampInt(state.minigameProgress.totalPlayed, 0, 1000000),
    },
    lastTickAt: clampEpoch(state.lastTickAt, Date.now()),
    lastInteractionAt: clampEpoch(state.lastInteractionAt, Date.now()),
    lastMealAt: clampEpoch(state.lastMealAt, 0),
    mealsSinceToilet: clampInt(state.mealsSinceToilet, 0, 1000),
  };

  if (typeof opts?.accessory === 'string') {
    payload.accessory = opts.accessory.split('|m:')[0].trim().slice(0, 40) || 'none';
  }
  if (typeof opts?.decoration === 'string') {
    payload.decoration = opts.decoration.trim().slice(0, 40) || 'meadow';
  }
  return payload;
}

export function buildWorldSyncSignature(patientId: string, state: PetWorldState): string {
  const p = extractPetWorldFirestorePayload(state);
  return JSON.stringify({
    id: patientId,
    n: p.needs,
    m: p.mood,
    r: p.currentRoom,
    c: p.coins,
    x: p.xpBonus,
    pp: p.poopPresent,
    ps: p.poopSpot,
    cd: p.condition,
    cr: p.conditionRecovery,
    lo: p.lightOn,
    pl: p.pillowPlaced,
    bl: p.blanketOn,
    sl: p.isSleeping,
    sc: p.soapCoverage,
    rc: p.rinseCoverage,
    o: p.outfit,
    df: p.discoveredForest,
    vr: p.voiceReplyEnabled,
    sv: Math.round(p.soundVolume * 100),
    sm: p.soundMuted,
    rm: p.reducedMotion,
    os: p.ownedShopIds,
    ua: p.unlockedAchievements,
    cl0: p.coinLedger[0]?.id || '',
    cll: p.coinLedger.length,
    cc: p.careCount,
    bc: p.bathCount,
    fc: p.feedCount,
    pc: p.playCount,
    sp: p.shopPurchases,
    ms: p.minigameStats,
    ad: p.adaptiveDifficulty,
    ts: p.therapistSettings,
    sh0: p.shortHistory[0]?.id || '',
    shl: p.shortHistory.length,
    mp: p.minigameProgress,
    lm: p.lastMealAt,
    mt: p.mealsSinceToilet,
  });
}

export function deserializePetWorldFromPetDoc(pet: SaluvePet): PetWorldState | null {
  if (pet.worldVersion !== 2 && !pet.needs) return null;
  const fallback = createDefaultPetWorldState(pet);
  const rawNeeds = pet.needs;
  const mergedNeeds: Omit<PetNeeds, 'wellbeing'> = {
    hunger: clamp(rawNeeds?.hunger ?? pet.careStats?.feeding ?? fallback.needs.hunger, 18, 100),
    hygiene: clamp(rawNeeds?.hygiene ?? pet.careStats?.hygiene ?? fallback.needs.hygiene, 22, 100),
    health: clamp(rawNeeds?.health ?? fallback.needs.health, 35, 100),
    energy: clamp(rawNeeds?.energy ?? pet.careStats?.rest ?? fallback.needs.energy, 20, 100),
    fun: clamp(rawNeeds?.fun ?? pet.careStats?.fun ?? fallback.needs.fun, 20, 100),
    bladder: clamp(rawNeeds?.bladder ?? fallback.needs.bladder, 0, 100),
  };
  const remote: PetWorldState = {
    ...fallback,
    version: 2,
    needs: {
      ...mergedNeeds,
      wellbeing: computeWellbeing(mergedNeeds),
    },
    mood: sanitizeMood(pet.mood),
    room: sanitizeRoom(pet.currentRoom),
    action: pet.isSleeping ? 'sleep' : 'idle',
    actionEndsAt: 0,
    queuedAction: null,
    coins: clampInt(pet.coins ?? fallback.coins, 0, 10000000),
    xpBonus: clampInt(pet.xpBonus ?? 0, 0, 1000000),
    poopPresent: Boolean(pet.poopPresent),
    poopSpot: pet.poopSpot
      ? { x: clamp(pet.poopSpot.x, 0, 100), y: clamp(pet.poopSpot.y, 0, 100) }
      : fallback.poopSpot,
    condition: sanitizeCondition(pet.condition),
    conditionRecovery: clampInt(pet.conditionRecovery ?? 0, 0, 100),
    lightOn: pet.lightOn !== undefined ? Boolean(pet.lightOn) : true,
    pillowPlaced: pet.pillowPlaced !== undefined ? Boolean(pet.pillowPlaced) : true,
    blanketOn: Boolean(pet.blanketOn),
    isSleeping: Boolean(pet.isSleeping),
    soapCoverage: clampInt(pet.soapCoverage ?? 0, 0, 100),
    rinseCoverage: clampInt(pet.rinseCoverage ?? 0, 0, 100),
    outfit: {
      ...DEFAULT_CLOSET_OUTFIT,
      ...(pet.outfit ? (pet.outfit as Partial<ClosetOutfit>) : {}),
    },
    discoveredForest: sanitizeStrList(pet.discoveredForest, 8, 32) as ForestItemId[],
    voiceReplyEnabled: Boolean(pet.voiceReplyEnabled),
    ownedShopIds: Array.isArray(pet.ownedShopIds)
      ? sanitizeStrList(pet.ownedShopIds, 80, 64)
      : fallback.ownedShopIds,
    unlockedAchievements: sanitizeStrList(pet.unlockedAchievements, 40, 64),
    coinLedger: Array.isArray(pet.coinLedger)
      ? normalizeCoinLedger(pet.coinLedger)
      : fallback.coinLedger,
    careCount: clampInt(pet.careCount ?? 0, 0, 1000000),
    bathCount: clampInt(pet.bathCount ?? 0, 0, 1000000),
    feedCount: clampInt(pet.feedCount ?? pet.feedsCount ?? 0, 0, 1000000),
    playCount: clampInt(pet.playCount ?? 0, 0, 1000000),
    shopPurchases: clampInt(pet.shopPurchases ?? 0, 0, 1000000),
    minigameStats: sanitizeMinigameStats(pet.minigameStats),
    adaptiveDifficulty: sanitizeDifficulty(pet.adaptiveDifficulty),
    therapistSettings: {
      ...DEFAULT_THERAPIST_SETTINGS,
      ...(pet.therapistSettings || {}),
    },
    shortHistory: Array.isArray(pet.shortHistory)
      ? normalizeShortHistory(pet.shortHistory)
      : fallback.shortHistory,
    minigameProgress: {
      ...fallback.minigameProgress,
      ...(pet.minigameProgress || {}),
    },
    soundVolume: typeof pet.soundVolume === 'number' ? Math.max(0, Math.min(1, pet.soundVolume)) : 0.6,
    soundMuted: Boolean(pet.soundMuted),
    reducedMotion: Boolean(pet.reducedMotion),
    lastTickAt: clampEpoch(pet.lastTickAt, Date.now()),
    lastInteractionAt: clampEpoch(pet.lastInteractionAt, Date.now()),
    lastMealAt: clampEpoch(pet.lastMealAt, 0),
    mealsSinceToilet: clampInt(pet.mealsSinceToilet ?? 0, 0, 1000),
  };
  return applyElapsedTime(remote, Date.now());
}

function unionLists(a: string[], b: string[], maxLen: number): string[] {
  return sanitizeStrList([...a, ...b], maxLen, 64);
}

function mergeMinigameStats(
  a: Record<string, MiniGameStatEntry>,
  b: Record<string, MiniGameStatEntry>
): Record<string, MiniGameStatEntry> {
  const keys = Array.from(new Set([...Object.keys(a), ...Object.keys(b)])).slice(0, 20);
  const out: Record<string, MiniGameStatEntry> = {};
  for (const k of keys) {
    const ea = a[k];
    const eb = b[k];
    if (ea && eb) {
      out[k] = {
        wins: Math.max(ea.wins, eb.wins),
        attempts: Math.max(ea.attempts, eb.attempts),
        accuracyAvg: eb.attempts >= ea.attempts ? eb.accuracyAvg : ea.accuracyAvg,
      };
    } else if (ea || eb) {
      out[k] = ea || eb;
    }
  }
  return out;
}

function mergeLedgers(primary: CoinLedgerEntry[], secondary: CoinLedgerEntry[]): CoinLedgerEntry[] {
  const seen = new Set<string>();
  const combined: CoinLedgerEntry[] = [];
  for (const e of [...primary, ...secondary]) {
    if (seen.has(e.id)) continue;
    seen.add(e.id);
    combined.push(e);
  }
  return combined.sort((x, y) => y.at - x.at).slice(0, 25);
}

function mergeHistory(primary: PetHistoryEntry[], secondary: PetHistoryEntry[]): PetHistoryEntry[] {
  const seen = new Set<string>();
  const combined: PetHistoryEntry[] = [];
  for (const e of [...primary, ...secondary]) {
    if (seen.has(e.id)) continue;
    seen.add(e.id);
    combined.push(e);
  }
  return combined.sort((x, y) => y.at - x.at).slice(0, 15);
}

/**
 * Reconcilia estado remoto (Firestore = fonte principal) e cache local.
 * - Sem edição local pendente e remoto >= local: Firestore vence.
 * - Sem remoto (primeira migração) ou local mais recente / offline: sobe mescla segura.
 * - Progresso (itens, conquistas, descobertas, xpBonus, contadores, minijogos) nunca regride.
 */
export function mergePetWorldStates(
  remote: PetWorldState | null,
  local: PetWorldState | null,
  hasPendingOfflineEdits: boolean,
  pet: SaluvePet
): { state: PetWorldState; shouldUpload: boolean } {
  if (!remote && !local) {
    return { state: createDefaultPetWorldState(pet), shouldUpload: true };
  }
  if (!remote && local) {
    return { state: local, shouldUpload: true };
  }
  if (remote && !local) {
    return { state: remote, shouldUpload: false };
  }

  const r = remote!;
  const l = local!;
  const localWins = hasPendingOfflineEdits || l.lastInteractionAt > r.lastInteractionAt;
  const base = localWins ? l : r;
  const other = localWins ? r : l;

  const ownedShopIds = unionLists(base.ownedShopIds, other.ownedShopIds, 80);
  const unlockedAchievements = unionLists(base.unlockedAchievements, other.unlockedAchievements, 40);
  const discoveredForest = unionLists(base.discoveredForest, other.discoveredForest, 8) as ForestItemId[];
  const xpBonus = Math.max(r.xpBonus, l.xpBonus);
  const careCount = Math.max(r.careCount, l.careCount);
  const bathCount = Math.max(r.bathCount, l.bathCount);
  const feedCount = Math.max(r.feedCount, l.feedCount);
  const playCount = Math.max(r.playCount, l.playCount);
  const shopPurchases = Math.max(r.shopPurchases, l.shopPurchases);
  const minigameStats = mergeMinigameStats(r.minigameStats, l.minigameStats);
  const minigameProgress: PetMiniGameProgress = {
    starsBest: Math.max(r.minigameProgress.starsBest, l.minigameProgress.starsBest),
    starsWins: Math.max(r.minigameProgress.starsWins, l.minigameProgress.starsWins),
    memoryWins: Math.max(r.minigameProgress.memoryWins, l.minigameProgress.memoryWins),
    languagesWins: Math.max(r.minigameProgress.languagesWins, l.minigameProgress.languagesWins),
    totalPlayed: Math.max(r.minigameProgress.totalPlayed, l.minigameProgress.totalPlayed),
  };

  // Moedas nunca regridem em migração inicial ou quando local tem progresso offline mais recente
  const coins = localWins ? Math.max(l.coins, 0) : r.coins;

  const merged: PetWorldState = {
    ...base,
    coins,
    xpBonus,
    ownedShopIds,
    unlockedAchievements,
    discoveredForest,
    careCount,
    bathCount,
    feedCount,
    playCount,
    shopPurchases,
    minigameStats,
    minigameProgress,
    coinLedger: mergeLedgers(base.coinLedger, other.coinLedger),
    shortHistory: mergeHistory(base.shortHistory, other.shortHistory),
  };

  const remoteGrew =
    ownedShopIds.length > r.ownedShopIds.length ||
    unlockedAchievements.length > r.unlockedAchievements.length ||
    discoveredForest.length > r.discoveredForest.length ||
    xpBonus > r.xpBonus ||
    careCount > r.careCount ||
    bathCount > r.bathCount ||
    feedCount > r.feedCount ||
    playCount > r.playCount ||
    shopPurchases > r.shopPurchases ||
    minigameProgress.totalPlayed > r.minigameProgress.totalPlayed ||
    minigameProgress.starsBest > r.minigameProgress.starsBest;

  return { state: merged, shouldUpload: localWins || remoteGrew };
}
