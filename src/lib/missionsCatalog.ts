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
  transparent?: boolean;
}

export const PET_SPECIES_LIST: PetSpeciesDef[] = [
  {
    id: 'fox',
    label: 'Raposa Exploradora',
    description: 'Curiosa, atenta aos detalhes e apaixonada por trilhas de descoberta.',
    image: '/assets/mascots/raposa_exploradora.png',
    accent: '#DC6819',
    transparent: true,
  },
  {
    id: 'turtle',
    label: 'Tartaruga Guardiã',
    description: 'Calma, persistente e adora avançar cada desafio no próprio ritmo.',
    image: '/assets/mascots/tartaruga_guardia.png',
    accent: '#1F8A5B',
    transparent: true,
  },
  {
    id: 'bird',
    label: 'Bem-te-vi da Ilha',
    description: 'Alegre, comunicativo e pronto para cantar a cada nova conquista.',
    image: '/assets/mascots/bem_te_vi.png',
    accent: '#0B74B8',
    transparent: true,
  },
  {
    id: 'capybara',
    label: 'Capivara Acolhedora',
    description: 'Simpática, tranquila e muito acolhedora para explorar com calma.',
    image: '/assets/mascots/capivara_acolhedora.png',
    accent: '#8C5A3C',
    transparent: true,
  },
  {
    id: 'hedgehog',
    label: 'Ouriço Atento',
    description: 'Curioso, inteligente e observador, pronto para desvendar pistas na ilha.',
    image: '/assets/mascots/ourico_atento.png',
    accent: '#A66A2E',
    transparent: true,
  },
  {
    id: 'rabbit',
    label: 'Coelho Saltitante',
    description: 'Alegre, brincalhão e cheio de energia para comemorar cada salto.',
    image: '/assets/mascots/coelho_saltitante.png',
    accent: '#C98500',
    transparent: true,
  },
];

export const VALID_PET_SPECIES: PetSpecies[] = [
  'fox',
  'turtle',
  'bird',
  'capybara',
  'hedgehog',
  'rabbit',
];

const LEGACY_MASCOT_MARKER = '|m:';

/**
 * Remove qualquer sufixo legado `|m:...` ao exibir ou sanitizar o campo `accessory`.
 * Novos registros gravam SEMPRE apenas o ID do acessório em `accessory`.
 */
export function sanitizeAccessoryId(rawAccessory?: string): string {
  if (!rawAccessory) return 'none';
  const idx = rawAccessory.indexOf(LEGACY_MASCOT_MARKER);
  const clean = (idx >= 0 ? rawAccessory.slice(0, idx) : rawAccessory).trim();
  return (clean || 'none').slice(0, 40);
}

/**
 * Apenas para leitura/exibição compatível com registros antigos gravados antes da
 * liberação dos 6 IDs em `firestore.rules`. Não executa nenhuma gravação automática.
 */
export function resolveLegacyPetDisplay(
  storedSpecies: string,
  storedAccessory?: string
): { species: PetSpecies; accessory: string; isLegacyEncoded: boolean } {
  const cleanAccessory = sanitizeAccessoryId(storedAccessory);

  if (storedAccessory && storedAccessory.includes(LEGACY_MASCOT_MARKER)) {
    const tag = storedAccessory
      .slice(storedAccessory.indexOf(LEGACY_MASCOT_MARKER) + LEGACY_MASCOT_MARKER.length)
      .trim();
    const mapped: PetSpecies | null =
      tag === 'bunny'
        ? 'rabbit'
        : VALID_PET_SPECIES.includes(tag as PetSpecies)
          ? (tag as PetSpecies)
          : null;
    if (mapped) {
      return { species: mapped, accessory: cleanAccessory, isLegacyEncoded: true };
    }
  }

  const normalizedSpecies: PetSpecies =
    storedSpecies === 'bunny'
      ? 'rabbit'
      : VALID_PET_SPECIES.includes(storedSpecies as PetSpecies)
        ? (storedSpecies as PetSpecies)
        : 'fox';

  return {
    species: normalizedSpecies,
    accessory: cleanAccessory,
    isLegacyEncoded: storedSpecies === 'bunny',
  };
}

