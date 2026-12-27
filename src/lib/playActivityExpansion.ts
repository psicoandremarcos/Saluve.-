import type { ActivityCategoryId, ActivityContent, ActivityMechanic } from '../types/saluve';
import type { ActivitySeedTemplate } from './activitiesCatalog';

// Expansão Saluve Play: 36 atividades concretas por categoria (252 no total),
// geradas por motores parametrizados com bancos de conteúdo distintos por área.
// Cada atividade é um documento real em `activities` após o seed idempotente;
// estes modelos NÃO são contados como cadastrados até serem persistidos.

type ActivityFormat='choice'|'pair'|'sequence'|'build'|'guided';
interface Bank { categoryId: ActivityCategoryId; themes: string[]; pool: string[]; prompt: (t: string) => string; objective: string; }

const BANKS: Bank[] = [
 { categoryId:'linguagem_alfabetizacao', objective:'Desenvolver consciência fonológica, reconhecimento de letras, sílabas e leitura de palavras.',
   themes:['Família silábica','Letra inicial','Sílaba final','Rima sonora','Vogais em ação','Consoantes parceiras','Palavra escondida','Som que começa','Sílabas em ordem','Leitura de palavras','Frase curta','Nome das coisas'],
   pool:['BA','BE','BI','BO','BU','CA','CE','CI','CO','CU','DA','DE','DI','DO','DU','FA','FE','FI','FO','FU','GA','GE','GI','GO','GU','LA','LE','LI','LO','LU','MA','ME','MI','MO','MU','BOLA','CASA','DADO','FOCA','GATO','LUA'],
   prompt:t=>`Ouça o som e toque em "${t}".` },
 { categoryId:'matematica', objective:'Construir senso numérico, contagem, comparação de quantidades e operações iniciais.',
   themes:['Contagem visual','Número e quantidade','Maior e menor','Sequência numérica','Somar brincando','Tirar e contar','Dobro e metade','Dezenas','Antes e depois','Pares e ímpares','Medidas do dia a dia','Problemas com objetos'],
   pool:['1','2','3','4','5','6','7','8','9','10','11','12','13','14','15','16','17','18','19','20','21','22','24','25','27','30','32','35','40','45','50','60','70','80','90','100'],
   prompt:t=>`Toque no número ${t}.` },
 { categoryId:'raciocinio_logico', objective:'Estimular classificação, padrões, dedução simples e resolução de problemas.',
   themes:['Classifique por cor','Classifique por forma','Complete o padrão','O que vem depois','Grupo que combina','Diferente do grupo','Causa e efeito','Ordene tamanhos','Regra secreta','Caminho lógico','Verdadeiro ou falso','Problema da floresta'],
   pool:['círculo vermelho','quadrado azul','triângulo verde','estrela amarela','coração rosa','losango roxo','círculo azul','quadrado verde','triângulo vermelho','estrela azul','coração verde','losango amarelo','grande','pequeno','alto','baixo','antes','depois','dentro','fora','em cima','embaixo','perto','longe','igual','diferente','par','ímpar','primeiro','último','meio','começo','fim','todos','nenhum','alguns'],
   prompt:t=>`Encontre: ${t}.` },
 { categoryId:'atencao_memoria', objective:'Fortalecer atenção seletiva, memória de trabalho e velocidade de busca visual.',
   themes:['Memória de pares','Encontre o igual','Elemento ausente','Atenção seletiva','Lembre a ordem','Caça ao detalhe','O que mudou','Sequência lembrada','Foco no alvo','Memória de sons','Varredura visual','Repetição atenta'],
   pool:['sol','lua','estrela','nuvem','chuva','arco-íris','árvore','flor','folha','rio','montanha','praia','barco','peixe','pássaro','borboleta','abelha','formiga','caracol','tartaruga','raposa','coelho','capivara','ouriço','maçã','banana','uva','pera','laranja','morango','bola','casa','livro','lápis','chave','relógio'],
   prompt:t=>`Guarde na memória e toque em "${t}".` },
 { categoryId:'percepcao_visual', objective:'Desenvolver discriminação visual, figura-fundo, orientação espacial e formas.',
   themes:['Quebra-cabeça de formas','Figura e fundo','Diferenças visuais','Formas geométricas','Cores e tons','Posição no espaço','Completa a imagem','Rotação de formas','Sombras que combinam','Tamanhos relativos','Linhas e contornos','Olho atento'],
   pool:['círculo','quadrado','triângulo','retângulo','estrela','coração','losango','oval','pentágono','hexágono','vermelho','azul','verde','amarelo','laranja','roxo','rosa','marrom','preto','branco','cinza','dourado','prateado','turquesa','esquerda','direita','centro','canto','borda','meio','topo','base','frente','atrás','lado','diagonal'],
   prompt:t=>`Olhe com atenção e toque em "${t}".` },
 { categoryId:'jogos_palavras', objective:'Ampliar vocabulário, formação de palavras, rimas e compreensão de frases.',
   themes:['Monte a palavra','Caça-palavras','Palavras que rimam','Letras embaralhadas','Família de palavras','Significado certo','Frase completa','Palavra intrusa','Sinônimos amigos','Antônimos','História em ordem','Pergunta da história'],
   pool:['sol','mar','lua','rio','flor','casa','bola','gato','pato','rato','sapo','foca','vaca','mesa','cadeira','janela','porta','livro','caderno','escola','amigo','família','parque','praia','campo','cidade','ponte','trem','avião','barco','bicicleta','bola de gude','pipoca','sorvete','bolo','suco'],
   prompt:t=>`Encontre a palavra "${t}".` },
 { categoryId:'socioemocional_funcional', objective:'Promover reconhecimento de emoções, habilidades sociais e autonomia funcional.',
   themes:['Emoções no rosto','Como me sinto','Pedir ajuda','Esperar a vez','Compartilhar','Rotina da manhã','Higiene e cuidado','Segurança em casa','Amizade e respeito','Resolver conflitos','Escolhas saudáveis','Autonomia no dia a dia'],
   pool:['alegria','tristeza','medo','raiva','calma','surpresa','vergonha','orgulho','saudade','gratidão','esperança','cansaço','fome','sede','sono','dor','conforto','segurança','carinho','respeito','paciência','coragem','gentileza','cooperação','escuta','diálogo','desculpa','obrigado','por favor','com licença','ajuda','partilha','espera','cuidado','atenção','confiança'],
   prompt:t=>`Toque em "${t}".` },
];

