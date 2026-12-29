import type { InstrumentoRastreamento } from './rastreamentoInstrumentos';
import { ROTULO_NATUREZA } from './rastreamentoInstrumentos';
export type RespostasRastreamento = Record<string, string>;
export interface PerguntaNumerada { chave: string; secaoId: string; secaoTitulo: string; numeroNaSecao: number; numeroGeral: number; texto: string }
export function perguntasNumeradas(inst: InstrumentoRastreamento): PerguntaNumerada[] {
  const lista: PerguntaNumerada[] = []; let geral = 0;
  for (const secao of inst.secoes) secao.perguntas.forEach((texto, i) => { geral += 1; lista.push({ chave: `${secao.id}.${i + 1}`, secaoId: secao.id, secaoTitulo: secao.titulo, numeroNaSecao: i + 1, numeroGeral: geral, texto }); });
  return lista;
}
export function respostasValidas(inst: InstrumentoRastreamento, respostas: RespostasRastreamento): RespostasRastreamento {
  const valores = new Set(inst.escala.map((o) => o.valor)); const chaves = new Set(perguntasNumeradas(inst).map((p) => p.chave));
  return Object.fromEntries(Object.entries(respostas || {}).filter(([k, v]) => chaves.has(k) && valores.has(v)));
}
export function progressoRastreamento(inst: InstrumentoRastreamento, respostas: RespostasRastreamento) {
  const perguntas = perguntasNumeradas(inst); const validas = respostasValidas(inst, respostas);
  const pendentes = perguntas.filter((p) => !validas[p.chave]);
  const respondidas = perguntas.length - pendentes.length;
  return { total: perguntas.length, respondidas, pendentes, percentual: perguntas.length ? Math.round((respondidas / perguntas.length) * 100) : 0, completo: pendentes.length === 0 };
}
export function podeFinalizar(inst: InstrumentoRastreamento, respostas: RespostasRastreamento) { return progressoRastreamento(inst, respostas).completo; }
export interface ResumoSecao { secaoId: string; titulo: string; distribuicao: { valor: string; rotulo: string; quantidade: number }[]; naoObservados: number; itensDestaque: string[] }
export function resumoDescritivo(inst: InstrumentoRastreamento, respostas: RespostasRastreamento): ResumoSecao[] {
  const validas = respostasValidas(inst, respostas); const perguntas = perguntasNumeradas(inst);
  return inst.secoes.map((secao) => {
    const daSecao = perguntas.filter((p) => p.secaoId === secao.id);
    const distribuicao = inst.escala.map((o) => ({ valor: o.valor, rotulo: o.rotulo, quantidade: daSecao.filter((p) => validas[p.chave] === o.valor).length }));
    const ultimoValor = inst.escala[inst.escala.length - 1]?.valor; const penultimo = inst.escala[inst.escala.length - 2]?.valor;
    const itensDestaque = daSecao.filter((p) => [ultimoValor, penultimo].includes(validas[p.chave]) && validas[p.chave] !== 'nao_observado').map((p) => `${p.numeroNaSecao}. ${p.texto}`);
    return { secaoId: secao.id, titulo: secao.titulo, distribuicao, naoObservados: daSecao.filter((p) => validas[p.chave] === 'nao_observado').length, itensDestaque };
  });
}
export function textoRelatorioRastreamento(inst: InstrumentoRastreamento, respostas: RespostasRastreamento, pacienteNome: string, dataISO: string): string {
  const prog = progressoRastreamento(inst, respostas); const resumo = resumoDescritivo(inst, respostas);
  const linhas = [inst.titulo, ROTULO_NATUREZA[inst.natureza], `Paciente: ${pacienteNome}`, `Data: ${new Date(dataISO).toLocaleDateString('pt-BR')}`, `Objetivo: ${inst.objetivo}`, `Informante: ${inst.informante} | Período de referência: ${inst.periodoReferencia}`, `Progresso: ${prog.respondidas}/${prog.total} (${prog.percentual}%)`, '', 'Resultado descritivo (sem diagnóstico, sem escore clínico e sem ponto de corte):'];
  for (const sec of resumo) { linhas.push('', sec.titulo); for (const d of sec.distribuicao) if (d.quantidade) linhas.push(`- ${d.rotulo}: ${d.quantidade}`); if (sec.itensDestaque.length) linhas.push(`Itens assinalados nos níveis mais altos da escala: ${sec.itensDestaque.join(' ')}`); }
  linhas.push('', `Leitura: ${inst.leituraDescritiva}`, `Limites: ${inst.limites}`, `Próximos passos sugeridos: ${inst.proximosPassos}`);
  return linhas.join('\n');
}
