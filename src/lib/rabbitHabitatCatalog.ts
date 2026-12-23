import { CARE_FLOOR } from './foxHabitatCatalog';
import type {
  PetAchievement,
  PetBedId,
  PetCareStats,
  PetGardenDecorId,
  PetHabitatZoneDef,
  PetLocalPrefs,
  PetRoomDef,
  PetToyId,
  PetWorldConfig,
  UnlockableItem,
} from './petWorldTypes';

export const RABBIT_HABITAT_IMAGE = '/src/assets/images/rabbit_habitat_garden_1798028888017.jpg';

export const RABBIT_ROOMS: PetRoomDef[] = [
  {
    id: 'playroom',
    label: 'Sala de brincadeiras',
    shortLabel: 'Brincar',
    description: 'Tapete macio, blocos de salto, cenourinha de pelúcia e minijogos alegres.',
    image: '/src/assets/images/rabbit_room_playroom_1798028883654.jpg',
    accent: '#1F8A5B',
    petDefaultX: 50,
    petDefaultY: 86,
    petHeightPct: 50,
    petScale: 1,
    showRugTint: true,
  },
  {
    id: 'kitchen',
    label: 'Cozinha e horta',
    shortLabel: 'Cozinha',
    description: 'Cesto de cenouras, morangos e folhas frescas para arrastar direto até o focinho.',
    image: '/src/assets/images/rabbit_room_kitchen_1798028885454.jpg',
    accent: '#DC6819',
    petDefaultX: 48,
    petDefaultY: 85,
    petHeightPct: 49,
    petScale: 1,
    waterPitcherPos: { x: 93.5, y: 48 },
    showRugTint: false,
  },
  {
    id: 'bathroom',
    label: 'Banheiro iluminado',
    shortLabel: 'Banho',
    description: 'Banheira vitoriana, ducha morninha, espuma fofa, toalha e sacudida de orelhas.',
    image: '/src/assets/images/rabbit_room_bathroom_1798028885281.jpg',
    accent: '#0B74B8',
    petDefaultX: 66,
    petDefaultY: 86,
    petHeightPct: 49,
    petScale: 1,
    showerheadPos: { x: 31, y: 12 },
    showerStreamBox: { left: 26, top: 15, width: 10, height: 34 },
    showRugTint: false,
  },
  {
    id: 'bedroom',
    label: 'Quarto das margaridas',
    shortLabel: 'Quarto',
    description: 'Caminha com orelhinhas, cobertor florido, luminária e soneca serena.',
    image: '/src/assets/images/rabbit_room_bedroom_1798028885648.jpg',
    accent: '#6366F1',
    petDefaultX: 64,
    petDefaultY: 85,
    petHeightPct: 49,
    petScale: 1,
    bedButtonPos: { x: 26, y: 54 },
    bedSleepPos: { x: 27, y: 73, scale: 0.78 },
    lampPos: { x: 52.5, y: 47 },
    showRugTint: true,
  },
  {
    id: 'closet',
    label: 'Closet do jardim',
    shortLabel: 'Closet',
    description: 'Coletes, fitas, chapéus de sol, coroa de flores e caminhas personalizadas.',
    image: '/src/assets/images/rabbit_room_closet_1798028887264.jpg',
    accent: '#C98500',
    petDefaultX: 50,
    petDefaultY: 86,
    petHeightPct: 50,
    petScale: 1,
    showRugTint: true,
  },
  {
    id: 'habitat',
    label: 'Jardim do Coelho',
    shortLabel: 'Jardim',
    description: 'Toca aconchegante, horta de cenouras, pedras para saltar, flores e laguinho.',
    image: RABBIT_HABITAT_IMAGE,
    accent: '#166534',
    petDefaultX: 52,
    petDefaultY: 75,
    petHeightPct: 40,
    petScale: 1,
  },
];