const MECHANICS: Array<{mechanic:ActivityMechanic; format:ActivityFormat; skill:string; label:string; instruction:string}> = [
 {mechanic:'tap_select',format:'choice',skill:'Atenção seletiva — localizar',label:'Toque e escolha',instruction:'Toque na opção correta.'},
 {mechanic:'drag_drop',format:'choice',skill:'Associação — arrastar',label:'Arraste para o lugar',instruction:'Arraste a peça correta para a área indicada (ou toque nela).'},
 {mechanic:'match_pairs',format:'pair',skill:'Memória — pares e associação',label:'Associe os pares',instruction:'Ligue cada item ao seu par.'},
 {mechanic:'sequence_order',format:'sequence',skill:'Sequência e ordenação',label:'Organize a sequência',instruction:'Coloque os itens na ordem certa.'},
 {mechanic:'pattern_complete',format:'sequence',skill:'Padrão e sequência lógica',label:'Complete o padrão',instruction:'Observe o padrão e complete a sequência.'},
 {mechanic:'word_build',format:'build',skill:'Formação e embaralha de palavras',label:'Monte com peças',instruction:'Use as peças para montar a resposta.'},
 {mechanic:'memory',format:'pair',skill:'Memória visual de pares',label:'Jogo da memória',instruction:'Lembre onde está cada par.'},
 {mechanic:'classify',format:'choice',skill:'Classificação lógica',label:'Classifique',instruction:'Escolha o item que pertence ao grupo.'},
 {mechanic:'count_build',format:'build',skill:'Número-quantidade e contagem',label:'Conte e monte',instruction:'Conte e monte a quantidade pedida.'},
 {mechanic:'guided_story',format:'guided',skill:'Linguagem e compreensão guiada',label:'História guiada',instruction:'Siga os passos da história e responda.'},
];

const rotate=(pool:string[],start:number,count:number)=>Array.from({length:count},(_,k)=>pool[(start+k)%pool.length]);
const DIFF=['facil','medio','desafiador'] as const;
const SENSORY={lowStimulus:false,reduceSounds:false,visualSupport:true,shortInstructions:true};

export const PLAY_EXPANSION_TEMPLATES: ActivitySeedTemplate[] = BANKS.flatMap((bank,catIdx)=>
 Array.from({length:36},(_,i)=>{
  const theme=bank.themes[i%bank.themes.length];
  const level=Math.floor(i/12); // 0,1,2 dificuldade gradual
  const mech=MECHANICS[(i+catIdx)%MECHANICS.length];
  const count=5+level; // 5..7 itens
  const items=rotate(bank.pool,(i*5+catIdx*3)%bank.pool.length,count);
  const answer=items[level%items.length];
  const rounds=[0,1,2].map(r=>{
    const roundItems=rotate(bank.pool,(i*5+catIdx*3+r*7)%bank.pool.length,count);
    const roundAnswer=roundItems[(level+r)%roundItems.length];
    return { prompt:bank.prompt(roundAnswer), options:roundItems, answer:roundAnswer,
      sequence:roundItems.slice(0,4),
      pairs:roundItems.slice(0,3).map((left,k)=>({left,right:roundItems[(k+1)%roundItems.length]})) };
  });
  const content:ActivityContent={ format:mech.format, prompt:bank.prompt(answer), items, answer,
    rewardCoins:5+level*5, mechanic:mech.mechanic, rounds,
    feedback:`Muito bem! Você trabalhou ${theme.toLowerCase()} com ${items.join(', ')}.`,
    completionCriteria:'Concluir as 3 rodadas da atividade; o desempenho (acertos, tentativas e tempo) é registrado em activity_results.',
    skillTags:[bank.categoryId,mech.mechanic,theme] };
  return { templateId:`play230-${bank.categoryId}-${String(i+1).padStart(2,'0')}`,
    title:`${theme}: ${items[0]} e ${items[1]} — ${mech.label}`,
    category:bank.categoryId, skillArea:`${mech.skill} · ${theme}`.slice(0,80),
    difficulty:DIFF[level], objective:`${bank.objective} Foco desta atividade: ${theme.toLowerCase()} com ${items.join(', ')}.`,
    instructions:`${mech.instruction} ${bank.prompt(answer)} São 3 rodadas; tente com calma, sem pressa.`,
    ageRange:`${3+level}-${6+level*2} anos`, theme, sensoryProfile:SENSORY, targetConditions:[], content };
 }));

export const PLAY_EXPANSION_COUNT=PLAY_EXPANSION_TEMPLATES.length;
