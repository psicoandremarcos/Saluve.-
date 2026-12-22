import type { FoodKey, PetSpecies } from '../types/saluve';

export type FoodIconName = 'apple' | 'citrus' | 'cherry' | 'carrot' | 'sprout' | 'sun';
export type AccessoryIconName = 'none' | 'leaf' | 'crown' | 'ribbon' | 'star';

export interface FoodItemDef {
  key: FoodKey;
  label: string;
  color: string;
  bg: string;
  xpBonus: number;
  iconName: FoodIconName;
}

export const FOOD_CATALOG: Record<FoodKey, FoodItemDef> = {
  apple: { key: 'apple', label: 'Maçã fresca', color: '#DC2626', bg: '#FEE2E2', xpBonus: 18, iconName: 'apple' },
  banana: { key: 'banana', label: 'Banana dourada', color: '#CA8A04', bg: '#FEF9C3', xpBonus: 16, iconName: 'sun' },
  strawberry: { key: 'strawberry', label: 'Morango doce', color: '#E11D48', bg: '#FFE4E6', xpBonus: 20, iconName: 'cherry' },
  carrot: { key: 'carrot', label: 'Cenoura crocante', color: '#EA580C', bg: '#FFEDD5', xpBonus: 16, iconName: 'carrot' },
  melon: { key: 'melon', label: 'Melão da ilha', color: '#16A34A', bg: '#DCFCE7', xpBonus: 22, iconName: 'citrus' },
  seed: { key: 'seed', label: 'Sementes mágicas', color: '#0284C7', bg: '#E0F2FE', xpBonus: 15, iconName: 'sprout' },
};

export interface PetSpeciesDef {
  id: PetSpecies;
  label: string;
  description: string;
  image: string;
  accent: string;
}
export const PET_SPECIES_LIST: PetSpeciesDef[] = [
  {
    id: 'fox',
    label: 'Raposa Exploradora',
    description: 'Curiosa, atenta aos detalhes e apaixonada por trilhas de descoberta.',
    image: '/src/assets/images/saluve_pet_fox_1797863942418.jpg',
    accent: '#DC6819',
  },
  {
    id: 'turtle',
    label: 'Tartaruga Guardiã',
    description: 'Calma, persistente e adora avançar cada desafio no próprio ritmo.',
    image: '/src/assets/images/saluve_pet_turtle_1797863942997.jpg',
    accent: '#1F8A5B',
  },
  {
    id: 'bird',
    label: 'Bem-te-vi da Ilha',
    description: 'Alegre, comunicativo e pronto para cantar a cada nova conquista.',
    image: '/src/assets/images/saluve_pet_bird_1797863944439.jpg',
    accent: '#0B74B8',
  },
  {
    id: 'capybara',
    label: 'Capivara Acolhedora',
    description: 'Amiga, tranquila e acolhedora; aprende sobre convivência e cuidado.',
    image: '/src/assets/images/saluve_pet_capybara.svg',
    accent: '#A96835',
  },
  {
    id: 'hedgehog',
    label: 'Ouriço Atento',
    description: 'Observador e curioso; acompanha desafios de atenção e percepção.',
    image: '/src/assets/images/saluve_pet_hedgehog.svg',
    accent: '#9A6B43',
  },
  {
    id: 'rabbit',
    label: 'Coelho Saltitante',
    description: 'Ágil e brincalhão; convida a explorar movimento e coordenação.',
    image: '/src/assets/images/saluve_pet_rabbit.svg',
    accent: '#3B9BCE',
  },
];
export const PET_ACCESSORIES: { id: string; label: string; iconName: AccessoryIconName; color: string }[] = [
  { id: 'none', label: 'Visual natural', iconName: 'none', color: '#506575' },
  { id: 'scarf_leaf', label: 'Lenço folha verde', iconName: 'leaf', color: '#1F8A5B' },
  { id: 'sun_hat', label: 'Chapéu explorador', iconName: 'crown', color: '#C98500' },
  { id: 'blue_ribbon', label: 'Laço brisa azul', iconName: 'ribbon', color: '#0B74B8' },
  { id: 'gold_star', label: 'Broche estrela solar', iconName: 'star', color: '#DC6819' },
];

