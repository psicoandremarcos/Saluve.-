import type { ArticulatedAction } from '../components/mascots/rigManifests';
import type { FoodKey } from '../types/saluve';
import type { PetWorldConfig } from './petWorldTypes';

export type FoxRoomId = 'bedroom' | 'kitchen' | 'bathroom' | 'playroom' | 'closet' | 'habitat';
export type HabitatZoneId = 'den' | 'feeding' | 'trail' | 'garden' | 'bath' | 'stream' | 'play';

export type FoxToyId = 'ball' | 'leaf' | 'stick' | 'bubbles';
export type FoxBedId = 'leaf_mat' | 'blue_cushion' | 'sun_blanket' | 'star_canopy';
export type FoxGardenDecorId = 'wildflowers' | 'mushroom_ring' | 'paper_lanterns' | 'wind_chimes';
export type FoxRoomDecorId = 'classic' | 'stars' | 'leaves' | 'sunset';
export type FoxRugStyleId = 'cream' | 'mint' | 'sky' | 'sun';

export interface FoxCareStats {
  feeding: number; // 55..100 (non-punitive floor!)
  hygiene: number; // 55..100
  rest: number; // 55..100
  fun: number; // 55..100
}

export interface FoxRoomDef {
  id: FoxRoomId;
  label: string;
  shortLabel: string;
  description: string;
  image: string;
  accent: string;
  /** Exact floor/rug contact X (%) where the Fox's paws anchor */
  foxDefaultX: number;
  /** Exact floor/rug contact Y (%) where the bottom of the front paws rests */
  foxDefaultY: number;
  /** Relative puppet box height as % of the 16:9 room container height */
  foxHeightPct: number;
  foxScale: number;
}

export const FOX_ROOMS: FoxRoomDef[] = [
  {
    id: 'playroom',
    label: 'Sala de brincadeiras',
    shortLabel: 'Brincar',
    description: 'Brinquedos interativos, minijogos leves e desafios educativos.',
    image: '/src/assets/images/fox_room_playroom_1798027919456.jpg',
    accent: '#1F8A5B',
    foxDefaultX: 52,
    foxDefaultY: 83,
    foxHeightPct: 50,
    foxScale: 1,
  },
  {
    id: 'kitchen',
    label: 'Cozinha e alimentação',
    shortLabel: 'Cozinha',
    description: 'Arraste frutas e sementes até a boca da Raposa ou dê água fresca.',
    image: '/src/assets/images/fox_room_kitchen_1798027917807.jpg',
    accent: '#DC6819',
    foxDefaultX: 48,
    foxDefaultY: 85,
    foxHeightPct: 50,
    foxScale: 1,
  },
  {
    id: 'bathroom',
    label: 'Banheiro',
    shortLabel: 'Banho',
    description: 'Chuveiro, espuma, enxágue, toalha e sacudida gostosa.',
    image: '/src/assets/images/fox_room_bathroom_1798027919984.jpg',
    accent: '#0B74B8',
    foxDefaultX: 51,
    foxDefaultY: 87,
    foxHeightPct: 50,
    foxScale: 1,
  },
  {
    id: 'bedroom',
    label: 'Quarto aconchegante',
    shortLabel: 'Quarto',
    description: 'Cama macia, luminária interativa, soneca tranquila e despertar suave.',
    image: '/src/assets/images/fox_room_bedroom_1798027917439.jpg',
    accent: '#6366F1',
    foxDefaultX: 60,
    foxDefaultY: 86,
    foxHeightPct: 49,
    foxScale: 1,
  },
  {
    id: 'closet',
    label: 'Closet e estilo',
    shortLabel: 'Closet',
    description: 'Roupas, lenços, chapéus, caminhas e decoração dos ambientes.',
    image: '/src/assets/images/fox_room_closet_1798027919105.jpg',
    accent: '#C98500',
    foxDefaultX: 53,
    foxDefaultY: 87,
    foxHeightPct: 50,
    foxScale: 1,
  },
  {
    id: 'habitat',
    label: 'Habitat na floresta',
    shortLabel: 'Floresta',
    description: 'Clareira com trilha, jardim, riacho cristalino e descobertas.',
    image: '/src/assets/images/fox_habitat_clearing_1798027382362.jpg',
    accent: '#166534',
    foxDefaultX: 52,
    foxDefaultY: 74,
    foxHeightPct: 40,
    foxScale: 1,
  },
];

