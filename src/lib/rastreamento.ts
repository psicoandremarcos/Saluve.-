import type { InstrumentoRastreamento, OpcaoResposta, TipoPerguntaRastreamento } from './rastreamentoInstrumentos';
import { ROTULO_NATUREZA } from './rastreamentoInstrumentos';
export type RespostasRastreamento = Record<string, string>;
export const LIMITE_TEXTO_RESPOSTA = 4000;
export const LIMITE_PAYLOAD_ESTRUTURADO = 60000;
export interface PerguntaNumerada { chave: string; secaoId: string; secaoTitulo: string; numeroNaSecao: number; numeroGeral: number; texto: string; tipo: TipoPerguntaRastreamento; escala: OpcaoResposta[]; ajuda?: string }
export function perguntasNumeradas(inst: InstrumentoRastreamento): PerguntaNumerada[] {
  const lista: PerguntaNumerada[] = []; let geral = 0;
  for (const secao of inst.secoes) secao.perguntas.forEach((pergunta, i) => {
    geral += 1;
    const p = typeof pergunta === 'string' ? { texto: pergunta } : pergunta;
    lista.push({ chave: `${secao.id}.${i + 1}`, secaoId: secao.id, secaoTitulo: secao.titulo, numeroNaSecao: i + 1, numeroGeral: geral, texto: p.texto, tipo: p.tipo || 'escolha', escala: p.escala || inst.escala, ajuda: p.ajuda });
  });
  return lista;
}
export function respostasValidas(inst: InstrumentoRastreamento, respostas: RespostasRastreamento): RespostasRastreamento {
  const perguntas = perguntasNumeradas(inst);
  const validas: RespostasRastreamento = {};
  for (const p of perguntas) {
    const valor = respostas?.[p.chave];
    if (typeof valor !== 'string') continue;
    if (p.tipo === 'texto') { if (valor.trim()) validas[p.chave] = valor.slice(0, LIMITE_TEXTO_RESPOSTA); }
    else if (p.tipo === 'multipla') {
      const escolhidos = [...new Set(valor.split(',').map((v) => v.trim()).filter((v) => p.escala.some((o) => o.valor === v)))];
      if (escolhidos.length) validas[p.chave] = escolhidos.join(',');
    }
    else if (p.escala.some((o) => o.valor === valor)) validas[p.chave] = valor;
    const detalhe = respostas?.[`${p.chave}.detalhe`];
    if (typeof detalhe === 'string' && detalhe.trim()) validas[`${p.chave}.detalhe`] = detalhe.slice(0, LIMITE_TEXTO_RESPOSTA);
  }
  return validas;
}
export function progressoRastreamento(inst: InstrumentoRastreamento, respostas: RespostasRastreamento) {
  const perguntas = perguntasNumeradas(inst); const validas = respostasValidas(inst, respostas);
  const pendentes = perguntas.filter((p) => !validas[p.chave]);
  const respondidas = perguntas.length - pendentes.length;
  return { total: perguntas.length, respondidas, pendentes, percentual: perguntas.length ? Math.round((respondidas / perguntas.length) * 100) : 0, completo: pendentes.length === 0 };
}
export function podeFinalizar(inst: InstrumentoRastreamento, respostas: RespostasRastreamento) { return progressoRastreamento(inst, respostas).completo; }
export interface ResumoSecao { secaoId: string; titulo: string; distribuicao: { valor: string; rotulo: string; quantidade: number }[]; naoObservados: number; itensDestaque: string[]; textosRespondidos: number }
export function resumoDescritivo(inst: InstrumentoRastreamento, respostas: RespostasRastreamento): ResumoSecao[] {
  const validas = respostasValidas(inst, respostas); const perguntas = perguntasNumeradas(inst);
  return inst.secoes.map((secao) => {
    const daSecao = perguntas.filter((p) => p.secaoId === secao.id);
    const escolha = daSecao.filter((p) => p.tipo !== 'texto');
    const opcoes = new Map<string, string>();
    for (const p of escolha) for (const o of p.escala) opcoes.set(o.valor, o.rotulo);
    const distribuicao = [...opcoes].map(([valor, rotulo]) => ({ valor, rotulo, quantidade: escolha.filter((p) => (validas[p.chave] || '').split(',').includes(valor)).length }));
    const itensDestaque = escolha.filter((p) => {
      const ultimo = p.escala[p.escala.length - 1]?.valor; const penultimo = p.escala[p.escala.length - 2]?.valor;
      return [ultimo, penultimo].includes(validas[p.chave]) && validas[p.chave] !== 'nao_observado';
    }).map((p) => `${p.numeroNaSecao}. ${p.texto}`);
    return { secaoId: secao.id, titulo: secao.titulo, distribuicao, naoObservados: escolha.filter((p) => (validas[p.chave] || '').split(',').includes('nao_observado')).length, itensDestaque, textosRespondidos: daSecao.filter((p) => p.tipo === 'texto' && validas[p.chave]).length };
  });
}

