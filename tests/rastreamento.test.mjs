import assert from 'node:assert/strict';
import { INSTRUMENTOS_PADRONIZADOS_AUTORIZADOS, ROTEIROS_RASTREAMENTO } from '../src/lib/rastreamentoInstrumentos.ts';
import { perguntasNumeradas, podeFinalizar, progressoRastreamento, resumoDescritivo, textoRelatorioRastreamento } from '../src/lib/rastreamento.ts';

// Catalogo: ordem TEA, TDAH, TOD e demais; todos autorais nao validados.
assert.deepEqual(ROTEIROS_RASTREAMENTO.slice(0, 3).map((i) => i.id), ['tea', 'tdah', 'tod']);
assert.ok(ROTEIROS_RASTREAMENTO.length >= 8);
assert.equal(INSTRUMENTOS_PADRONIZADOS_AUTORIZADOS.length, 0, 'nenhum padronizado sem licenca');
for (const inst of ROTEIROS_RASTREAMENTO) {
  assert.equal(inst.natureza, 'roteiro_autoral_nao_validado', inst.id);
  for (const campo of ['objetivo','publico','informante','periodoReferencia','instrucoes','leituraDescritiva','limites','proximosPassos']) assert.ok(inst[campo]?.length > 10, `${inst.id}.${campo}`);
  assert.ok(inst.escala.length >= 4, inst.id);
  assert.ok(inst.secoes.length >= 3, inst.id);
  const perguntas = perguntasNumeradas(inst);
  assert.ok(perguntas.length >= 12, inst.id);
  assert.equal(new Set(perguntas.map((p) => p.chave)).size, perguntas.length, 'chaves unicas');
  assert.equal(perguntas[0].numeroNaSecao, 1);
  assert.ok(!/ponto de corte|diagnostico confirmado/i.test(inst.leituraDescritiva.replace('sem ponto de corte','')));
}
// Progresso, pendentes e bloqueio de finalizacao incompleta.
const tea = ROTEIROS_RASTREAMENTO[0];
const perguntas = perguntasNumeradas(tea);
let prog = progressoRastreamento(tea, {});
assert.equal(prog.percentual, 0); assert.equal(prog.pendentes.length, perguntas.length); assert.equal(podeFinalizar(tea, {}), false);
const parcial = { [perguntas[0].chave]: tea.escala[0].valor, invalida: 'x', [perguntas[1].chave]: 'valor_invalido' };
prog = progressoRastreamento(tea, parcial);
assert.equal(prog.respondidas, 1, 'valores invalidos nao contam');
const completo = Object.fromEntries(perguntas.map((p) => [p.chave, tea.escala.at(-1).valor]));
prog = progressoRastreamento(tea, completo);
assert.equal(prog.percentual, 100); assert.equal(podeFinalizar(tea, completo), true);
// Resumo descritivo e relatorio sem diagnostico/corte.
const resumo = resumoDescritivo(tea, completo);
assert.equal(resumo.length, tea.secoes.length);
assert.ok(resumo.every((s) => s.distribuicao.reduce((a, d) => a + d.quantidade, 0) === 4));
const relatorio = textoRelatorioRastreamento(tea, completo, 'Paciente Ficticio', '2026-12-29');
assert.match(relatorio, /nao validado/i); assert.match(relatorio, /sem diagn/i); assert.match(relatorio, /Paciente Ficticio/);
console.log('rastreamento.test.mjs: ok');