export const FOOD_REACTIONS: Record<
  FoodKey,
  { action: ArticulatedAction; speech: string; feedingBoost: number; funBoost: number }
> = {
  apple: {
    action: 'celebrate',
    speech: 'Crec crec! Que maçã fresquinha e crocante!',
    feedingBoost: 18,
    funBoost: 6,
  },
  banana: {
    action: 'tail_wag',
    speech: 'Mmm! Banana dourada me deu muita energia!',
    feedingBoost: 16,
    funBoost: 7,
  },
  strawberry: {
    action: 'pet',
    speech: 'Adorei! Morango docinho é o meu favorito!',
    feedingBoost: 17,
    funBoost: 10,
  },
  carrot: {
    action: 'sniff',
    speech: 'Nhac! Cenoura crocante faz as orelhas dançarem!',
    feedingBoost: 16,
    funBoost: 6,
  },
  melon: {
    action: 'jump',
    speech: 'Que refrescante! Melão da ilha me fez pular de alegria!',
    feedingBoost: 20,
    funBoost: 8,
  },
  seed: {
    action: 'curious',
    speech: 'Uau, sementes mágicas! Fiquei cheia de curiosidade!',
    feedingBoost: 14,
    funBoost: 12,
  },
};

export const FOX_ROOM_DECORS: {
  id: FoxRoomDecorId;
  label: string;
  overlayClass: string;
  minMissions?: number;
  minFeeds?: number;
}[] = [
  { id: 'classic', label: 'Aquarela clássica', overlayClass: 'from-transparent via-transparent to-transparent' },
  { id: 'leaves', label: 'Brisa da mata', overlayClass: 'from-[#DCFCE7]/20 via-transparent to-[#BBF7D0]/18', minFeeds: 1 },
  { id: 'sunset', label: 'Tarde dourada', overlayClass: 'from-[#FDE68A]/22 via-transparent to-[#FDBA74]/22', minMissions: 1 },
  { id: 'stars', label: 'Noite estrelada', overlayClass: 'from-[#1E293B]/28 via-[#312E81]/18 to-[#1E293B]/28', minMissions: 2 },
];

export const FOX_RUG_STYLES: {
  id: FoxRugStyleId;
  label: string;
  color: string;
  border: string;
}[] = [
  { id: 'cream', label: 'Creme natural', color: '#FEF9EE', border: '#E8D6B5' },
  { id: 'mint', label: 'Menta suave', color: '#DCFCE7', border: '#86EFAC' },
  { id: 'sky', label: 'Céu sereno', color: '#E0F2FE', border: '#7DD3FC' },
  { id: 'sun', label: 'Raio de sol', color: '#FEF3C7', border: '#FCD34D' },
];

export const CARE_FLOOR = 55;

export function applyCareBoost(
  care: FoxCareStats,
  patch: Partial<FoxCareStats>
): FoxCareStats {
  const clamp = (val: number) => Math.max(CARE_FLOOR, Math.min(100, Math.round(val)));
  return {
    feeding: clamp(care.feeding + (patch.feeding ?? 0)),
    hygiene: clamp(care.hygiene + (patch.hygiene ?? 0)),
    rest: clamp(care.rest + (patch.rest ?? 0)),
    fun: clamp(care.fun + (patch.fun ?? 0)),
  };
}

export function getWellbeingScore(care: FoxCareStats): number {
  return Math.max(
    CARE_FLOOR,
    Math.min(100, Math.round((care.feeding + care.hygiene + care.rest + care.fun) / 4))
  );
}

export function getCareStatusLabel(value: number): string {
  if (value >= 90) return 'Radiante';
  if (value >= 78) return 'Ótimo';
  if (value >= 65) return 'Tranquilo';
  return 'Pronto para cuidar';
}