export const PET_ACCESSORIES: { id: string; label: string; iconName: AccessoryIconName; color: string }[] = [
  { id: 'none', label: 'Visual natural', iconName: 'none', color: '#506575' },
  { id: 'scarf_leaf', label: 'Lenço folha verde', iconName: 'leaf', color: '#1F8A5B' },
  { id: 'sun_hat', label: 'Chapéu explorador', iconName: 'crown', color: '#C98500' },
  { id: 'blue_ribbon', label: 'Laço brisa azul', iconName: 'ribbon', color: '#0B74B8' },
  { id: 'gold_star', label: 'Broche estrela solar', iconName: 'star', color: '#DC6819' },
  { id: 'explorer_scarf_red', label: 'Lenço aventura coral', iconName: 'ribbon', color: '#DC2626' },
  { id: 'flower_crown', label: 'Coroa de flores', iconName: 'leaf', color: '#D97706' },
  { id: 'forest_cape', label: 'Capa da floresta', iconName: 'star', color: '#166534' },
  { id: 'cozy_vest', label: 'Colete quentinho', iconName: 'star', color: '#C98500' },
  { id: 'sky_poncho', label: 'Poncho brisa azul', iconName: 'ribbon', color: '#0B74B8' },
];

export const PET_DECORATIONS = [
  { id: 'meadow', label: 'Clareira ensolarada', bgClass: 'from-[#F0F9F4] via-[#FFF9EC] to-[#F7F8F5]' },
  { id: 'orchard', label: 'Pomar das frutas', bgClass: 'from-[#FFF4EC] via-[#FFFBEB] to-[#F0FDF4]' },
  { id: 'cove', label: 'Enseada tranquila', bgClass: 'from-[#EBF6FC] via-[#F0F9FF] to-[#F7F8F5]' },
  { id: 'lanterns', label: 'Jardim das lanternas', bgClass: 'from-[#FEF3C7] via-[#FFEDD5] to-[#FFFBEB]' },
];

export type EducationalCategoryId =
  | 'linguagem'
  | 'fonologica'
  | 'letras_sons'
  | 'silabas'
  | 'palavras'
  | 'leitura'
  | 'memoria'
  | 'atencao'
  | 'logica'
  | 'percepcao';

export type EducationalCategoryIconName =
  | 'book'
  | 'volume'
  | 'type'
  | 'puzzle'
  | 'spell'
  | 'read'
  | 'brain'
  | 'eye'
  | 'logic'
  | 'scan';

export interface EducationalCategoryDef {
  id: EducationalCategoryId;
  label: string;
  shortLabel: string;
  color: string;
  iconName: EducationalCategoryIconName;
}

export const EDUCATIONAL_CATEGORIES: EducationalCategoryDef[] = [
  { id: 'linguagem', label: 'Linguagem e alfabetização', shortLabel: 'Linguagem', color: '#DC6819', iconName: 'book' },
  { id: 'fonologica', label: 'Consciência fonológica', shortLabel: 'Fonológica', color: '#C4550E', iconName: 'volume' },
  { id: 'letras_sons', label: 'Letras e sons', shortLabel: 'Letras e sons', color: '#0B74B8', iconName: 'type' },
  { id: 'silabas', label: 'Formação de sílabas', shortLabel: 'Sílabas', color: '#1F8A5B', iconName: 'puzzle' },
  { id: 'palavras', label: 'Formação de palavras', shortLabel: 'Palavras', color: '#DC6819', iconName: 'spell' },
  { id: 'leitura', label: 'Leitura e compreensão', shortLabel: 'Leitura', color: '#B45309', iconName: 'read' },
  { id: 'memoria', label: 'Memória', shortLabel: 'Memória', color: '#D97706', iconName: 'brain' },
  { id: 'atencao', label: 'Atenção', shortLabel: 'Atenção', color: '#1F8A5B', iconName: 'eye' },
  { id: 'logica', label: 'Raciocínio lógico', shortLabel: 'Lógica', color: '#0B74B8', iconName: 'logic' },
  { id: 'percepcao', label: 'Percepção visual', shortLabel: 'Percepção visual', color: '#0D9488', iconName: 'scan' },
];