export interface FonteAnamnese { anamneseId?: string; data?: string }
const VALORES_DIFICULDADE = new Set(['frequentemente','sempre','ainda_nao']);
const VALORES_POTENCIAL = new Set(['autonomo','nunca','sem_intercorrencias','nao']);
function rotuloResposta(p: PerguntaNumerada, valor?: string): string {
  if (!valor) return 'Não respondido';
  if (p.tipo === 'texto') return valor;
  return valor.split(',').map((v) => p.escala.find((o) => o.valor === v)?.rotulo || v).join('; ');
}
function sinteseSecao(inst: InstrumentoRastreamento, respostas: RespostasRastreamento, secaoId: string, maxAchados = 4): string[] {
  const validas = respostasValidas(inst, respostas);
  const perguntas = perguntasNumeradas(inst).filter((p) => p.secaoId === secaoId);
  const secao = inst.secoes.find((x) => x.id === secaoId)!;
  const linhas: string[] = [];
  if (secao.areaInvestigacao) linhas.push(secao.areaInvestigacao);
  const dificuldades: string[] = []; const potenciais: string[] = []; let naoObservados = 0;
  for (const p of perguntas) {
    const valores = (validas[p.chave] || '').split(',').filter(Boolean);
    if (valores.includes('nao_observado') || valores.includes('nao_sabe')) naoObservados += 1;
    if (p.tipo === 'multipla') {
      const relevantes = valores.filter((v) => !['nao','sem_intercorrencias','nao_sabe','nao_observado','sem_dificuldade','sem_hipotese','sem_encaminhamento'].includes(v));
      if (relevantes.length && secaoId !== 'conclusao-rastreamento') dificuldades.push(`${p.texto}: ${rotuloResposta(p, relevantes.join(','))}`);
      continue;
    }
    if (valores.some((v) => VALORES_DIFICULDADE.has(v))) dificuldades.push(`${p.texto} (${rotuloResposta(p, validas[p.chave])})`);
    else if (valores.includes('autonomo')) potenciais.push(p.texto);
  }
  if (secaoId === 'conclusao-rastreamento') {
    for (const p of perguntas) linhas.push(`- ${p.texto}: ${rotuloResposta(p, validas[p.chave])}`);
    return linhas;
  }
  if (secaoId === 'observacao-psicopedagogica') {
    const itens = perguntas.filter((p) => validas[p.chave]).map((p) => `${p.texto}: ${rotuloResposta(p, validas[p.chave])}`);
    linhas.push(itens.length ? `Observação resumida: ${itens.join('; ')}.` : 'Observação ainda não registrada.');
    return linhas;
  }
  if (dificuldades.length) linhas.push(`Foram relatados/observados sinais em: ${dificuldades.slice(0, maxAchados).join('; ')}${dificuldades.length > maxAchados ? `; e outros ${dificuldades.length - maxAchados} item(ns) assinalado(s) no registro completo` : ''}.`);
  else linhas.push('Sem sinais frequentes/intensos assinalados nesta área.');
  if (potenciais.length) linhas.push(`Habilidades/potencialidades assinaladas: ${potenciais.slice(0, 3).join('; ')}.`);
  if (naoObservados) linhas.push(`Itens não observados/sem informação: ${naoObservados}.`);
  return linhas;
}
export interface IdentificacaoRastreamento { nome?: string; nascimento?: string; idade?: string; escola?: string; anoTurma?: string; responsavel?: string; dataAvaliacao?: string; profissional?: string }
// Relatorio RESUMIDO por secao/area (protocolo completo e roteiros de 40).
// As respostas integrais ficam no registro/rascunho/historico; o relatorio
// e sintese deterministica, sem diagnostico, escore ou ponto de corte.
export function textoRelatorioRastreamento(inst: InstrumentoRastreamento, respostas: RespostasRastreamento, pacienteNome: string, dataISO: string, identificacao?: IdentificacaoRastreamento, fonteAnamnese?: FonteAnamnese): string {
  const prog = progressoRastreamento(inst, respostas);
  const linhas = [inst.titulo, ROTULO_NATUREZA[inst.natureza], `Paciente/estudante: ${identificacao?.nome || pacienteNome}`, `Data: ${new Date(dataISO).toLocaleDateString('pt-BR')}`, `Objetivo: ${inst.objetivo}`, `Informante: ${inst.informante} | Período de referência: ${inst.periodoReferencia}`, `Progresso: ${prog.respondidas}/${prog.total} (${prog.percentual}%)`];
  if (fonteAnamnese?.data) linhas.push(`Parte das respostas foi autopreenchida a partir da anamnese mais recente (${new Date(`${fonteAnamnese.data}T00:00:00`).toLocaleDateString('pt-BR')}) e pôde ser revisada pelo profissional.`);
  linhas.push('', 'Síntese descritiva resumida (sem diagnóstico, sem escore clínico e sem ponto de corte). As respostas completas permanecem no registro interno.');
  if (inst.id === 'protocolo-psicopedagogico') {
    linhas.push('', 'I – IDENTIFICAÇÃO',
      `- Nome do estudante: ${identificacao?.nome || pacienteNome || 'Não informado'}`,
      `- Data de nascimento: ${identificacao?.nascimento || 'Não informado'} | Idade: ${identificacao?.idade || 'Não informado'}`,
      `- Escola: ${identificacao?.escola || 'Não informado'} | Ano/turma: ${identificacao?.anoTurma || 'Não informado'}`,
      `- Responsável: ${identificacao?.responsavel || 'Não informado'}`,
      `- Data da avaliação: ${identificacao?.dataAvaliacao || dataISO} | Profissional responsável: ${identificacao?.profissional || 'Não informado'}`);
  }
  for (const secao of inst.secoes) {
    linhas.push('', secao.titulo, ...sinteseSecao(inst, respostas, secao.id));
  }
  linhas.push('', `Leitura: ${inst.leituraDescritiva}`, `Limites: ${inst.limites}`);
  if (inst.observacaoTecnica && inst.observacaoTecnica !== inst.limites) linhas.push(inst.observacaoTecnica);
  linhas.push(`Próximos passos sugeridos: ${inst.proximosPassos}`);
  return linhas.join('\n');
}
// Resumo armazenado em attentionPoints (limite de 2000 nas regras).
// Reduz achados por secao de forma deterministica ate caber, sem cortar
// texto no meio; o relatorio resumido completo e regenerado das respostas.
export function textoResumoArmazenado(inst: InstrumentoRastreamento, respostas: RespostasRastreamento): string {
  const prog = progressoRastreamento(inst, respostas);
  for (const maxAchados of [3, 2, 1, 0]) {
    const linhas = [`${inst.titulo} — ${ROTULO_NATUREZA[inst.natureza]}`, `Progresso: ${prog.respondidas}/${prog.total} (${prog.percentual}%). Síntese resumida, sem diagnóstico, sem escore e sem ponto de corte.`];
    for (const secao of inst.secoes) linhas.push(`${secao.titulo}: ${sinteseSecao(inst, respostas, secao.id, maxAchados).filter((l) => !l.startsWith('Área')).join(' ')}`);
    const texto = linhas.join('\n');
    if (texto.length <= 1900) return texto;
  }
  return `${inst.titulo} — ${ROTULO_NATUREZA[inst.natureza]}\nProgresso: ${prog.respondidas}/${prog.total} (${prog.percentual}%). Síntese resumida no relatório regenerado das respostas salvas; sem diagnóstico, sem escore e sem ponto de corte.`;
}