export interface HabitatZoneDef {
  id: HabitatZoneId;
  label: string;
  shortLabel: string;
  description: string;
  /** Center of clickable hotspot in % of habitat image */
  hotspotX: number;
  hotspotY: number;
  /** Where the Fox stands/sits when visiting this zone (%) */
  foxX: number;
  foxY: number;
  foxScale: number;
  facing: 'left' | 'right';
  defaultAction: ArticulatedAction;
  speech: string[];
}

export const FOX_HABITAT_IMAGE = '/src/assets/images/fox_habitat_clearing_1798027382362.jpg';

/**
 * Coordenadas calibradas diretamente sobre `/src/assets/images/fox_habitat_clearing_1798027382362.jpg`
 */
export const FOX_HABITAT_ZONES: HabitatZoneDef[] = [
  {
    id: 'den',
    label: 'Toca aconchegante',
    shortLabel: 'Toca',
    description: 'Um abrigo quentinho para descansar e tirar um cochilo tranquilo.',
    hotspotX: 18,
    hotspotY: 57,
    foxX: 20,
    foxY: 69,
    foxScale: 0.88,
    facing: 'right',
    defaultAction: 'sleep',
    speech: [
      'A toca está tão quentinha… hora de descansar.',
      'ZzZ… sonhando com trilhas e borboletas.',
    ],
  },
  {
    id: 'feeding',
    label: 'Cantinho de alimentação',
    shortLabel: 'Comida',
    description: 'Toco de madeira com tigelinha azul para oferecer frutas e sementes.',
    hotspotX: 38,
    hotspotY: 48,
    foxX: 43,
    foxY: 71,
    foxScale: 0.92,
    facing: 'left',
    defaultAction: 'sniff',
    speech: [
      'Hmm… será que tem um lanchinho gostoso hoje?',
      'Adoro comer frutinhas depois das missões!',
    ],
  },
  {
    id: 'garden',
    label: 'Jardim e natureza',
    shortLabel: 'Jardim',
    description: 'Flores, arbustos, cogumelos coloridos e borboletas para descobrir.',
    hotspotX: 67,
    hotspotY: 43,
    foxX: 59,
    foxY: 60,
    foxScale: 0.8,
    facing: 'right',
    defaultAction: 'curious',
    speech: [
      'Olha uma borboleta pousando nas flores!',
      'Que cheirinho bom de lavanda e margarida!',
      'Encontrei um cogumelo amarelo brilhando perto do musgo!',
    ],
  },
  {
    id: 'trail',
    label: 'Trilha de terra',
    shortLabel: 'Trilha',
    description: 'Caminho ensolarado para caminhar, correr e farejar pistas.',
    hotspotX: 52,
    hotspotY: 67,
    foxX: 52,
    foxY: 74,
    foxScale: 1,
    facing: 'right',
    defaultAction: 'walk',
    speech: [
      'Adoro passear pela trilha ensolarada!',
      'Toque em qualquer ponto da trilha para eu caminhar até lá!',
    ],
  },
  {
    id: 'play',
    label: 'Área de brincadeiras',
    shortLabel: 'Brincar',
    description: 'Caixa de brinquedos no gramado para bola, folha, graveto e bolhas.',
    hotspotX: 44,
    hotspotY: 85,
    foxX: 54,
    foxY: 82,
    foxScale: 1.02,
    facing: 'right',
    defaultAction: 'play',
    speech: [
      'Oba! Vamos escolher um brinquedo na caixa!',
      'Pula, corre e pega! Que divertido!',
    ],
  },
  {
    id: 'bath',
    label: 'Espaço de banho',
    shortLabel: 'Banho',
    description: 'Bacia de madeira com água morna para molhar, ensaboar, enxaguar e secar.',
    hotspotX: 75,
    hotspotY: 58,
    foxX: 69,
    foxY: 69,
    foxScale: 0.88,
    facing: 'right',
    defaultAction: 'bath',
    speech: [
      'Hora do banho! Primeiro vamos molhar a pelagem.',
      'Espuma fofinha e cheirosa na bacia de madeira!',
    ],
  },
  {
    id: 'stream',
    label: 'Riacho cristalino',
    shortLabel: 'Riacho',
    description: 'Água em movimento e pedras para refrescar as patas e brincar.',
    hotspotX: 89,
    hotspotY: 75,
    foxX: 81,
    foxY: 77,
    foxScale: 0.94,
    facing: 'right',
    defaultAction: 'splash',
    speech: [
      'Tchibum! Que água fresquinha no riacho!',
      'Adoro ver as ondinhas correndo pelas pedras!',
    ],
  },
];

