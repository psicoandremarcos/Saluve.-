import assert from 'node:assert/strict';
import { ROTEIROS_RASTREAMENTO } from '../src/lib/rastreamentoInstrumentos.ts';
import { perguntasNumeradas } from '../src/lib/rastreamento.ts';
import { MASCOTES_PLAY, adaptarPorDesempenhoReal, aplicarDecisaoProfissional, combinarPerfis, perfilFuncionalDeRastreamento, planoPlayInicial, visaoCrianca } from '../src/lib/perfilFuncionalPlay.ts';
const tdah = ROTEIROS_RASTREAMENTO.find((i) => i.id === 'tdah');
const perguntas = perguntasNumeradas(tdah);
assert.equal(perfilFuncionalDeRastreamento(tdah, {}), null, 'incompleto nao alimenta perfil');
// Duas criancas, mesmo tema TDAH, necessidades diferentes => planos diferentes.
const soAtencao = Object.fromEntries(perguntas.map((p) => [p.chave, p.secaoId === 'atencao' ? 'quase_sempre' : 'nunca']));
const soImpulsos = Object.fromEntries(perguntas.map((p) => [p.chave, p.secaoId === 'impulsos' ? 'quase_sempre' : 'nunca']));
const perfilA = perfilFuncionalDeRastreamento(tdah, soAtencao); const perfilB = perfilFuncionalDeRastreamento(tdah, soImpulsos);
assert.notDeepEqual(planoPlayInicial(perfilA).atividadesSugeridas, planoPlayInicial(perfilB).atividadesSugeridas);
assert.ok(perfilA.necessidades.some((n) => n.dominio.includes('Atencao')));
assert.ok(perfilB.necessidades.some((n) => n.dominio.includes('impulsos')));
// Perfil misto combina dominios.
const misto = combinarPerfis([perfilA, perfilB]); assert.ok(misto.necessidades.length >= 2);
// Desempenho real adapta dificuldade/tempo/estimulos/pistas/pausas.
const plano = planoPlayInicial(misto);
const facil = adaptarPorDesempenhoReal(plano, { acertosPercentual: 95, tempoMedioSegundos: 20, pistasUsadas: 0, abandonos: 0, sessoesConcluidas: 3 });
assert.ok(facil.dificuldade >= plano.dificuldade);
const dificil = adaptarPorDesempenhoReal(plano, { acertosPercentual: 30, tempoMedioSegundos: 120, pistasUsadas: 9, abandonos: 3, sessoesConcluidas: 1 });
assert.equal(dificil.pistas, 'passo_a_passo'); assert.ok(dificil.tempoMinutos <= plano.tempoMinutos);
// Profissional tem palavra final; crianca nao ve hipoteses/rotulos.
assert.equal(aplicarDecisaoProfissional(plano, { dificuldade: 5 }).dificuldade, 5);
assert.equal(MASCOTES_PLAY.length, 6);
const crianca = JSON.stringify(visaoCrianca(plano));
assert.ok(!/tdah|tea|tod|hipotese|diagnostico|nivelApoio/i.test(crianca));
console.log('perfilFuncionalPlay.test.mjs: ok');