export const RABBIT_HABITAT_ZONES: PetHabitatZoneDef[] = [
  {
    id: 'den',
    label: 'Toca aconchegante',
    shortLabel: 'Toca',
    description: 'Casinha redonda sob a grama fofa para tirar uma soneca quentinha.',
    hotspotX: 16,
    hotspotY: 46,
    petX: 21,
    petY: 71,
    petScale: 0.88,
    facing: 'right',
    defaultAction: 'sleep',
    icon: 'moon',
    speech: [
      'A toca está bem quentinha e silenciosa… ZzZ.',
      'As orelhas dobraram devagarinho para descansar.',
    ],
  },
  {
    id: 'feeding',
    label: 'Horta de cenouras',
    shortLabel: 'Horta',
    description: 'Canteiro ensolarado com cenouras, alfaces e morangos fresquinhos.',
    hotspotX: 40,
    hotspotY: 48,
    petX: 43,
    petY: 69,
    petScale: 0.9,
    facing: 'left',
    defaultAction: 'sniff',
    icon: 'apple',
    speech: [
      'Snif snif! Que cheirinho bom de cenoura na horta!',
      'Vamos escolher um lanchinho crocante da mochila?',
    ],
  },
  {
    id: 'garden',
    label: 'Jardim florido',
    shortLabel: 'Flores',
    description: 'Margaridas, lavandas, amoras e borboletas dançando ao sol.',
    hotspotX: 65,
    hotspotY: 36,
    petX: 59,
    petY: 57,
    petScale: 0.78,
    facing: 'right',
    defaultAction: 'curious',
    icon: 'leaf',
    speech: [
      'Olha uma borboleta pousando nas margaridas!',
      'Fiquei observando o balanço das flores e lavandas!',
      'Que cheirinho doce de amoras madurinhas!',
    ],
  },
  {
    id: 'obstacles',
    label: 'Tronquinhos de salto',
    shortLabel: 'Saltos',
    description: 'Pequenos obstáculos com musgo para saltar e treinar equilíbrio.',
    hotspotX: 64,
    hotspotY: 57,
    petX: 61,
    petY: 69,
    petScale: 0.92,
    facing: 'right',
    defaultAction: 'binky',
    icon: 'obstacles',
    speech: [
      'Boing! Pulei por cima do tronquinho com musgo!',
      'Um, dois, três… e um salto girando no ar!',
    ],
  },
  {
    id: 'trail',
    label: 'Caminho de pedras',
    shortLabel: 'Pedras',
    description: 'Pedras planas entre o gramado e os trevos para saltitar livremente.',
    hotspotX: 52,
    hotspotY: 75,
    petX: 52,
    petY: 75,
    petScale: 1,
    facing: 'right',
    defaultAction: 'walk',
    icon: 'trail',
    speech: [
      'Adoro pular de pedra em pedra pelo jardim!',
      'Toque em qualquer lugar da grama para eu ir saltitando!',
    ],
  },
  {
    id: 'play',
    label: 'Clareira dos trevos',
    shortLabel: 'Brincar',
    description: 'Espaço macio para cenourinha de pelúcia, argola de trevo, bola e bolhas.',
    hotspotX: 33,
    hotspotY: 82,
    petX: 46,
    petY: 84,
    petScale: 1.02,
    facing: 'right',
    defaultAction: 'play',
    icon: 'toy',
    speech: [
      'Oba! Vamos brincar aqui entre os trevos!',
      'Saltinho feliz! Qual brinquedo vamos usar agora?',
    ],
  },
  {
    id: 'bath',
    label: 'Laguinho e banho',
    shortLabel: 'Banho',
    description: 'Pedras rasas e bacia cerâmica com água fresca para se cuidar.',
    hotspotX: 83,
    hotspotY: 70,
    petX: 74,
    petY: 76,
    petScale: 0.92,
    facing: 'right',
    defaultAction: 'bath',
    icon: 'droplets',
    speech: [
      'Hora do banho gostoso perto do laguinho!',
      'Água fresquinha e espuma leve nas orelhas!',
    ],
  },
  {
    id: 'stream',
    label: 'Bebedouro do lago',
    shortLabel: 'Água',
    description: 'Tigela cerâmica com água limpa e nenúfares flutuando.',
    hotspotX: 89,
    hotspotY: 79,
    petX: 77,
    petY: 81,
    petScale: 0.94,
    facing: 'right',
    defaultAction: 'splash',
    icon: 'wind',
    speech: [
      'Que água cristalina perto dos nenúfares!',
      'Adoro ver as ondinhas brilhando ao sol!',
    ],
  },
];