export interface UnlockableItem<T extends string> {
  id: T;
  label: string;
  description: string;
  /** Minimum missions or stage to unlock (0 = available from start) */
  minStage?: number;
  minMissions?: number;
  minFeeds?: number;
  accent: string;
}

export const FOX_TOYS: UnlockableItem<FoxToyId>[] = [
  {
    id: 'ball',
    label: 'Bolinha solar',
    description: 'Salta pelo gramado quando você toca nela.',
    minStage: 1,
    accent: '#DC6819',
  },
  {
    id: 'leaf',
    label: 'Folha dançante',
    description: 'Flutua devagar para pegar com as patas.',
    minStage: 1,
    accent: '#1F8A5B',
  },
  {
    id: 'stick',
    label: 'Graveto da trilha',
    description: 'Jogue para longe e veja a Raposa buscar!',
    minMissions: 1,
    accent: '#8C5A3C',
  },
  {
    id: 'bubbles',
    label: 'Bolhas mágicas',
    description: 'Bolhas coloridas flutuando para estourar.',
    minMissions: 2,
    accent: '#0B74B8',
  },
];

export const FOX_BEDS: UnlockableItem<FoxBedId>[] = [
  {
    id: 'leaf_mat',
    label: 'Tapete de folhas',
    description: 'O caminha natural original da toca.',
    minStage: 1,
    accent: '#1F8A5B',
  },
  {
    id: 'blue_cushion',
    label: 'Almofada brisa azul',
    description: 'Macia e acolhedora para sonecas calmas.',
    minMissions: 1,
    accent: '#0B74B8',
  },
  {
    id: 'sun_blanket',
    label: 'Manta raio de sol',
    description: 'Manta amarela quentinha na entrada da toca.',
    minFeeds: 2,
    accent: '#E5A500',
  },
  {
    id: 'star_canopy',
    label: 'Cortina das estrelas',
    description: 'Enfeite luminoso delicado no arco da toca.',
    minStage: 2,
    accent: '#DC6819',
  },
];

export const FOX_GARDEN_DECORS: UnlockableItem<FoxGardenDecorId>[] = [
  {
    id: 'wildflowers',
    label: 'Flores silvestres',
    description: 'Margaridas e borboletas balançando na brisa.',
    minStage: 1,
    accent: '#E5A500',
  },
  {
    id: 'mushroom_ring',
    label: 'Roda de cogumelos',
    description: 'Pequenos cogumelos luminosos perto da trilha.',
    minMissions: 1,
    accent: '#DC2626',
  },
  {
    id: 'paper_lanterns',
    label: 'Lanternas suaves',
    description: 'Luzinhas quentes penduradas entre os galhos.',
    minFeeds: 2,
    accent: '#DC6819',
  },
  {
    id: 'wind_chimes',
    label: 'Sinos de bambu',
    description: 'Móvel suave que balança no vento da floresta.',
    minStage: 2,
    accent: '#0B74B8',
  },
];

export interface FoxAccessoryUnlockRule {
  id: string;
  minStage?: number;
  minMissions?: number;
  minFeeds?: number;
}

export const FOX_ACCESSORY_UNLOCKS: FoxAccessoryUnlockRule[] = [
  { id: 'none' },
  { id: 'scarf_leaf' },
  { id: 'sun_hat' },
  { id: 'blue_ribbon' },
  { id: 'gold_star', minMissions: 1 },
  { id: 'explorer_scarf_red', minFeeds: 1 },
  { id: 'cozy_vest', minFeeds: 2 },
  { id: 'flower_crown', minMissions: 2 },
  { id: 'sky_poncho', minMissions: 2 },
  { id: 'forest_cape', minStage: 2 },
];

export function isItemUnlocked(
  rule: { minStage?: number; minMissions?: number; minFeeds?: number },
  progress: { stage: number; missionsCompleted: number; feedsCount: number }
): boolean {
  if (rule.minStage && progress.stage < rule.minStage) return false;
  if (rule.minMissions && progress.missionsCompleted < rule.minMissions) return false;
  if (rule.minFeeds && progress.feedsCount < rule.minFeeds) return false;
  return true;
}