// Payload tecnico interno: nunca deve aparecer em tela, relatorio,
// impressao/PDF ou formulario legado. Ele fica apenas nos campos de
// persistencia para retomar rascunho e regenerar o resumo legivel.
export const PREFIXO_PAYLOAD_RASTREAMENTO = 'SALUVE_RASTREAMENTO_V1:';
const MARCADORES_TECNICOS = [PREFIXO_PAYLOAD_RASTREAMENTO, '"instrumentId"', '"structuredPayload"', '"answers"', 'structuredPayload'];
export function ehPayloadTecnicoRastreamento(valor?: string | null): boolean {
  return typeof valor === 'string' && valor.trimStart().startsWith(PREFIXO_PAYLOAD_RASTREAMENTO);
}
export function textoVisivelRastreamento(valor?: string | null): string {
  if (!valor) return '';
  const texto = String(valor);
  const indicePrefixo = texto.indexOf(PREFIXO_PAYLOAD_RASTREAMENTO);
  const semPayload = indicePrefixo >= 0 ? texto.slice(0, indicePrefixo) : texto;
  return semPayload
    .split('\n')
    .filter((linha) => !MARCADORES_TECNICOS.some((m) => linha.includes(m)))
    .join('\n')
    .trim();
}
export interface RegistroRastreamentoVisivel { attentionPoints?: string; observations?: string; structuredPayload?: string }
export function ehRegistroEstruturadoRastreamento(registro?: RegistroRastreamentoVisivel | null): boolean {
  return !!registro && (ehPayloadTecnicoRastreamento(registro.structuredPayload) || ehPayloadTecnicoRastreamento(registro.observations));
}
export function observacoesVisiveisRastreamento(registro?: RegistroRastreamentoVisivel | null): string {
  if (!registro || ehRegistroEstruturadoRastreamento(registro)) return '';
  return textoVisivelRastreamento(registro.observations);
}
export function pontosAtencaoVisiveisRastreamento(registro?: RegistroRastreamentoVisivel | null): string {
  return textoVisivelRastreamento(registro?.attentionPoints);
}
export function camposVisiveisEdicaoLegada(registro?: RegistroRastreamentoVisivel | null): { attentionPoints: string; observations: string } {
  return {
    attentionPoints: pontosAtencaoVisiveisRastreamento(registro),
    observations: observacoesVisiveisRastreamento(registro),
  };
}
export function preservarPayloadNaEdicaoLegada<T extends RegistroRastreamentoVisivel>(original: RegistroRastreamentoVisivel | null | undefined, dados: T): T {
  if (!original || !ehRegistroEstruturadoRastreamento(original)) return dados;
  return {
    ...dados,
    observations: original.observations,
    ...(original.structuredPayload !== undefined ? { structuredPayload: original.structuredPayload } : {}),
  };
}