export const RABBIT_TOYS: UnlockableItem<PetToyId>[] = [
  {
    id: 'plush_carrot',
    label: 'Cenourinha fofa',
    description: 'Brinquedo macio que pula quando você toca nele.',
    minStage: 1,
    accent: '#DC6819',
  },
  {
    id: 'clover_ring',
    label: 'Argola de trevo',
    description: 'Flutua devagar para o Coelho pegar em um salto.',
    minStage: 1,
    accent: '#1F8A5B',
  },
  {
    id: 'meadow_ball',
    label: 'Bola do prado',
    description: 'Role pelo gramado e veja os saltos de alegria!',
    minMissions: 1,
    accent: '#E5A500',
  },
  {
    id: 'bubbles',
    label: 'Bolhas do jardim',
    description: 'Bolhas suaves para estourar saltitando.',
    minMissions: 2,
    accent: '#0B74B8',
  },
];

export const RABBIT_BEDS: UnlockableItem<PetBedId>[] = [
  {
    id: 'clover_mat',
    label: 'Tapete de trevo',
    description: 'Forrinho verde macio original da toca.',
    minStage: 1,
    accent: '#1F8A5B',
  },
  {
    id: 'chamomile_cushion',
    label: 'Almofada camomila',
    description: 'Travesseirinho calmo e cheiroso para descansar.',
    minMissions: 1,
    accent: '#0B74B8',
  },
  {
    id: 'carrot_blanket',
    label: 'Manta da horta',
    description: 'Manta laranja aconchegante para noites tranquilas.',
    minFeeds: 2,
    accent: '#DC6819',
  },
  {
    id: 'daisy_canopy',
    label: 'Arco de margaridas',
    description: 'Guirlanda luminosa delicada na entrada da toca.',
    minStage: 2,
    accent: '#E5A500',
  },
];

export const RABBIT_GARDEN_DECORS: UnlockableItem<PetGardenDecorId>[] = [
  {
    id: 'lavender_border',
    label: 'Lavanda perfumada',
    description: 'Ramos lilases e borboletas balançando na brisa.',
    minStage: 1,
    accent: '#7C3AED',
  },
  {
    id: 'mushroom_ring',
    label: 'Cogumelos do prado',
    description: 'Pequenos cogumelos encantados perto das pedras.',
    minMissions: 1,
    accent: '#DC2626',
  },
  {
    id: 'bunting_flags',
    label: 'Bandeirinhas suaves',
    description: 'Cordão festivo colorido entre as árvores do jardim.',
    minFeeds: 2,
    accent: '#DC6819',
  },
  {
    id: 'pinwheel',
    label: 'Cata-vento azul',
    description: 'Gira calminho com a brisa do jardim.',
    minStage: 2,
    accent: '#0B74B8',
  },
];

const RABBIT_DEFAULT_PREFS: PetLocalPrefs = {
  toy: 'plush_carrot',
  bed: 'clover_mat',
  gardenDecor: 'lavender_border',
  discoveredZones: ['trail'],
  bathsCompleted: 0,
  playSessions: 0,
  petsGiven: 0,
  soundEnabled: true,
  ambientEnabled: false,
  volume: 0.45,
  calmMode: false,
  lastRoom: 'playroom',
  care: { feeding: 84, hygiene: 85, rest: 86, fun: 82 },
  lampOn: true,
  isSleeping: false,
  drinksGiven: 0,
  miniGamesWon: 0,
  napsTaken: 0,
  closetChanges: 0,
  roomDecor: 'classic',
  rugStyle: 'cream',
};

function rabbitStorageKey(ownerUid: string, patientId: string): string {
  return `saluve:rabbit_habitat:${ownerUid}:${patientId}`;
}

export function loadRabbitPrefs(ownerUid: string, patientId: string): PetLocalPrefs {
  if (typeof window === 'undefined' || !ownerUid || !patientId) return { ...RABBIT_DEFAULT_PREFS };
  try {
    const raw = window.localStorage.getItem(rabbitStorageKey(ownerUid, patientId));
    if (!raw) return { ...RABBIT_DEFAULT_PREFS };
    const parsed = JSON.parse(raw) as Partial<PetLocalPrefs>;
    const rawCare = parsed.care;
    const safeCare: PetCareStats = {
      feeding: Math.max(CARE_FLOOR, Math.min(100, Number(rawCare?.feeding) || RABBIT_DEFAULT_PREFS.care.feeding)),
      hygiene: Math.max(CARE_FLOOR, Math.min(100, Number(rawCare?.hygiene) || RABBIT_DEFAULT_PREFS.care.hygiene)),
      rest: Math.max(CARE_FLOOR, Math.min(100, Number(rawCare?.rest) || RABBIT_DEFAULT_PREFS.care.rest)),
      fun: Math.max(CARE_FLOOR, Math.min(100, Number(rawCare?.fun) || RABBIT_DEFAULT_PREFS.care.fun)),
    };
    return {
      ...RABBIT_DEFAULT_PREFS,
      ...parsed,
      care: safeCare,
      discoveredZones: Array.isArray(parsed.discoveredZones)
        ? parsed.discoveredZones
        : RABBIT_DEFAULT_PREFS.discoveredZones,
    };
  } catch {
    return { ...RABBIT_DEFAULT_PREFS };
  }
}