export function getUnlockRequirementLabel(rule: {
  minStage?: number;
  minMissions?: number;
  minFeeds?: number;
}): string {
  if (rule.minStage && rule.minStage > 1) return `Estágio ${rule.minStage}`;
  if (rule.minMissions && rule.minMissions > 0) {
    return `${rule.minMissions} ${rule.minMissions === 1 ? 'missão' : 'missões'}`;
  }
  if (rule.minFeeds && rule.minFeeds > 0) {
    return `${rule.minFeeds} ${rule.minFeeds === 1 ? 'lanche' : 'lanches'}`;
  }
  return 'Disponível';
}

export interface FoxLocalPrefs {
  toy: FoxToyId;
  bed: FoxBedId;
  gardenDecor: FoxGardenDecorId;
  discoveredZones: HabitatZoneId[];
  bathsCompleted: number;
  playSessions: number;
  petsGiven: number;
  soundEnabled: boolean;
  ambientEnabled: boolean;
  volume: number;
  calmMode: boolean;
  // Novos campos da Casa da Raposa (retrocompatíveis com localStorage existente)
  lastRoom: FoxRoomId;
  care: FoxCareStats;
  lampOn: boolean;
  isSleeping: boolean;
  drinksGiven: number;
  miniGamesWon: number;
  napsTaken: number;
  closetChanges: number;
  roomDecor: FoxRoomDecorId;
  rugStyle: FoxRugStyleId;
}

export const DEFAULT_FOX_PREFS: FoxLocalPrefs = {
  toy: 'ball',
  bed: 'leaf_mat',
  gardenDecor: 'wildflowers',
  discoveredZones: ['trail'],
  bathsCompleted: 0,
  playSessions: 0,
  petsGiven: 0,
  soundEnabled: true,
  ambientEnabled: false,
  volume: 0.45,
  calmMode: false,
  lastRoom: 'playroom',
  care: { feeding: 82, hygiene: 84, rest: 86, fun: 80 },
  lampOn: true,
  isSleeping: false,
  drinksGiven: 0,
  miniGamesWon: 0,
  napsTaken: 0,
  closetChanges: 0,
  roomDecor: 'classic',
  rugStyle: 'cream',
};

function prefsStorageKey(ownerUid: string, patientId: string): string {
  return `saluve:fox_habitat:${ownerUid}:${patientId}`;
}

export function loadFoxPrefs(ownerUid: string, patientId: string): FoxLocalPrefs {
  if (typeof window === 'undefined' || !ownerUid || !patientId) return { ...DEFAULT_FOX_PREFS };
  try {
    const raw = window.localStorage.getItem(prefsStorageKey(ownerUid, patientId));
    if (!raw) return { ...DEFAULT_FOX_PREFS };
    const parsed = JSON.parse(raw) as Partial<FoxLocalPrefs>;
    const rawCare = parsed.care;
    const safeCare: FoxCareStats = {
      feeding: Math.max(CARE_FLOOR, Math.min(100, Number(rawCare?.feeding) || DEFAULT_FOX_PREFS.care.feeding)),
      hygiene: Math.max(CARE_FLOOR, Math.min(100, Number(rawCare?.hygiene) || DEFAULT_FOX_PREFS.care.hygiene)),
      rest: Math.max(CARE_FLOOR, Math.min(100, Number(rawCare?.rest) || DEFAULT_FOX_PREFS.care.rest)),
      fun: Math.max(CARE_FLOOR, Math.min(100, Number(rawCare?.fun) || DEFAULT_FOX_PREFS.care.fun)),
    };
    return {
      ...DEFAULT_FOX_PREFS,
      ...parsed,
      care: safeCare,
      discoveredZones: Array.isArray(parsed.discoveredZones)
        ? parsed.discoveredZones
        : DEFAULT_FOX_PREFS.discoveredZones,
    };
  } catch {
    return { ...DEFAULT_FOX_PREFS };
  }
}

