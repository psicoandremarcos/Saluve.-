export type QuestionType = 'single' | 'multi' | 'frequency' | 'text';

export interface AnamnesisQuestion {
  id: string;
  label: string;
  type: QuestionType;
  options?: string[];
  minAgeYears?: number;
  placeholder?: string;
  helper?: string;
}

export interface AnamnesisStageDef {
  number: number;
  title: string;
  shortTitle: string;
  description: string;
  defaultSource: 'familia' | 'documento' | 'observacao_profissional';
  questions: AnamnesisQuestion[];
}

const STANDARD_EXTRA_OPTS = [
  'Não sabe informar',
  'Não se aplica',
  'Prefere não responder',
];

const FREQUENCY_OPTS = [
  'Nunca',
  'Raramente',
  'Às vezes',
  'Frequentemente',
  'Sempre',
  'Não sabe informar',
  'Não se aplica',
];

export const ANAMNESIS_STAGES: AnamnesisStageDef[] = [
  {
    number: 1,
    title: 'Identificação e contexto familiar',
    shortTitle: 'Identificação',
    description: 'Dados do ambiente familiar e pessoas de referência da criança ou adolescente.',
    defaultSource: 'familia',
    questions: [
      {
        id: 'composicao_familiar',
        label: 'Composição familiar atual',
        type: 'single',
        options: [
          'Reside com mãe e pai',
          'Reside com um dos responsáveis (monoparental)',
          'Guarda compartilhada (duas residências)',
          'Reside com avós ou outros familiares',
          'Família recomposta / adotiva / acolhedora',
          'Outro',
          ...STANDARD_EXTRA_OPTS,
        ],
      },
      {
        id: 'pessoas_residencia',
        label: 'Pessoas com quem reside (múltipla escolha)',
        type: 'multi',
        options: [
          'Mãe',
          'Pai',
          'Irmão(s) / Irmã(s)',
          'Avós',
          'Padrasto / Madrasta',
          'Tios / Primos',
          'Outro',
          'Prefere não responder',
        ],
      },
      {
        id: 'contexto_relevante',
        label: 'Mudanças ou contextos relevantes recentes',
        type: 'multi',
        options: [
          'Sem mudanças recentes significativas',
          'Nascimento de irmão(ã)',
          'Separação ou reorganização familiar',
          'Mudança de casa ou cidade',
          'Mudança de escola',
          'Perda / luto na família',
          'Rotina estável e previsível',
          'Outro',
          ...STANDARD_EXTRA_OPTS,
        ],
      },
    ],
  },
  {
    number: 2,
    title: 'Queixa principal e histórico da dificuldade',
    shortTitle: 'Queixa principal',
    description: 'Motivo da procura, ambientes em que ocorrem os desafios e impacto na rotina.',
    defaultSource: 'familia',
    questions: [
      {
        id: 'motivo_procura',
        label: 'Quem encaminhou ou motivou a procura',
        type: 'single',
        options: [
          'Iniciativa da própria família',
          'Indicação escolar / pedagógica',
          'Encaminhamento médico (pediatra / neuropediatra)',
          'Encaminhamento de outro profissional (fono, TO, psicólogo)',
          'Outro',
          ...STANDARD_EXTRA_OPTS,
        ],
      },
      {
        id: 'dificuldades_percebidas',
        label: 'Principais dificuldades percebidas',
        type: 'multi',
        options: [
          'Atenção e concentração',
          'Leitura e decodificação',
          'Escrita e ortografia',
          'Matemática e raciocínio lógico',
          'Linguagem e comunicação',
          'Comportamento e regulação emocional',
          'Interação social e brincadeira',
          'Organização e rotina de estudos',
          'Coordenação motora',
          'Outro',
        ],
      },
      {
        id: 'inicio_dificuldades',
        label: 'Quando as dificuldades passaram a ser notadas',
        type: 'single',
        options: [
          'Antes dos 3 anos',
          'Na Educação Infantil (3 a 5 anos)',
          'No início do Fundamental I (1º ao 3º ano)',
          'Do 4º ao 5º ano',
          'Nos anos finais / Ensino Médio',
          'Após mudança escolar ou evento específico',
          ...STANDARD_EXTRA_OPTS,
        ],
      },
      {
        id: 'ambientes',
        label: 'Em quais ambientes as dificuldades aparecem',
        type: 'multi',
        options: ['Em casa', 'Na escola', 'Em atividades coletivas / lazer', 'Em tarefas de estudo', 'Em todos os contextos', 'Não sabe informar'],
      },
      {
        id: 'impacto_rotina',
        label: 'Impacto percebido na rotina e aprendizagem',
        type: 'single',
        options: ['Leve', 'Moderado', 'Acentuado', 'Varia conforme o contexto', ...STANDARD_EXTRA_OPTS],
      },
    ],
  },
  {
    number: 3,
    title: 'Histórico gestacional',
    shortTitle: 'Gestação',
    description: 'Informações relatadas pela família ou constantes em documentação pré-natal.',
    defaultSource: 'familia',
    questions: [
      {
        id: 'planejamento',
        label: 'Planejamento da gestação',
        type: 'single',
        options: ['Planejada', 'Não planejada, acolhida', 'Acompanhada desde o início', ...STANDARD_EXTRA_OPTS],
      },
      {
        id: 'prenatal',
        label: 'Acompanhamento pré-natal',
        type: 'single',
        options: ['Completo e regular', 'Parcial / irregular', 'Não realizado', ...STANDARD_EXTRA_OPTS],
      },
      {
        id: 'intercorrencias_gestacao',
        label: 'Intercorrências relatadas na gestação',
        type: 'multi',
        options: [
          'Sem intercorrências relatadas',
          'Hipertensão / pré-eclâmpsia',
          'Diabetes gestacional',
          'Infecções ou febre prolongada',
          'Repouso absoluto / ameaça de parto prematuro',
          'Estresse emocional intenso',
          'Outro',
          ...STANDARD_EXTRA_OPTS,
        ],
      },
      {
        id: 'medicamentos_gestacao',
        label: 'Uso de medicamentos durante a gestação',
        type: 'single',
        options: [
          'Apenas vitaminas / suplementos prescritos',
          'Uso de medicação contínua sob orientação médica',
          'Não utilizou medicamentos',
          'Outro',
          ...STANDARD_EXTRA_OPTS,
        ],
      },
    ],
  },
  {
    number: 4,
    title: 'Nascimento e período neonatal',
    shortTitle: 'Nascimento',
    description: 'Tipo de parto, idade gestacional, peso e necessidade de cuidados especiais.',
    defaultSource: 'documento',
    questions: [
      {
        id: 'tipo_parto',
        label: 'Tipo de parto',
        type: 'single',
        options: ['Normal / vaginal', 'Cesárea eletiva', 'Cesárea de urgência', 'Parto instrumentado (fórceps/vácuo)', ...STANDARD_EXTRA_OPTS],
      },
      {
        id: 'idade_gestacional',
        label: 'Idade gestacional',
        type: 'single',
        options: ['A termo (37 a 41 semanas)', 'Prematuro tardio (34 a 36 semanas)', 'Prematuro (< 34 semanas)', 'Pós-termo (≥ 42 semanas)', ...STANDARD_EXTRA_OPTS],
      },
      {
        id: 'peso_nascer',
        label: 'Peso ao nascer (faixa aproximada)',
        type: 'single',
        options: ['Abaixo de 1.500 g', '1.500 g a 2.499 g', '2.500 g a 3.999 g', '4.000 g ou mais', ...STANDARD_EXTRA_OPTS],
      },
      {
        id: 'cuidados_especiais',
        label: 'Necessidade de cuidados neonatais especiais',
        type: 'multi',
        options: [
          'Alta hospitalar regular (sem intercorrências)',
          'Fototerapia / icterícia',
          'Internação em UTI / UCI neonatal',
          'Suporte respiratório / oxigênio',
          'Dificuldade inicial de sucção / amamentação',
          'Outro',
          ...STANDARD_EXTRA_OPTS,
        ],
      },
    ],
  },
  {
    number: 5,
    title: 'Desenvolvimento neuropsicomotor',
    shortTitle: 'Neuropsicomotor',
    description: 'Marcos motores e evolução da coordenação e autonomia física.',
    defaultSource: 'familia',
    questions: [
      {
        id: 'sustentacao_cabeca',
        label: 'Sustentação da cabeça',
        type: 'single',
        options: ['No período esperado (até 4 meses)', 'Após 4 meses', ...STANDARD_EXTRA_OPTS],
      },
      {
        id: 'sentar',
        label: 'Sentou sem apoio',
        type: 'single',
        options: ['No período esperado (6 a 8 meses)', 'Após 8 meses', ...STANDARD_EXTRA_OPTS],
      },
      {
        id: 'engatinhar',
        label: 'Engatinhou',
        type: 'single',
        options: ['Sim, antes de andar', 'Não engatinhou (passou direto a andar)', 'Forma atípica de deslocamento', ...STANDARD_EXTRA_OPTS],
      },
      {
        id: 'andar',
        label: 'Início da marcha (andou sem apoio)',
        type: 'single',
        options: ['Até 12 meses', 'Entre 13 e 18 meses', 'Após 18 meses', ...STANDARD_EXTRA_OPTS],
      },
      {
        id: 'coordenacao_motora',
        label: 'Coordenação motora atual (fina e ampla)',
        type: 'multi',
        options: [
          'Boa coordenação ampla (corre, salta, equilibra)',
          'Dificuldade em atividades esportivas / equilíbrio',
          'Pega funcional no lápis / tesoura',
          'Dificuldade em recorte, escrita ou abotoar',
          'Quedas ou esbarrões frequentes',
          'Outro',
          ...STANDARD_EXTRA_OPTS,
        ],
      },
    ],
  },
  {
    number: 6,
    title: 'Linguagem e comunicação',
    shortTitle: 'Linguagem',
    description: 'Expressão, compreensão verbal e não verbal e comunicação funcional.',
    defaultSource: 'familia',
    questions: [
      {
        id: 'inicio_fala',
        label: 'Início das primeiras palavras com sentido',
        type: 'single',
        options: ['Por volta de 12 meses', 'Entre 13 e 24 meses', 'Após 24 meses', 'Ainda não utiliza fala verbal funcional', ...STANDARD_EXTRA_OPTS],
      },
      {
        id: 'comunicacao_funcional',
        label: 'Formas de comunicação predominantes',
        type: 'multi',
        options: [
          'Fala espontânea com frases completas',
          'Palavras isoladas ou frases curtas',
          'Gestos, apontar e expressões faciais',
          'Comunicação alternativa (CAA / pranchas)',
          'Ecolalia (repetição de falas ou vídeos)',
          'Outro',
        ],
      },
      {
        id: 'compreensao_instrucoes',
        label: 'Compreende instruções simples e combinadas no dia a dia',
        type: 'frequency',
        options: FREQUENCY_OPTS,
      },
      {
        id: 'expressa_necessidades',
        label: 'Consegue expressar desejos, desconfortos e necessidades',
        type: 'frequency',
        options: FREQUENCY_OPTS,
      },
    ],
  },
  {
    number: 7,
    title: 'Interação social e brincadeira',
    shortTitle: 'Social e brincar',
    description: 'Vínculos com adultos e pares, brincadeira simbólica e compartilhada.',
    defaultSource: 'familia',
    questions: [
      {
        id: 'interacao_adultos',
        label: 'Interação com adultos familiares e cuidadores',
        type: 'single',
        options: ['Busca contato e interage com facilidade', 'Interage seletivamente com pessoas próximas', 'Prefere ficar isolado(a) na maior parte do tempo', ...STANDARD_EXTRA_OPTS],
      },
      {
        id: 'interacao_criancas',
        label: 'Interação com outras crianças da mesma faixa etária',
        type: 'single',
        options: ['Participa ativamente e faz amizades', 'Brinca ao lado (brincadeira paralela)', 'Tem dificuldade em iniciar ou manter trocas', 'Evita contato em grupos', ...STANDARD_EXTRA_OPTS],
      },
      {
        id: 'brincadeira_simbolica',
        label: 'Brincadeira simbólica (faz de conta)',
        type: 'frequency',
        options: FREQUENCY_OPTS,
      },
      {
        id: 'brincadeira_compartilhada',
        label: 'Interesse por jogos com regras e atividades coletivas',
        type: 'frequency',
        options: FREQUENCY_OPTS,
      },
    ],
  },
  {
    number: 8,
    title: 'Aspectos cognitivos e funções executivas',
    shortTitle: 'Funções executivas',
    description: 'Atenção, memória, planejamento, organização, flexibilidade e persistência.',
    defaultSource: 'familia',
    questions: [
      { id: 'atencao', label: 'Mantém atenção em atividades propostas até o fim', type: 'frequency', options: FREQUENCY_OPTS },
      { id: 'memoria', label: 'Lembra de orientações, histórias e rotinas recentes', type: 'frequency', options: FREQUENCY_OPTS },
      { id: 'planejamento', label: 'Planeja e organiza etapas para tarefas do cotidiano', type: 'frequency', options: FREQUENCY_OPTS },
      { id: 'flexibilidade', label: 'Lida bem com mudanças inesperadas de rotina ou plano', type: 'frequency', options: FREQUENCY_OPTS },
      { id: 'persistencia', label: 'Persiste diante de desafios sem desistir rapidamente', type: 'frequency', options: FREQUENCY_OPTS },
    ],
  },
  {
    number: 9,
    title: 'Aspectos emocionais e comportamentais',
    shortTitle: 'Emocional',
    description: 'Regulação emocional, tolerância à frustração e estratégias adotadas pela família.',
    defaultSource: 'familia',
    questions: [
      { id: 'regulacao_frustracao', label: 'Apresenta dificuldade intensa para lidar com frustrações ("nãos" ou erros)', type: 'frequency', options: FREQUENCY_OPTS },
      { id: 'ansiedade', label: 'Demonstra preocupação excessiva, insegurança ou ansiedade', type: 'frequency', options: FREQUENCY_OPTS },
      { id: 'agitacao', label: 'Agitação motora ou dificuldade em permanecer sentado(a) quando necessário', type: 'frequency', options: FREQUENCY_OPTS },
      { id: 'impulsividade', label: 'Age ou responde antes de ouvir toda a instrução / espera de vez', type: 'frequency', options: FREQUENCY_OPTS },
      {
        id: 'estrategias_familia',
        label: 'Estratégias que costumam ajudar a acalmar e organizar',
        type: 'multi',
        options: [
          'Acolhimento verbal / conversa calma',
          'Antecipação visual da rotina',
          'Pausa em ambiente tranquilo',
          'Recursos sensoriais / abraço firme',
          'Brincadeira ou objeto de interesse',
          'Ainda em busca de estratégias eficazes',
          'Outro',
        ],
      },
    ],
  },
  {
    number: 10,
    title: 'Aspectos sensoriais',
    shortTitle: 'Sensorial',
    description: 'Respostas a sons, luz, texturas, toque e busca ou evitação de estímulos.',
    defaultSource: 'familia',
    questions: [
      { id: 'sons', label: 'Incômodo com sons altos ou específicos (secador, sirene, sala cheia)', type: 'frequency', options: FREQUENCY_OPTS },
      { id: 'luz', label: 'Sensibilidade acentuada à luz forte ou ambientes muito iluminados', type: 'frequency', options: FREQUENCY_OPTS },
      { id: 'texturas', label: 'Rejeição a texturas de roupas, etiquetas, massinhas ou areia', type: 'frequency', options: FREQUENCY_OPTS },
      { id: 'contato_fisico', label: 'Incômodo com toque inesperado ou abraços', type: 'frequency', options: FREQUENCY_OPTS },
      { id: 'busca_sensorial', label: 'Busca intensa por movimento (girar, pular, escalar, apertar objetos)', type: 'frequency', options: FREQUENCY_OPTS },
    ],
  },
  {
    number: 11,
    title: 'Alimentação, sono e autonomia',
    shortTitle: 'Rotina e autonomia',
    description: 'Hábitos alimentares, qualidade do sono e independência nas atividades diárias.',
    defaultSource: 'familia',
    questions: [
      {
        id: 'alimentacao',
        label: 'Perfil alimentar atual',
        type: 'single',
        options: ['Variada e tranquila', 'Seletividade leve (poucas recusas)', 'Seletividade moderada a acentuada', 'Dificuldades com texturas/temperaturas específicas', ...STANDARD_EXTRA_OPTS],
      },
      {
        id: 'sono',
        label: 'Qualidade do sono',
        type: 'single',
        options: ['Regular e reparador', 'Demora a iniciar o sono', 'Despertares frequentes durante a noite', 'Agitado / pesadelos frequentes', ...STANDARD_EXTRA_OPTS],
      },
      {
        id: 'autonomia_higiene',
        label: 'Realiza higiene pessoal com autonomia compatível com a idade',
        type: 'single',
        options: ['Independente', 'Com lembretes verbais', 'Com auxílio direto do adulto', ...STANDARD_EXTRA_OPTS],
      },
      {
        id: 'autonomia_pertences',
        label: 'Organiza materiais e pertences (mochila, brinquedos, quarto)',
        type: 'frequency',
        options: FREQUENCY_OPTS,
      },
    ],
  },
  {
    number: 12,
    title: 'Histórico escolar e aprendizagem',
    shortTitle: 'Escolar',
    description: 'Adaptação, frequência e habilidades de leitura, escrita e raciocínio (adaptado à etapa).',
    defaultSource: 'familia',
    questions: [
      {
        id: 'adaptacao_escolar',
        label: 'Adaptação e frequência escolar',
        type: 'single',
        options: ['Boa adaptação e frequência regular', 'Adaptação gradual com suporte', 'Resistência frequente para ir à escola', 'Ainda não frequenta instituição escolar', ...STANDARD_EXTRA_OPTS],
      },
      {
        id: 'leitura',
        label: 'Desenvolvimento da leitura (quando compatível com a etapa)',
        type: 'single',
        options: ['Ainda em fase pré-leitora', 'Reconhece letras/sílabas iniciais', 'Lê com lentidão ou trocas frequentes', 'Compreensão leitora em consolidação', 'Leitura fluente e compreensiva', ...STANDARD_EXTRA_OPTS],
        minAgeYears: 5,
      },
      {
        id: 'escrita',
        label: 'Desenvolvimento da escrita (quando compatível com a etapa)',
        type: 'single',
        options: ['Garatuja / pré-silábica', 'Silábica / alfabética inicial', 'Dificuldades ortográficas ou segmentação', 'Traçado ou organização espacial em desafio', 'Escrita compatível com a série', ...STANDARD_EXTRA_OPTS],
        minAgeYears: 5,
      },
      {
        id: 'matematica',
        label: 'Matemática e raciocínio quantitativo',
        type: 'single',
        options: ['Noções básicas de contagem e quantidade', 'Dificuldade com operações ou conceitos', 'Resolve problemas com apoio concreto', 'Desempenho compatível com a etapa', ...STANDARD_EXTRA_OPTS],
        minAgeYears: 4,
      },
      {
        id: 'relato_escola',
        label: 'Principais aspectos relatados pela escola',
        type: 'multi',
        options: [
          'Boa participação e engajamento',
          'Dificuldade para concluir tarefas no tempo',
          'Necessidade de mediação individual',
          'Dificuldades de relacionamento entre pares',
          'Queixas comportamentais / desatenção',
          'Sem relato formal até o momento',
          'Outro',
        ],
      },
    ],
  },
  {
    number: 13,
    title: 'Histórico de saúde e acompanhamentos',
    shortTitle: 'Saúde',
    description: 'Condições clínicas relatadas, medicações, terapias e documentos apresentados.',
    defaultSource: 'documento',
    questions: [
      {
        id: 'acompanhamentos',
        label: 'Acompanhamentos atuais ou anteriores',
        type: 'multi',
        options: [
          'Pediatria regular',
          'Neuropediatria / Psiquiatria infantil',
          'Fonoaudiologia',
          'Terapia Ocupacional',
          'Psicologia',
          'Psicopedagogia anterior',
          'Fisioterapia / Psicomotricidade',
          'Nenhum acompanhamento anterior',
        ],
      },
      {
        id: 'medicamentos_atuais',
        label: 'Uso atual de medicação contínua',
        type: 'single',
        options: ['Não faz uso', 'Sim, conforme prescrição médica (detalhar em observações)', ...STANDARD_EXTRA_OPTS],
      },
      {
        id: 'documentos',
        label: 'Documentos apresentados pela família',
        type: 'multi',
        options: [
          'Relatório escolar / parecer pedagógico',
          'Avaliação fonoaudiológica',
          'Avaliação psicológica / neuropsicológica',
          'Exames auditivos ou visuais recentes',
          'Laudo ou encaminhamento médico',
          'Caderneta de saúde da criança',
          'Nenhum documento apresentado nesta etapa',
        ],
      },
    ],
  },
  {
    number: 14,
    title: 'Histórico familiar',
    shortTitle: 'Hist. familiar',
    description: 'Aspectos de desenvolvimento e aprendizagem relatados na família.',
    defaultSource: 'familia',
    questions: [
      {
        id: 'aprendizagem_familia',
        label: 'Há relato de dificuldades de aprendizagem na família',
        type: 'multi',
        options: [
          'Não há relato conhecido',
          'Leitura / escrita / dislexia',
          'Atenção / hiperatividade',
          'Linguagem / fala tardia',
          'Neurodesenvolvimento / TEA',
          'Ansiedade / humor',
          'Outro',
          ...STANDARD_EXTRA_OPTS,
        ],
      },
    ],
  },
  {
    number: 15,
    title: 'Potencialidades, interesses e expectativas',
    shortTitle: 'Potencialidades',
    description: 'Pontos fortes, brincadeiras preferidas e objetivos da família (essencial para o Saluve Play).',
    defaultSource: 'familia',
    questions: [
      {
        id: 'interesses',
        label: 'Principais interesses e preferências da criança',
        type: 'multi',
        options: [
          'Jogos digitais e desafios interativos',
          'Desenho, pintura e artes manuais',
          'Música, ritmo e dança',
          'Construção (blocos, peças, quebra-cabeças)',
          'Histórias, livros e personagens',
          'Animais e natureza',
          'Esportes e atividades ao ar livre',
          'Ciências, números e lógica',
          'Outro',
        ],
      },
      {
        id: 'pontos_fortes',
        label: 'Pontos fortes percebidos pela família',
        type: 'multi',
        options: [
          'Curiosidade e vontade de aprender',
          'Boa memória visual ou auditiva',
          'Criatividade e imaginação',
          'Carinho e empatia',
          'Persistência quando motivado(a)',
          'Senso de humor',
          'Facilidade tecnológica',
          'Outro',
        ],
      },
      {
        id: 'expectativas',
        label: 'Principais expectativas dos responsáveis',
        type: 'multi',
        options: [
          'Avançar na leitura e escrita',
          'Melhorar atenção e autonomia nos estudos',
          'Fortalecer regulação emocional',
          'Ampliar comunicação e socialização',
          'Compreender melhor o perfil de aprendizagem',
          'Orientação para família e escola',
          'Outro',
        ],
      },
    ],
  },
  {
    number: 16,
    title: 'Observações gerais do profissional',
    shortTitle: 'Síntese',
    description: 'Impressões iniciais do profissional e pontos prioritários a aprofundar nas próximas sessões.',
    defaultSource: 'observacao_profissional',
    questions: [
      {
        id: 'prioridades_investigacao',
        label: 'Áreas indicadas para aprofundamento na avaliação',
        type: 'multi',
        options: [
          'Atenção e funções executivas',
          'Consciência fonológica, leitura e escrita',
          'Raciocínio lógico-matemático',
          'Linguagem expressiva e receptiva',
          'Interação social e comunicação',
          'Aspectos sensoriais e motores',
          'Aspectos socioemocionais',
          'Articulação com escola e outros especialistas',
        ],
      },
      {
        id: 'encaminhamento_inicial',
        label: 'Próximo passo planejado',
        type: 'single',
        options: [
          'Iniciar avaliação psicopedagógica estruturada',
          'Solicitar informações complementares à escola',
          'Aprofundar entrevista familiar em nova sessão',
          'Articular plano de intervenção individualizada',
          'Outro',
        ],
      },
    ],
  },
];

export function calculateAgeYears(birthDate?: string): number | null {
  if (!birthDate) return null;
  const dob = new Date(birthDate);
  if (Number.isNaN(dob.getTime())) return null;
  const now = new Date();
  let age = now.getFullYear() - dob.getFullYear();
  const m = now.getMonth() - dob.getMonth();
  if (m < 0 || (m === 0 && now.getDate() < dob.getDate())) age--;
  return age >= 0 ? age : null;
}

export function getSourceLabel(source?: string): string {
  if (source === 'documento') return 'Informação documental';
  if (source === 'observacao_profissional') return 'Observação direta do profissional';
  return 'Relato da família / responsáveis';
}