export const PET_DECORATIONS = [
  { id: 'meadow', label: 'Clareira ensolarada', bgClass: 'from-[#F0F9F4] via-[#FFF9EC] to-[#F7F8F5]' },
  { id: 'orchard', label: 'Pomar das frutas', bgClass: 'from-[#FFF4EC] via-[#FFFBEB] to-[#F0FDF4]' },
  { id: 'cove', label: 'Enseada tranquila', bgClass: 'from-[#EBF6FC] via-[#F0F9FF] to-[#F7F8F5]' },
  { id: 'lanterns', label: 'Jardim das lanternas', bgClass: 'from-[#FEF3C7] via-[#FFEDD5] to-[#FFFBEB]' },
];

export type MissionGameType =
  | 'memory'
  | 'attention'
  | 'phonology'
  | 'math'
  | 'logic'
  | 'emotion'
  | 'working_memory'
  | 'writing'
  | 'visual_perception'
  | 'executive';

export interface IslandMission {
  id: string;
  title: string;
  zoneLabel: string;
  domain: string;
  objective: string;
  instructions: string;
  gameType: MissionGameType;
  rewardFood: FoodKey;
  rewardQty: number;
  mapX: number; // % left on island map
  mapY: number; // % top on island map
  accentColor: string;
}

export const ISLAND_MISSIONS: IslandMission[] = [
  {
    id: 'missao_foco_bosque',
    title: 'Trilha da Atenção',
    zoneLabel: 'Pomar da Ilha',
    domain: 'Atenção',
    objective: 'Identificar o elemento diferente entre estímulos visuais semelhantes.',
    instructions: 'Observe com calma todos os símbolos e toque naquele que é diferente dos outros.',
    gameType: 'attention',
    rewardFood: 'apple',
    rewardQty: 2,
    mapX: 22,
    mapY: 36,
    accentColor: '#1F8A5B',
  },
  {
    id: 'missao_memoria_anfiteatro',
    title: 'Eco da Memória',
    zoneLabel: 'Praça Solar',
    domain: 'Memória',
    objective: 'Fortalecer memória visual e memória de trabalho por pares.',
    instructions: 'Vire duas cartas por vez e encontre todos os pares escondidos no anfiteatro.',
    gameType: 'memory',
    rewardFood: 'banana',
    rewardQty: 2,
    mapX: 48,
    mapY: 46,
    accentColor: '#E5A500',
  },
  {
    id: 'missao_sons_jardim',
    title: 'Jardim dos Sons',
    zoneLabel: 'Jardim das Lanternas',
    domain: 'Consciência fonológica',
    objective: 'Relacionar palavras pela sílaba inicial e desenvolver leitura inicial.',
    instructions: 'Descubra qual palavra começa com o mesmo som inicial da palavra destacada.',
    gameType: 'phonology',
    rewardFood: 'strawberry',
    rewardQty: 2,
    mapX: 24,
    mapY: 70,
    accentColor: '#DC6819',
  },
  {
    id: 'missao_numeros_enseada',
    title: 'Pedras da Enseada',
    zoneLabel: 'Enseada Azul',
    domain: 'Matemática',
    objective: 'Consolidar contagem, comparação e soma simples com apoio visual.',
    instructions: 'Conte as conchas e pedras e escolha o número correto para atravessar a enseada.',
    gameType: 'math',
    rewardFood: 'melon',
    rewardQty: 2,
    mapX: 69,
    mapY: 76,
    accentColor: '#0B74B8',
  },
  {
    id: 'missao_logica_colina',
    title: 'Ponte das Sequências',
    zoneLabel: 'Colina Verde',
    domain: 'Raciocínio lógico',
    objective: 'Reconhecer padrões e antecipar o próximo item da sequência.',
    instructions: 'Observe a ordem das cores e formas e descubra o próximo elemento.',
    gameType: 'logic',
    rewardFood: 'carrot',
    rewardQty: 2,
    mapX: 54,
    mapY: 22,
    accentColor: '#1F8A5B',
  },
  {
    id: 'missao_emocoes_cabana',
    title: 'Varanda das Emoções',
    zoneLabel: 'Refúgio do Companheiro',
    domain: 'Desenvolvimento socioemocional',
    objective: 'Reconhecer sentimentos cotidianos e estratégias acolhedoras de cuidado.',
    instructions: 'Leia cada pequena história e escolha qual sentimento melhor combina com o momento.',
    gameType: 'emotion',
    rewardFood: 'seed',
    rewardQty: 2,
    mapX: 77,
    mapY: 36,
    accentColor: '#DC6819',
  },
  {
    id: 'missao_mem_trabalho_mirante',
    title: 'Mirante dos Códigos',
    zoneLabel: 'Mirante Norte',
    domain: 'Memória de trabalho',
    objective: 'Reter e inverter ou recuperar pequenas sequências de números e palavras.',
    instructions: 'Leia a pista do mirante com atenção e escolha a sequência correta solicitada.',
    gameType: 'working_memory',
    rewardFood: 'banana',
    rewardQty: 2,
    mapX: 36,
    mapY: 24,
    accentColor: '#0B74B8',
  },
  {
    id: 'missao_escrita_palavras',
    title: 'Oficina das Letras',
    zoneLabel: 'Vila das Palavras',
    domain: 'Escrita',
    objective: 'Completar sílabas e identificar a grafia adequada de palavras cotidianas.',
    instructions: 'Observe a palavra incompleta e escolha a sílaba ou letra que completa a escrita.',
    gameType: 'writing',
    rewardFood: 'strawberry',
    rewardQty: 2,
    mapX: 46,
    mapY: 73,
    accentColor: '#E5A500',
  },
  {
    id: 'missao_percepcao_farol',
    title: 'Farol das Formas',
    zoneLabel: 'Farol da Costa',
    domain: 'Percepção visual',
    objective: 'Discriminar orientação espacial, posição e figura-fundo.',
    instructions: 'Compare o modelo exibido no farol com as opções e aponte a correspondência exata.',
    gameType: 'visual_perception',
    rewardFood: 'melon',
    rewardQty: 2,
    mapX: 83,
    mapY: 56,
    accentColor: '#1F8A5B',
  },
  {
    id: 'missao_executivas_trilha',
    title: 'Planejando a Mochila',
    zoneLabel: 'Clube dos Exploradores',
    domain: 'Funções executivas',
    objective: 'Estimular planejamento, ordenação de passos e controle inibitório.',
    instructions: 'Escolha o melhor passo seguinte para organizar a aventura com calma e estratégia.',
    gameType: 'executive',
    rewardFood: 'apple',
    rewardQty: 2,
    mapX: 64,
    mapY: 52,
    accentColor: '#DC6819',
  },
];

export const DEVELOPMENT_AREAS = [
  'Atenção',
  'Memória',
  'Memória de trabalho',
  'Linguagem',
  'Consciência fonológica',
  'Leitura',
  'Escrita',
  'Matemática',
  'Raciocínio lógico',
  'Funções executivas',
  'Percepção visual',
  'Coordenação motora',
  'Desenvolvimento socioemocional',
];

export function computePetStage(xp: number): number {
  if (xp >= 260) return 5;
  if (xp >= 170) return 4;
  if (xp >= 95) return 3;
  if (xp >= 40) return 2;
  return 1;
}

export function getStageLabel(stage: number): string {
  const labels = [
    '',
    'Semente da Aventura',
    'Explorador Curioso',
    'Amigo das Trilhas',
    'Guardião da Ilha',
    'Estrela Saluve',
  ];
  return labels[Math.min(Math.max(stage, 1), 5)];
}