export function saveFoxPrefs(ownerUid: string, patientId: string, prefs: FoxLocalPrefs): void {
  if (typeof window === 'undefined' || !ownerUid || !patientId) return;
  try {
    window.localStorage.setItem(prefsStorageKey(ownerUid, patientId), JSON.stringify(prefs));
  } catch {
    // Ignore storage quota issues gracefully
  }
}

export interface FoxAchievement {
  id: string;
  title: string;
  description: string;
  unlocked: boolean;
}

export function computeFoxAchievements(
  pet: { stage: number; missionsCompleted: number; feedsCount: number },
  prefs: FoxLocalPrefs
): FoxAchievement[] {
  return [
    {
      id: 'first_explore',
      title: 'Exploradora curiosa',
      description: 'Descobriu pelo menos 3 cantinhos do habitat.',
      unlocked: prefs.discoveredZones.length >= 3,
    },
    {
      id: 'all_zones',
      title: 'Mapa do Cantinho completo',
      description: 'Visitou todos os 7 espaços da clareira.',
      unlocked: prefs.discoveredZones.length >= FOX_HABITAT_ZONES.length,
    },
    {
      id: 'first_bath',
      title: 'Pelagem brilhante',
      description: 'Completou um banho inteiro (molhar, ensaboar, enxaguar e secar).',
      unlocked: prefs.bathsCompleted >= 1,
    },
    {
      id: 'first_feed',
      title: 'Lanche na clareira',
      description: 'Ofereceu um alimento conquistado para a Raposa.',
      unlocked: pet.feedsCount >= 1,
    },
    {
      id: 'play_friend',
      title: 'Hora da brincadeira',
      description: 'Brincou com os brinquedos do Cantinho 3 vezes.',
      unlocked: prefs.playSessions >= 3,
    },
    {
      id: 'first_mission',
      title: 'Primeira missão educativa',
      description: 'Concluiu uma atividade na Ilha Saluve.',
      unlocked: pet.missionsCompleted >= 1,
    },
    {
      id: 'affection',
      title: 'Amizade acolhedora',
      description: 'Fez carinho na Raposa 5 vezes.',
      unlocked: prefs.petsGiven >= 5,
    },
    {
      id: 'stage_two',
      title: 'Explorador Curioso',
      description: 'Alcançou o estágio 2 de evolução.',
      unlocked: pet.stage >= 2,
    },
    {
      id: 'drink_water',
      title: 'Hidratação feliz',
      description: 'Ofereceu água fresquinha na Cozinha.',
      unlocked: prefs.drinksGiven >= 1,
    },
    {
      id: 'minigame_hero',
      title: 'Mestre das brincadeiras',
      description: 'Completou um minijogo na Sala de Brincadeiras.',
      unlocked: prefs.miniGamesWon >= 1,
    },
    {
      id: 'cozy_nap',
      title: 'Soneca tranquila',
      description: 'Ajudou a Raposa a descansar na cama do Quarto.',
      unlocked: prefs.napsTaken >= 1,
    },
    {
      id: 'closet_style',
      title: 'Estilo da floresta',
      description: 'Experimentou um novo visual ou acessório no Closet.',
      unlocked: prefs.closetChanges >= 1,
    },
  ];
}

export const GARDEN_DISCOVERIES = [
  'Você encontrou uma joaninha vermelha descansando na margarida!',
  'Uma borboleta azul passou perto das orelhas da Raposa!',
  'Perto dos cogumelos havia uma folhinha em formato de coração.',
  'O cheirinho de lavanda deixou a clareira ainda mais tranquila!',
  'Um raio de sol iluminou o musgo fofinho ao lado da árvore.',
];