export function saveRabbitPrefs(ownerUid: string, patientId: string, prefs: PetLocalPrefs): void {
  if (typeof window === 'undefined' || !ownerUid || !patientId) return;
  try {
    window.localStorage.setItem(rabbitStorageKey(ownerUid, patientId), JSON.stringify(prefs));
  } catch {
    // Ignore storage quota issues gracefully
  }
}

export function computeRabbitAchievements(
  pet: { stage: number; missionsCompleted: number; feedsCount: number },
  prefs: PetLocalPrefs
): PetAchievement[] {
  return [
    {
      id: 'rabbit_explore',
      title: 'Saltos curiosos',
      description: 'Explorou pelo menos 3 cantinhos do Jardim do Coelho.',
      unlocked: prefs.discoveredZones.length >= 3,
    },
    {
      id: 'rabbit_all_zones',
      title: 'Jardim completo',
      description: 'Visitou todos os espaços da toca até o laguinho.',
      unlocked: prefs.discoveredZones.length >= RABBIT_HABITAT_ZONES.length,
    },
    {
      id: 'rabbit_bath',
      title: 'Orelhas cheirosas',
      description: 'Completou um banho inteiro em 4 etapas.',
      unlocked: prefs.bathsCompleted >= 1,
    },
    {
      id: 'rabbit_feed',
      title: 'Colheita da horta',
      description: 'Ofereceu um alimento para o Coelho Saltitante.',
      unlocked: pet.feedsCount >= 1,
    },
    {
      id: 'rabbit_play',
      title: 'Mestre dos saltos',
      description: 'Brincou com os brinquedos do jardim 3 vezes.',
      unlocked: prefs.playSessions >= 3,
    },
    {
      id: 'rabbit_mission',
      title: 'Primeira missão no jardim',
      description: 'Concluiu uma atividade educativa na Ilha Saluve.',
      unlocked: pet.missionsCompleted >= 1,
    },
    {
      id: 'rabbit_affection',
      title: 'Cafuné nas orelhas',
      description: 'Fez carinho no Coelho 5 vezes.',
      unlocked: prefs.petsGiven >= 5,
    },
    {
      id: 'rabbit_stage_two',
      title: 'Saltador Alegre',
      description: 'Alcançou o estágio 2 de evolução.',
      unlocked: pet.stage >= 2,
    },
    {
      id: 'rabbit_water',
      title: 'Sede matada',
      description: 'Ofereceu água fresca da jarra na Cozinha.',
      unlocked: prefs.drinksGiven >= 1,
    },
    {
      id: 'rabbit_minigame',
      title: 'Brincante do prado',
      description: 'Completou um minijogo na Sala de Brincadeiras.',
      unlocked: prefs.miniGamesWon >= 1,
    },
    {
      id: 'rabbit_nap',
      title: 'Soneca na toca',
      description: 'Ajudou o Coelho a descansar na cama.',
      unlocked: prefs.napsTaken >= 1,
    },
    {
      id: 'rabbit_closet',
      title: 'Estilo florido',
      description: 'Experimentou um novo visual no Closet do Jardim.',
      unlocked: prefs.closetChanges >= 1,
    },
  ];
}