export type MissionGameType =
  | 'memory'
  | 'attention'
  | 'phonology'
  | 'letters_sounds'
  | 'syllables'
  | 'word_building'
  | 'reading'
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
  categories?: EducationalCategoryId[];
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
    id: 'missao_letras_sons',
    title: 'Trilha das Letras e Sons',
    zoneLabel: 'Vale das Vogais',
    domain: 'Letras e sons',
    categories: ['letras_sons', 'linguagem', 'fonologica'],
    objective: 'Associar grafemas iniciais aos sons correspondentes em palavras familiares.',
    instructions: 'Observe a letra ou som pedido e toque na opção que combina com a palavra.',
    gameType: 'letters_sounds',
    rewardFood: 'apple',
    rewardQty: 2,
    mapX: 16,
    mapY: 52,
    accentColor: '#0B74B8',
  },
  {
    id: 'missao_formacao_silabas',
    title: 'Ilha das Sílabas',
    zoneLabel: 'Ponte Sonora',
    domain: 'Formação de sílabas',
    categories: ['silabas', 'linguagem', 'fonologica'],
    objective: 'Unir consoantes e vogais para construir sílabas simples com segurança.',
    instructions: 'Junte as letras em destaque e descubra qual sílaba elas formam.',
    gameType: 'syllables',
    rewardFood: 'banana',
    rewardQty: 2,
    mapX: 36,
    mapY: 54,
    accentColor: '#1F8A5B',
  },
  {
    id: 'missao_formacao_palavras',
    title: 'Construtor de Palavras',
    zoneLabel: 'Oficina Criativa',
    domain: 'Formação de palavras',
    categories: ['palavras', 'silabas', 'linguagem'],
    objective: 'Combinar sílabas conhecidas para montar palavras completas do cotidiano.',
    instructions: 'Olhe as sílabas apresentadas e escolha qual palavra completa se forma ao juntá-las.',
    gameType: 'word_building',
    rewardFood: 'carrot',
    rewardQty: 2,
    mapX: 59,
    mapY: 36,
    accentColor: '#DC6819',
  },
  {
    id: 'missao_leitura_compreensao',
    title: 'Cabana da Leitura',
    zoneLabel: 'Recanto das Histórias',
    domain: 'Leitura e compreensão',
    categories: ['leitura', 'linguagem'],
    objective: 'Ler pequenas frases ilustradas e compreender informações explícitas da história.',
    instructions: 'Leia o pequeno trecho com calma e escolha a resposta que combina com a história.',
    gameType: 'reading',
    rewardFood: 'seed',
    rewardQty: 2,
    mapX: 84,
    mapY: 75,
    accentColor: '#D97706',
  },
  {
    id: 'missao_foco_bosque',
    title: 'Trilha da Atenção',
    zoneLabel: 'Pomar da Ilha',
    domain: 'Atenção',
    categories: ['atencao', 'percepcao'],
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
    categories: ['memoria'],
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
    categories: ['fonologica', 'linguagem', 'letras_sons'],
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
    categories: ['logica', 'atencao'],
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
    categories: ['logica', 'percepcao'],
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
    categories: ['leitura', 'linguagem'],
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
    categories: ['memoria', 'atencao'],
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
    categories: ['palavras', 'silabas', 'linguagem'],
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
    categories: ['percepcao', 'atencao'],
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
    categories: ['logica', 'atencao'],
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

export function getSpeciesLabel(species: PetSpecies | string): string {
  const normalized = species === 'bunny' ? 'rabbit' : species;
  return PET_SPECIES_LIST.find((item) => item.id === normalized)?.label || 'Raposa Exploradora';
}
