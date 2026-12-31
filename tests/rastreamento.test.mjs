import assert from 'node:assert/strict';
import { INSTRUMENTOS_PADRONIZADOS_AUTORIZADOS, ROTEIROS_RASTREAMENTO } from '../src/lib/rastreamentoInstrumentos.ts';
import { perguntasNumeradas, podeFinalizar, progressoRastreamento, resumoDescritivo, textoRelatorioRastreamento, textoResumoArmazenado } from '../src/lib/rastreamento.ts';

// Catalogo: ordem TEA, TDAH, TOD e demais; todos autorais nao validados.
assert.deepEqual(ROTEIROS_RASTREAMENTO.slice(0, 3).map((i) => i.id), ['tea', 'tdah', 'tod']);
assert.ok(ROTEIROS_RASTREAMENTO.length >= 8);
assert.equal(INSTRUMENTOS_PADRONIZADOS_AUTORIZADOS.length, 0, 'nenhum padronizado sem licenca');
for (const inst of ROTEIROS_RASTREAMENTO.filter((i) => i.id !== 'protocolo-psicopedagogico')) {
  assert.equal(inst.natureza, 'roteiro_autoral_nao_validado', inst.id);
  for (const campo of ['objetivo','publico','informante','periodoReferencia','instrucoes','leituraDescritiva','limites','proximosPassos']) assert.ok(inst[campo]?.length > 3, `${inst.id}.${campo}`);
  assert.ok(inst.escala.length >= 4, inst.id);
  assert.ok(inst.secoes.length >= 3, inst.id);
  const perguntas = perguntasNumeradas(inst);
  assert.equal(perguntas.length, 40, `${inst.id}: 40 perguntas`);
  assert.ok(inst.secoes.every((s) => s.perguntas.length === 10), `${inst.id}: 4 secoes x 10`);
  assert.equal(new Set(perguntas.map((p) => p.texto)).size, 40, `${inst.id}: sem perguntas duplicadas`);
  assert.equal(new Set(perguntas.map((p) => p.chave)).size, perguntas.length, 'chaves unicas');
  assert.equal(perguntas[0].numeroNaSecao, 1);
  assert.match(inst.leituraDescritiva, /ponto de corte/i);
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
assert.ok(resumo.every((s) => s.distribuicao.reduce((a, d) => a + d.quantidade, 0) === 10));
const relatorio = textoRelatorioRastreamento(tea, completo, 'Paciente Ficticio', '2026-12-29');
assert.match(relatorio, /nao validado/i); assert.match(relatorio, /sem diagn/i); assert.match(relatorio, /Paciente Ficticio/);
console.log('rastreamento.test.mjs: ok');

// Compatibilidade: as 16 perguntas originais seguem nas chaves .1-.4 de cada
// secao (amostra verificada), para nao reinterpretar respostas ja salvas.
assert.equal(perguntas.find((p) => p.chave === 'comunicacao.1').texto, 'Inicia conversas ou brincadeiras com outras pessoas por vontade própria.');
assert.equal(perguntas.find((p) => p.chave === 'sensorial.4').texto, 'As características observadas interferem na rotina familiar ou escolar.');
const tdah = ROTEIROS_RASTREAMENTO.find((i) => i.id === 'tdah');
assert.equal(perguntasNumeradas(tdah).find((p) => p.chave === 'atencao.1').texto, 'Perde o fio de explicações longas mesmo tentando acompanhar.');
// Registro antigo (16 respostas) continua legivel: progresso parcial, sem erro.
const antigo = Object.fromEntries(perguntas.filter((p) => p.numeroNaSecao <= 4).map((p) => [p.chave, tea.escala[0].valor]));
assert.equal(progressoRastreamento(tea, antigo).respondidas, 16);
// Persistencia: payload completo de 40 respostas cabe em observations
// (slice 2900 / regra 3000) e o resumo armazenado cabe em attentionPoints
// (slice 1900 / regra 2000), mesmo com os valores mais longos da escala.
for (const inst of ROTEIROS_RASTREAMENTO.filter((i) => i.id !== 'protocolo-psicopedagogico')) {
  const ps = perguntasNumeradas(inst);
  const maiorValor = [...inst.escala].sort((a, b) => b.valor.length - a.valor.length)[0].valor;
  const respostas = Object.fromEntries(ps.map((p) => [p.chave, maiorValor]));
  const payload = 'SALUVE_RASTREAMENTO_V1:' + JSON.stringify({ instrumentId: inst.id, perguntasVersao: 2, status: 'finalizado', answers: respostas, currentSection: 3, respondent: 'professional', completedAt: '2026-12-31T00:00:00.000Z' });
  assert.ok(payload.length <= 2900, `${inst.id}: payload ${payload.length} <= 2900`);
  const resumoArmazenado = textoResumoArmazenado(inst, respostas);
  assert.ok(resumoArmazenado.length <= 1900, `${inst.id}: resumo ${resumoArmazenado.length} <= 1900`);
  assert.match(resumoArmazenado, /40\/40/);
}
console.log('rastreamento ampliacao: ok');


// Protocolo completo de Andre: tudo por alternativas clicaveis.
const protocolo = ROTEIROS_RASTREAMENTO.find((i) => i.id === 'protocolo-psicopedagogico');
assert.ok(protocolo, 'protocolo presente alem dos tematicos');
assert.equal(ROTEIROS_RASTREAMENTO.filter((i) => i.id !== protocolo.id).length, 8);
assert.equal(protocolo.secoes.length, 12, 'secoes II a XIII; identificacao vem do cadastro');
const perguntasProtocolo = perguntasNumeradas(protocolo);
assert.equal(perguntasProtocolo.length, 106, '92 perguntas II-XI + 10 observacao + 4 conclusao');
assert.ok(perguntasProtocolo.every((p) => p.tipo !== 'texto'), 'nenhum campo de texto livre');
assert.ok(perguntasProtocolo.every((p) => p.escala.length >= 3), 'todas com alternativas clicaveis');
const porSecao = Object.fromEntries(protocolo.secoes.map((s) => [s.id, s.perguntas.length]));
assert.deepEqual(
  ['desenvolvimento-historico','atencao-funcoes-executivas','interacao-social-comunicacao','comportamento-regulacao-emocional','linguagem-comunicacao','leitura-escrita','raciocinio-logico-matematico','memoria-processamento-cognitivo','desenvolvimento-motor-sensorial','sono-rotina'].map((id) => porSecao[id]),
  [10,10,10,12,10,10,8,8,8,6],
);
assert.equal(perguntasProtocolo.find((p) => p.chave === 'desenvolvimento-historico.1').texto, 'Como ocorreu a gestação e o nascimento?');
assert.equal(perguntasProtocolo.find((p) => p.chave === 'desenvolvimento-historico.1').tipo, 'multipla');
assert.equal(perguntasProtocolo.find((p) => p.chave === 'atencao-funcoes-executivas.1').tipo, 'escolha');
assert.match(protocolo.secoes.find((s) => s.id === 'atencao-funcoes-executivas').areaInvestigacao, /TDAH/);
assert.match(protocolo.observacaoTecnica, /não um teste psicológico padronizado nem um instrumento diagnóstico/);
const respostasProtocolo = Object.fromEntries(perguntasProtocolo.map((p) => [p.chave, p.escala[0].valor]));
respostasProtocolo['desenvolvimento-historico.1'] = 'intercorrencia_gestacao,prematuridade';
assert.equal(progressoRastreamento(protocolo, respostasProtocolo).completo, true);
assert.equal(podeFinalizar(protocolo, { ...respostasProtocolo, 'conclusao-rastreamento.4': '' }), false);
const relatorioProtocolo = textoRelatorioRastreamento(protocolo, respostasProtocolo, 'Estudante Ficticio', '2026-12-31', { nome: 'Estudante Ficticio', escola: 'Escola Ficticia', anoTurma: '5o ano', responsavel: 'Responsavel Ficticio', dataAvaliacao: '2026-12-31', profissional: 'Profissional Ficticio' });
for (const trecho of ['I – IDENTIFICAÇÃO','Escola Ficticia','II – DESENVOLVIMENTO E HISTÓRICO','Intercorrência na gestação; Prematuridade','Área de investigação: TDAH','XII – OBSERVAÇÃO PSICOPEDAGÓGICA','XIII – CONCLUSÃO DO RASTREAMENTO','não um teste psicológico padronizado']) {
  assert.ok(relatorioProtocolo.includes(trecho), `relatorio protocolo: ${trecho}`);
}
const payloadProtocolo = 'SALUVE_RASTREAMENTO_V1:' + JSON.stringify({ instrumentId: protocolo.id, perguntasVersao: 3, status: 'finalizado', answers: respostasProtocolo, currentSection: 11, respondent: 'professional' });
assert.ok(payloadProtocolo.length <= 60000, `payload protocolo ${payloadProtocolo.length} <= 60000`);
assert.ok(textoResumoArmazenado(protocolo, respostasProtocolo).length <= 1900);
console.log('protocolo psicopedagogico clicavel: ok');

// Relatorio RESUMIDO nos dois formatos: sem lista integral de perguntas.
const perguntasNoRelatorio = (texto, inst) => perguntasNumeradas(inst).filter((p) => texto.includes(p.texto)).length;
assert.ok(perguntasNoRelatorio(relatorio, tea) < 40, 'roteiro 40: relatorio nao despeja as 40 perguntas');
assert.ok(perguntasNoRelatorio(relatorioProtocolo, protocolo) < 60, 'protocolo: relatorio nao despeja as 106 perguntas');
assert.match(relatorio, /Síntese descritiva resumida/);
assert.match(relatorioProtocolo, /Síntese descritiva resumida/);
assert.match(relatorioProtocolo, /merece|sinais|Sem sinais/);
console.log('relatorio resumido: ok');

// Autopreenchimento da anamnese: correspondencias seguras, ambiguas em
// branco, mais recente, isolamento por paciente/profissional, sem anamnese.
import { autopreencherProtocoloDaAnamnese, selecionarAnamneseMaisRecente } from '../src/lib/anamneseProtocolo.ts';
const anamneseBase = {
  id: 'ana1', patientId: 'pac1', ownerId: 'prof1', assignedProfessionalIds: [],
  createdAt: '2026-12-01T00:00:00Z', updatedAt: '2026-12-20T00:00:00Z',
  stages: {
    '3': { answers: { intercorrencias_gestacao: ['Sem intercorrências relatadas'] } },
    '4': { answers: { idade_gestacional: 'A termo (37 a 41 semanas)', cuidados_especiais: ['Alta hospitalar regular (sem intercorrências)'] } },
    '5': { answers: { andar: 'Após 18 meses', coordenacao_motora: ['Dificuldade em recorte, escrita ou abotoar'] } },
    '6': { answers: { inicio_fala: 'Entre 13 e 24 meses', compreensao_instrucoes: 'Frequentemente' } },
    '8': { answers: { atencao: 'Raramente', memoria: 'Sempre', planejamento: 'Às vezes', flexibilidade: 'Nunca' } },
    '9': { answers: { ansiedade: 'Frequentemente', agitacao: 'Sempre', impulsividade: 'Às vezes', regulacao_frustracao: 'Frequentemente' } },
    '11': { answers: { sono: 'Demora a iniciar o sono', autonomia_higiene: 'Com lembretes verbais', alimentacao: 'Seletividade moderada a acentuada' } },
    '12': { answers: { leitura: 'Leitura fluente e compreensiva', escrita: 'Dificuldades ortográficas ou segmentação', matematica: 'Dificuldade com operações ou conceitos', adaptacao_escolar: 'Boa adaptação e frequência regular' } },
    '13': { answers: { acompanhamentos: ['Fonoaudiologia', 'Psicologia'], medicamentos_atuais: 'Sim, conforme prescrição médica (detalhar em observações)' } },
    '14': { answers: { aprendizagem_familia: ['Atenção / hiperatividade'] } },
  },
};
const auto = autopreencherProtocoloDaAnamnese([anamneseBase], 'pac1', 'prof1');
assert.equal(auto.respostas['desenvolvimento-historico.1'], 'sem_intercorrencias');
assert.equal(auto.respostas['desenvolvimento-historico.3'], undefined, 'andar apos 18m ambiguo fica manual');
assert.equal(auto.respostas['desenvolvimento-historico.4'], undefined, 'fala 13-24m ambigua fica manual');
assert.equal(auto.respostas['desenvolvimento-historico.10'], undefined, 'classe de medicacao nao e inventada');
assert.equal(auto.respostas['atencao-funcoes-executivas.1'], 'frequentemente', 'atencao raramente -> dificuldade frequentemente');
assert.equal(auto.respostas['atencao-funcoes-executivas.6'], 'sempre');
assert.equal(auto.respostas['comportamento-regulacao-emocional.9'], 'frequentemente');
assert.equal(auto.respostas['leitura-escrita.3'], 'autonomo');
assert.equal(auto.respostas['desenvolvimento-historico.9'], 'fonoaudiologia,psicologia');
assert.equal(auto.fonte.data, '2026-12-20');
assert.ok(auto.chaves.length >= 15);
// Edicao posterior e livre: trocar a alternativa nao toca a anamnese.
const editado = { ...auto.respostas, 'atencao-funcoes-executivas.1': 'nunca' };
assert.equal(editado['atencao-funcoes-executivas.1'], 'nunca');
assert.equal(anamneseBase.stages['8'].answers.atencao, 'Raramente');
// Sem anamnese / outro paciente / outro profissional: nada autopreenche.
assert.deepEqual(autopreencherProtocoloDaAnamnese([], 'pac1', 'prof1').respostas, {});
assert.deepEqual(autopreencherProtocoloDaAnamnese([anamneseBase], 'outro-paciente', 'prof1').respostas, {});
assert.deepEqual(autopreencherProtocoloDaAnamnese([anamneseBase], 'pac1', 'outro-profissional').respostas, {});
// Mais recente vence.
const antiga = { ...anamneseBase, id: 'ana0', updatedAt: '2026-11-01T00:00:00Z' };
assert.equal(selecionarAnamneseMaisRecente([antiga, anamneseBase], 'pac1', 'prof1').id, 'ana1');
console.log('autopreenchimento anamnese: ok');

// Payload tecnico nunca aparece para usuario (print de Andre em 31/12/2026).
import { camposVisiveisEdicaoLegada, observacoesVisiveisRastreamento, pontosAtencaoVisiveisRastreamento, preservarPayloadNaEdicaoLegada, textoVisivelRastreamento } from '../src/lib/rastreamento.ts';
const ponteiroPrint = 'SALUVE_RASTREAMENTO_V1:{"instrumentId":"tdah","status":"rascunho","answers":{},"currentSection":0,"respondent":"guardian","payloadRef":"structuredPayload"}';
const payloadCompletoPrint = 'SALUVE_RASTREAMENTO_V1:{"instrumentId":"tdah","status":"rascunho","answers":{"atencao.1":"sempre"},"currentSection":0,"respondent":"guardian"}';
const resumoLegivelPrint = 'Progresso: 0/40 (0%). Síntese resumida, sem diagnóstico, sem escore e sem ponto de corte.';
const registroPrint = { attentionPoints: resumoLegivelPrint, observations: ponteiroPrint, structuredPayload: payloadCompletoPrint };
const textoHistoricoPrint = [pontosAtencaoVisiveisRastreamento(registroPrint), observacoesVisiveisRastreamento(registroPrint)].filter(Boolean).join('\n');
assert.ok(textoHistoricoPrint.includes('Síntese resumida'), 'resumo legivel continua presente');
for (const marcador of ['SALUVE_RASTREAMENTO_V1', 'instrumentId', 'structuredPayload', '"answers"']) {
  assert.ok(!textoHistoricoPrint.includes(marcador), `historico nao exibe ${marcador}`);
  assert.ok(!textoVisivelRastreamento(`${resumoLegivelPrint}\n${ponteiroPrint}`).includes(marcador), `relatorio/texto nao exibe ${marcador}`);
}
assert.equal(observacoesVisiveisRastreamento(registroPrint), '');
assert.deepEqual(camposVisiveisEdicaoLegada(registroPrint), { attentionPoints: resumoLegivelPrint, observations: '' });
const dadosEdicao = preservarPayloadNaEdicaoLegada(registroPrint, { attentionPoints: resumoLegivelPrint, observations: '' });
assert.equal(dadosEdicao.observations, ponteiroPrint, 'edicao legada preserva ponteiro para retomar');
assert.equal(dadosEdicao.structuredPayload, payloadCompletoPrint, 'edicao legada nao apaga payload completo');
// Registro manual legado: observacao humana continua visivel e editavel.
const registroManual = { attentionPoints: 'Investigar leitura', observations: 'Observação humana do profissional.' };
assert.equal(observacoesVisiveisRastreamento(registroManual), 'Observação humana do profissional.');
assert.deepEqual(camposVisiveisEdicaoLegada(registroManual), registroManual);
assert.deepEqual(preservarPayloadNaEdicaoLegada(registroManual, { ...registroManual, observations: 'Texto atualizado.' }), { attentionPoints: 'Investigar leitura', observations: 'Texto atualizado.' });
// Relatorios gerados tambem nao carregam marcadores tecnicos.
for (const texto of [relatorio, relatorioProtocolo, textoResumoArmazenado(tdah, {})]) {
  for (const marcador of ['SALUVE_RASTREAMENTO_V1', 'instrumentId', 'structuredPayload', '"answers"']) assert.ok(!texto.includes(marcador), `relatorio nao exibe ${marcador}`);
}
console.log('payload tecnico oculto: ok');
