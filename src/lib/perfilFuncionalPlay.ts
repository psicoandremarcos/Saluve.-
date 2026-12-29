import type { InstrumentoRastreamento } from './rastreamentoInstrumentos';
import { perguntasNumeradas, progressoRastreamento, type RespostasRastreamento } from './rastreamento';

// Perfil funcional individual: o Play trabalha com o que a crianca precisa
// desenvolver (necessidades funcionais observadas item a item), nunca com o
// rotulo/hipotese do rastreamento. Duas criancas com o mesmo tema de
// rastreamento podem receber planos completamente diferentes.
export type NivelApoio = 'autonomo' | 'leve' | 'moderado' | 'intenso';
export interface NecessidadeFuncional { dominio: string; nivelApoio: NivelApoio; evidencias: string[]; origemSecoes: string[] }
export interface PerfilFuncional { necessidades: NecessidadeFuncional[]; pontosFortes: string[]; geradoDe: string[] }
export interface ParametrosPlay { dificuldade: 1 | 2 | 3 | 4 | 5; tempoMinutos: number; estimulosSimultaneos: number; pistas: 'nenhuma' | 'visual' | 'visual_e_sonora' | 'passo_a_passo'; pausaACadaMinutos: number; atividadesSugeridas: string[]; mascoteId: string }
export interface DesempenhoReal { acertosPercentual: number; tempoMedioSegundos: number; pistasUsadas: number; abandonos: number; sessoesConcluidas: number }
export const MASCOTES_PLAY = [
  { id: 'raposa', nome: 'Raposa Exploradora', papel: 'explorar e tentar de novo' },
  { id: 'coelho', nome: 'Coelho Saltitante', papel: 'ritmo calmo e pausas' },
  { id: 'bem-te-vi', nome: 'Bem-te-vi da Ilha', papel: 'pistas e planejamento' },
  { id: 'tartaruga', nome: 'Tartaruga Guardiã', papel: 'constancia sem pressa' },
  { id: 'ourico', nome: 'Ouriço Atento', papel: 'comunicacao e turnos' },
  { id: 'capivara', nome: 'Capivara Acolhedora', papel: 'acolhimento e regulacao' },
] as const;
const DOMINIO_POR_SECAO: Record<string, string> = {
  comunicacao: 'Comunicacao e turnos de conversa', brincadeira: 'Brincadeira compartilhada e imaginacao', flexibilidade: 'Flexibilidade diante de mudancas', sensorial: 'Tolerancia sensorial e participacao',
  atencao: 'Atencao sustentada', organizacao: 'Organizacao e memoria de trabalho', atividade: 'Regulacao do nivel de atividade', impulsos: 'Espera e controle de impulsos',
  oposicao: 'Aceitacao de orientacoes', irritabilidade: 'Tolerancia a frustracao', conflitos: 'Resolucao de conflitos e reparacao', impacto: 'Participacao na rotina',
  linguagem: 'Linguagem compreensiva e expressiva', motor: 'Motricidade ampla e fina', cognicao: 'Resolucao pratica de problemas', social: 'Socializacao e autonomia',
  leitura: 'Leitura', escrita: 'Escrita', matematica: 'Matematica', estudo: 'Habitos de estudo',
  regulacao: 'Regulacao emocional', relacoes: 'Relacoes com pares', rotina: 'Rotina, limites e transicoes',
  preocupacao: 'Manejo de preocupacoes', evitacao: 'Participacao em situacoes novas', corpo: 'Sono e sinais corporais de tensao',
  humor: 'Humor e interesse', sono: 'Sono, apetite e autocuidado', autoestima: 'Autoestima e vinculos', seguranca: 'Seguranca e rede de apoio',
};
const ATIVIDADE_POR_DOMINIO: Record<string, string> = {
  'Atencao sustentada': 'missao de foco visual com alvos graduais', 'Organizacao e memoria de trabalho': 'sequencia de passos com checklist visual',
  'Espera e controle de impulsos': 'jogo de esperar o sinal antes de agir', 'Regulacao do nivel de atividade': 'circuito motor com pausas programadas',
  'Comunicacao e turnos de conversa': 'dialogo com mascote alternando turnos', 'Flexibilidade diante de mudancas': 'missao com mudanca surpresa suave e previsivel',
  'Leitura': 'leitura guiada com pistas de contexto', 'Escrita': 'construcao de frases com banco de palavras', 'Matematica': 'problemas visuais com material concreto digital',
  'Regulacao emocional': 'respiracao guiada e escolha de estrategia de calma', 'Manejo de preocupacoes': 'mapa de preocupacoes e passos de enfrentamento gradual',
};
function nivelDeMedia(media: number, escalaInvertida: boolean): NivelApoio {
  // media 0..1 na escala do roteiro. Para escalas de realizacao, valores
  // altos indicam autonomia; para frequencia/intensidade, indicam apoio.
  const apoio = escalaInvertida ? 1 - media : media;
  return apoio >= 0.75 ? 'intenso' : apoio >= 0.5 ? 'moderado' : apoio >= 0.25 ? 'leve' : 'autonomo';
}
export function perfilFuncionalDeRastreamento(inst: InstrumentoRastreamento, respostas: RespostasRastreamento): PerfilFuncional | null {
  if (!progressoRastreamento(inst, respostas).completo) return null; // so rastreamento concluido alimenta o perfil
  const escalaInvertida = inst.escala.some((o) => ['autonomo', 'independente'].includes(o.valor));
  const perguntas = perguntasNumeradas(inst); const necessidades: NecessidadeFuncional[] = []; const pontosFortes: string[] = [];
  for (const secao of inst.secoes) {
    const daSecao = perguntas.filter((p) => p.secaoId === secao.id && respostas[p.chave] !== 'nao_observado');
    if (!daSecao.length) continue;
    const indices = daSecao.map((p) => inst.escala.findIndex((o) => o.valor === respostas[p.chave]) / (inst.escala.length - 1));
    const media = indices.reduce((a, b) => a + b, 0) / indices.length;
    const nivel = nivelDeMedia(media, escalaInvertida);
    const dominio = DOMINIO_POR_SECAO[secao.id] || secao.titulo;
    if (nivel === 'autonomo') pontosFortes.push(dominio);
    else necessidades.push({ dominio, nivelApoio: nivel, evidencias: daSecao.map((p) => p.texto), origemSecoes: [secao.titulo] });
  }
  return { necessidades, pontosFortes, geradoDe: [inst.id] };
}
export function combinarPerfis(perfis: PerfilFuncional[]): PerfilFuncional {
  // Perfis mistos: une necessidades de varios rastreamentos, mantendo o
  // maior nivel de apoio por dominio, sem apagar pontos fortes.
  const ordem: NivelApoio[] = ['autonomo', 'leve', 'moderado', 'intenso']; const mapa = new Map<string, NecessidadeFuncional>();
  for (const perfil of perfis) for (const n of perfil.necessidades) { const atual = mapa.get(n.dominio); if (!atual || ordem.indexOf(n.nivelApoio) > ordem.indexOf(atual.nivelApoio)) mapa.set(n.dominio, { ...n, evidencias: [...new Set([...(atual?.evidencias || []), ...n.evidencias])], origemSecoes: [...new Set([...(atual?.origemSecoes || []), ...n.origemSecoes])] }); }
  const fortes = [...new Set(perfis.flatMap((p) => p.pontosFortes))].filter((d) => !mapa.has(d));
  return { necessidades: [...mapa.values()], pontosFortes: fortes, geradoDe: [...new Set(perfis.flatMap((p) => p.geradoDe))] };
}
export function planoPlayInicial(perfil: PerfilFuncional): ParametrosPlay {
  const intenso = perfil.necessidades.some((n) => n.nivelApoio === 'intenso');
  const moderado = perfil.necessidades.some((n) => n.nivelApoio === 'moderado');
  const dominios = perfil.necessidades.map((n) => n.dominio);
  return {
    dificuldade: intenso ? 1 : moderado ? 2 : 3,
    tempoMinutos: intenso ? 8 : moderado ? 12 : 15,
    estimulosSimultaneos: intenso ? 1 : moderado ? 2 : 3,
    pistas: intenso ? 'passo_a_passo' : moderado ? 'visual_e_sonora' : 'visual',
    pausaACadaMinutos: intenso ? 3 : moderado ? 5 : 8,
    atividadesSugeridas: [...new Set(dominios.map((d) => ATIVIDADE_POR_DOMINIO[d] || `atividade guiada de ${d.toLowerCase()}`))].slice(0, 6),
    mascoteId: dominios.some((d) => d.includes('Regulacao emocional')) ? 'capivara' : dominios.some((d) => d.includes('Comunicacao')) ? 'bem-te-vi' : 'raposa',
  };
}
export function adaptarPorDesempenhoReal(plano: ParametrosPlay, desempenho: DesempenhoReal): ParametrosPlay {
  // O desempenho real no Play manda mais que o rastreamento inicial.
  const next = { ...plano, atividadesSugeridas: [...plano.atividadesSugeridas] };
  if (desempenho.acertosPercentual >= 85 && desempenho.pistasUsadas <= 2 && desempenho.abandonos === 0) { next.dificuldade = Math.min(5, plano.dificuldade + 1) as ParametrosPlay['dificuldade']; next.estimulosSimultaneos = Math.min(4, plano.estimulosSimultaneos + 1); next.tempoMinutos = Math.min(20, plano.tempoMinutos + 2); }
  if (desempenho.acertosPercentual < 50 || desempenho.abandonos >= 2) { next.dificuldade = Math.max(1, plano.dificuldade - 1) as ParametrosPlay['dificuldade']; next.estimulosSimultaneos = Math.max(1, plano.estimulosSimultaneos - 1); next.pistas = 'passo_a_passo'; next.pausaACadaMinutos = Math.max(2, plano.pausaACadaMinutos - 1); next.tempoMinutos = Math.max(5, plano.tempoMinutos - 2); }
  if (desempenho.tempoMedioSegundos > 90) next.pausaACadaMinutos = Math.max(2, next.pausaACadaMinutos - 1);
  return next;
}
export function aplicarDecisaoProfissional(plano: ParametrosPlay, decisao: Partial<ParametrosPlay>): ParametrosPlay {
  // Painel profissional tem a palavra final sobre qualquer sugestao automatica.
  return { ...plano, ...decisao, atividadesSugeridas: decisao.atividadesSugeridas?.length ? decisao.atividadesSugeridas : plano.atividadesSugeridas };
}
export function visaoCrianca(plano: ParametrosPlay) {
  // A crianca nunca ve hipoteses, rotulos, niveis de apoio ou evidencias.
  const mascote = MASCOTES_PLAY.find((m) => m.id === plano.mascoteId) || MASCOTES_PLAY[0];
  return { mascote: mascote.nome, titulo: 'Sua missao de hoje', atividades: plano.atividadesSugeridas, tempoMinutos: plano.tempoMinutos, mensagem: `${mascote.nome} vai brincar com voce. Sem pressa: voce pode pausar quando quiser.` };
}