export const FOX_WORLD_CONFIG: PetWorldConfig = {
  species: 'fox',
  mascotImage: '/assets/mascots/raposa_exploradora.png',
  primaryAccent: '#DC6819',
  secondaryAccent: '#1F8A5B',
  habitatBgClass: 'bg-[#D9F0D8]',
  habitatTitle: 'Cantinho da Raposa',
  habitatAlt:
    'Cantinho da Raposa com toca, trilha, riacho, espaço de banho, cantinho de alimentação e jardim',
  habitatImage: FOX_HABITAT_IMAGE,
  habitatPetHeightPct: 40,
  floorAnchor: { x: 60.8, y: 92.6 },
  storageKeyPrefix: 'saluve:fox_habitat',
  ambientSoundLabel: 'Brisa da floresta',
  kitchenHint: 'Arraste um alimento do cardápio abaixo direto até a boca da Raposa!',
  stageHint: 'Toque nas orelhas, rosto, lenço ou cauda — ou arraste o dedo para carinho.',
  cleanLabel: 'Limpinha e cheirosa!',
  bathZoneId: 'bath',
  streamZoneId: 'stream',
  denZoneId: 'den',
  feedingZoneId: 'feeding',
  gardenZoneId: 'garden',
  playZoneId: 'play',
  trailZoneId: 'trail',
  walkBounds: { minX: 18, maxX: 86, minY: 58, maxY: 90, minScale: 0.78, maxScale: 1.06 },
  rooms: FOX_ROOMS.map((r) => ({
    id: r.id,
    label: r.label,
    shortLabel: r.shortLabel,
    description: r.description,
    image: r.image,
    accent: r.accent,
    petDefaultX: r.foxDefaultX,
    petDefaultY: r.foxDefaultY,
    petHeightPct: r.foxHeightPct,
    petScale: r.foxScale,
    ...(r.id === 'bedroom'
      ? {
          bedButtonPos: { x: 24, y: 60 },
          bedSleepPos: { x: 24.5, y: 73.5, scale: 0.78 },
          lampPos: { x: 47.5, y: 53 },
          showRugTint: true,
        }
      : r.id === 'kitchen'
        ? {
            waterPitcherPos: { x: 89.5, y: 61 },
            showRugTint: false,
          }
        : r.id === 'bathroom'
          ? {
              showerheadPos: { x: 28, y: 14 },
              showerStreamBox: { left: 24, top: 18, width: 10, height: 40 },
              showRugTint: true,
            }
          : { showRugTint: true }),
  })),
  habitatZones: FOX_HABITAT_ZONES.map((z) => ({
    id: z.id,
    label: z.label,
    shortLabel: z.shortLabel,
    description: z.description,
    hotspotX: z.hotspotX,
    hotspotY: z.hotspotY,
    petX: z.foxX,
    petY: z.foxY,
    petScale: z.foxScale,
    facing: z.facing,
    defaultAction: z.defaultAction,
    speech: z.speech,
    icon:
      z.id === 'den'
        ? 'moon'
        : z.id === 'feeding'
          ? 'apple'
          : z.id === 'garden'
            ? 'leaf'
            : z.id === 'bath'
              ? 'droplets'
              : z.id === 'stream'
                ? 'wind'
                : z.id === 'play'
                  ? 'toy'
                  : 'trail',
  })),
  foodReactions: FOOD_REACTIONS,
  toys: FOX_TOYS,
  toyPrompts: {
    ball: 'Bolinha solar! Toque para me ver pular!',
    leaf: 'Folha dançante! Vamos pegar no ar!',
    stick: 'Graveto da trilha! Jogue bem longe!',
    bubbles: 'Bolhas mágicas! Estoure todas comigo!',
  },
  toyHitLines: {
    ball: 'Uhuu! Peguei a bolinha solar!',
    leaf: 'A folha dançou pertinho do meu focinho!',
    stick: 'Busquei o graveto na trilha!',
    bubbles: 'Ploc! Adoro estourar bolhas mágicas!',
  },
  beds: FOX_BEDS,
  gardenDecors: FOX_GARDEN_DECORS,
  roomDecors: FOX_ROOM_DECORS,
  rugStyles: FOX_RUG_STYLES,
  accessoryUnlocks: FOX_ACCESSORY_UNLOCKS,
  gardenDiscoveries: GARDEN_DISCOVERIES,
  playroomQuickMoves: [
    { id: 'walk', label: 'Saltitar' },
    { id: 'run', label: 'Correr' },
    { id: 'jump', label: 'Saltar' },
    { id: 'binky', label: 'Salto alegre' },
    { id: 'ear_twitch', label: 'Orelhas' },
    { id: 'sniff', label: 'Farejar' },
    { id: 'surprise', label: 'Surpresa' },
    { id: 'shy', label: 'Tímida' },
    { id: 'sit', label: 'Sentar' },
    { id: 'sleep', label: 'Sono' },
  ],
  habitatMoves: [
    { id: 'walk', label: 'Saltitar', speech: 'Saltitando com passos leves e alegres pela trilha!' },
    { id: 'run', label: 'Correr', speech: 'Correndo feliz com a cauda e o lenço voando!' },
    { id: 'jump', label: 'Saltar', speech: 'Flexionar, impulsionar… que salto alto!' },
    { id: 'binky', label: 'Salto alegre', speech: 'Uhuu! Salto girando de pura alegria com a cauda fofa!' },
    { id: 'ear_twitch', label: 'Orelhas', speech: 'Mexendo uma orelha de cada vez como um radar curioso!' },
    { id: 'sniff', label: 'Farejar', speech: 'Focinho atento procurando cheiros e pistas novas!' },
    { id: 'tail_wag', label: 'Cauda', speech: 'Abanando a cauda bem fofa de alegria!' },
    { id: 'surprise', label: 'Surpresa', speech: 'Opa! As minhas orelhas ficaram bem em pé de surpresa!' },
    { id: 'shy', label: 'Tímida', speech: 'Huum… abaixei as orelhinhas devagarinho. Fica pertinho?' },
    { id: 'sit', label: 'Sentar', speech: 'Sentadinha prestando atenção em você.' },
    { id: 'lie', label: 'Deitar', speech: 'Deitando bem confortável sobre o gramado macio!' },
    { id: 'stretch', label: 'Espreguiçar', speech: 'Que espreguiçada gostosa ao sol!' },
    { id: 'yawn', label: 'Bocejar', speech: 'Uaaah… um bocejo tranquilo de raposa!' },
    { id: 'curious', label: 'Curiosa', speech: 'Olha aquela borboleta voando perto das flores!' },
    { id: 'splash', label: 'Riacho', speech: 'Tchibum nas ondinhas cristalinas do riacho!' },
    { id: 'celebrate', label: 'Festa', speech: 'Viva! Que momento alegre na floresta!' },
    { id: 'sleep', label: 'Sono', speech: 'Dormindo calminha e quentinha na toca…' },
  ],
  wordCards: [
    { pt: 'Raposa', en: 'Fox', es: 'Zorro', hint: 'O nosso bichinho explorador!' },
    { pt: 'Maçã', en: 'Apple', es: 'Manzana', hint: 'Fruta vermelha e crocante.' },
    { pt: 'Água', en: 'Water', es: 'Agua', hint: 'Fresquinha para beber e brincar.' },
    { pt: 'Árvore', en: 'Tree', es: 'Árbol', hint: 'Casa dos passarinhos na floresta.' },
    { pt: 'Sol', en: 'Sun', es: 'Sol', hint: 'Ilumina a clareira durante o dia.' },
    { pt: 'Flor', en: 'Flower', es: 'Flor', hint: 'Colorida e cheirosa no jardim.' },
  ],
  roomGreeting: {
    playroom: { action: 'play', speech: 'Oba! Escolha um brinquedo ou um minijogo para brincar!' },
    kitchen: { action: 'sniff', speech: 'Arraste um alimento até minha boca ou me dê água fresquinha!' },
    bathroom: { action: 'curious', speech: 'Hora do banho! Use o chuveiro ou inicie as 4 etapas.' },
    bedroom: { action: 'yawn', speech: 'Que quarto aconchegante! Vamos descansar ou apagar a luminária?' },
    closet: { action: 'tail_wag', speech: 'Que espelho lindo! Qual look vamos experimentar hoje?' },
    habitat: { action: 'walk', speech: 'Bem-vindo ao Cantinho da Raposa!' },
  },
  autonomousMessages: {
    yawn: 'Haa… que gostoso dar uma espreguiçadinha.',
    stretch: 'Espreguiçando as patinhas!',
    curious: 'Hmm, o que será que tem ali?',
  },
  defaultPrefs: DEFAULT_FOX_PREFS,
  loadPrefs: loadFoxPrefs,
  savePrefs: saveFoxPrefs as unknown as PetWorldConfig['savePrefs'],
  computeAchievements: computeFoxAchievements as unknown as PetWorldConfig['computeAchievements'],
};