export const RABBIT_WORLD_CONFIG: PetWorldConfig = {
  species: 'rabbit',
  mascotImage: '/assets/mascots/coelho_saltitante.png',
  primaryAccent: '#1F8A5B',
  secondaryAccent: '#DC6819',
  habitatBgClass: 'bg-[#E2F4DC]',
  habitatTitle: 'Jardim do Coelho Saltitante',
  habitatAlt:
    'Jardim do Coelho Saltitante com toca redonda, horta de cenouras, caminho de pedras, tronquinhos, flores e laguinho',
  habitatImage: RABBIT_HABITAT_IMAGE,
  habitatPetHeightPct: 40,
  floorAnchor: { x: 48.0, y: 93.6 },
  storageKeyPrefix: 'saluve:rabbit_habitat',
  ambientSoundLabel: 'Brisa do jardim',
  kitchenHint: 'Arraste uma cenoura ou fruta direto até o focinho do Coelho!',
  stageHint: 'Toque nas orelhas, focinho, patinha ou cauda — ou arraste o dedo para carinho.',
  cleanLabel: 'Fofinho e cheiroso!',
  bathZoneId: 'bath',
  streamZoneId: 'stream',
  denZoneId: 'den',
  feedingZoneId: 'feeding',
  gardenZoneId: 'garden',
  playZoneId: 'play',
  trailZoneId: 'trail',
  walkBounds: { minX: 18, maxX: 84, minY: 57, maxY: 90, minScale: 0.78, maxScale: 1.04 },
  rooms: RABBIT_ROOMS,
  habitatZones: RABBIT_HABITAT_ZONES,
  foodReactions: {
    carrot: {
      action: 'binky',
      speech: 'Nham nham crec! Cenoura é a minha comida preferida do mundo!',
      feedingBoost: 22,
      funBoost: 12,
    },
    strawberry: {
      action: 'celebrate',
      speech: 'Que morango docinho! Dei até um pulinho de alegria!',
      feedingBoost: 18,
      funBoost: 10,
    },
    apple: {
      action: 'ear_twitch',
      speech: 'Crec crec! Minhas orelhas mexeram com essa maçã crocante!',
      feedingBoost: 18,
      funBoost: 7,
    },
    banana: {
      action: 'jump',
      speech: 'Que delícia! Energia de sobra para saltar pelas pedras!',
      feedingBoost: 17,
      funBoost: 8,
    },
    melon: {
      action: 'pet',
      speech: 'Tão fresquinho! Adorei o melão da ilha!',
      feedingBoost: 19,
      funBoost: 8,
    },
    seed: {
      action: 'sniff',
      speech: 'Snif snif! Sementinhas gostosas direto da horta!',
      feedingBoost: 15,
      funBoost: 11,
    },
  },
  toys: RABBIT_TOYS,
  toyPrompts: {
    plush_carrot: 'Cenourinha fofa! Toque nela para me ver saltar!',
    clover_ring: 'Argola de trevo! Vamos pegar pulando!',
    meadow_ball: 'Bola do prado! Jogue pelo gramado comigo!',
    bubbles: 'Bolhas do jardim! Estoure todas comigo!',
  },
  toyHitLines: {
    plush_carrot: 'Boing! Peguei minha cenourinha fofa!',
    clover_ring: 'Saltei e alcancei a argola de trevo!',
    meadow_ball: 'Uhuu! A bola rolou pelos trevos!',
    bubbles: 'Ploc! Estourando bolhas com o focinho!',
  },
  beds: RABBIT_BEDS,
  gardenDecors: RABBIT_GARDEN_DECORS,
  roomDecors: [
    { id: 'classic', label: 'Aquarela clássica', overlayClass: 'from-transparent via-transparent to-transparent' },
    { id: 'leaves', label: 'Brisa do jardim', overlayClass: 'from-[#DCFCE7]/22 via-transparent to-[#BBF7D0]/18', minFeeds: 1 },
    { id: 'sunset', label: 'Tarde dourada', overlayClass: 'from-[#FDE68A]/22 via-transparent to-[#FDBA74]/22', minMissions: 1 },
    { id: 'stars', label: 'Noite tranquila', overlayClass: 'from-[#1E293B]/28 via-[#312E81]/18 to-[#1E293B]/28', minMissions: 2 },
  ],
  rugStyles: [
    { id: 'cream', label: 'Creme natural', color: '#FEF9EE', border: '#E8D6B5' },
    { id: 'mint', label: 'Trevo suave', color: '#DCFCE7', border: '#86EFAC' },
    { id: 'sky', label: 'Céu sereno', color: '#E0F2FE', border: '#7DD3FC' },
    { id: 'sun', label: 'Margarida', color: '#FEF3C7', border: '#FCD34D' },
  ],
  accessoryUnlocks: [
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
  ],
  gardenDiscoveries: [
    'Uma borboleta azul passou pertinho da minha orelha comprida!',
    'Olha um trevo de quatro folhas escondido perto das pedras!',
    'As amoras estão docinhas e bem maduras no arbusto!',
    'Uma joaninha pousou bem na ponta de uma margarida!',
    'Que cheirinho gostoso de lavanda fresca trazido pelo vento!',
  ],
  playroomQuickMoves: [
    { id: 'jump', label: 'Saltar' },
    { id: 'ear_twitch', label: 'Orelhas' },
    { id: 'sniff', label: 'Farejar' },
    { id: 'binky', label: 'Binky' },
  ],
  habitatMoves: [
    { id: 'jump', label: 'Saltar', speech: 'Boing! Flexionando as patas traseiras e aterrissando fofinho!' },
    { id: 'walk', label: 'Saltitar', speech: 'Saltitando devagarinho de pedra em pedra!' },
    { id: 'run', label: 'Correr', speech: 'Corrida saltitante bem rápida pelo jardim!' },
    { id: 'ear_twitch', label: 'Orelhas', speech: 'Mexendo uma orelha de cada vez para ouvir o vento!' },
    { id: 'sniff', label: 'Farejar', speech: 'Focinho mexendo rapidinho procurando cenouras!' },
    { id: 'binky', label: 'Binky', speech: 'Salto girando de pura alegria no ar!' },
    { id: 'sit', label: 'Sentar', speech: 'Sentadinho e quietinho observando o jardim.' },
    { id: 'lie', label: 'Deitar', speech: 'Deitando bem relaxado na grama fofinha!' },
    { id: 'stretch', label: 'Espreguiçar', speech: 'Esticando as patinhas e levantando as orelhas!' },
    { id: 'yawn', label: 'Bocejar', speech: 'Uaaah… um bocejo calminho de coelho!' },
    { id: 'curious', label: 'Borboleta', speech: 'Olha aquela borboleta passeando pelas flores!' },
    { id: 'surprise', label: 'Surpresa', speech: 'Opa! As minhas duas orelhas ficaram bem em pé!' },
    { id: 'shy', label: 'Tímido', speech: 'Huum… baixei as orelhas devagarinho. Fica pertinho?' },
    { id: 'sleep', label: 'Dormir', speech: 'Descansando bem quentinho na toca…' },
  ],
  wordCards: [
    { pt: 'Coelho', en: 'Rabbit', es: 'Conejo', hint: 'O nosso bichinho saltitante!' },
    { pt: 'Cenoura', en: 'Carrot', es: 'Zanahoria', hint: 'Laranja e crocante da horta.' },
    { pt: 'Jardim', en: 'Garden', es: 'Jardín', hint: 'Cheio de flores e borboletas.' },
    { pt: 'Orelha', en: 'Ear', es: 'Oreja', hint: 'Comprida e macia para ouvir tudo.' },
    { pt: 'Flor', en: 'Flower', es: 'Flor', hint: 'Margaridas e lavandas cheirosas.' },
    { pt: 'Água', en: 'Water', es: 'Agua', hint: 'Fresquinha no laguinho e na jarra.' },
  ],
  roomGreeting: {
    playroom: { action: 'play', speech: 'Oba! Escolha um brinquedo ou um minijogo para saltarmos!' },
    kitchen: { action: 'sniff', speech: 'Snif snif! Arraste uma cenoura ou fruta até o meu focinho!' },
    bathroom: { action: 'ear_twitch', speech: 'Hora do banho! Use a ducha ou inicie as 4 etapas.' },
    bedroom: { action: 'yawn', speech: 'Que caminha fofa com orelhas! Vamos descansar ou apagar a luminária?' },
    closet: { action: 'binky', speech: 'Que espelho lindo com flores! Qual visual vamos escolher?' },
    habitat: { action: 'jump', speech: 'Bem-vindo ao Jardim do Coelho Saltitante!' },
  },
  autonomousMessages: {
    ear_twitch: 'Mexi a orelha! Acho que ouvi o vento nas folhas!',
    sniff: 'Snif snif… farejando o cheirinho do jardim.',
    curious: 'Olha só uma borboleta passando por aqui!',
    jump: 'Boing! Um pulinho espontâneo de alegria!',
    stretch: 'Espreguiçando as patinhas com calma!',
    yawn: 'Haa… que gostoso tirar uma sonequinha.',
  },
  defaultPrefs: RABBIT_DEFAULT_PREFS,
  loadPrefs: loadRabbitPrefs,
  savePrefs: saveRabbitPrefs,
  computeAchievements: computeRabbitAchievements,
};
