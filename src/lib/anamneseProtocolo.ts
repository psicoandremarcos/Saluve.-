import type { Anamnesis } from '../types/saluve';
import type { RespostasRastreamento } from './rastreamento';

// Mapeamento explicito anamnese estruturada (16 etapas) -> Protocolo de
// Rastreamento Psicopedagogico. So autopreenche quando a resposta da
// anamnese corresponde com seguranca a uma alternativa do protocolo.
// Resposta ambigua, "Outro", texto livre ou ausencia de resposta ficam
// em branco para preenchimento manual. Nunca altera a anamnese original.

export interface AutopreenchimentoProtocolo {
  respostas: RespostasRastreamento;
  chaves: string[];
  fonte?: { anamneseId: string; data?: string };
}

function tempo(valor: unknown): number {
  if (!valor) return 0;
  if (typeof valor === 'string') return Date.parse(valor) || 0;
  if (valor instanceof Date) return valor.getTime();
  const v = valor as { toDate?: () => Date; seconds?: number };
  if (typeof v.toDate === 'function') return v.toDate().getTime();
  if (typeof v.seconds === 'number') return v.seconds * 1000;
  return 0;
}

export function selecionarAnamneseMaisRecente(
  anamneses: Anamnesis[],
  patientId: string,
  ownerUid?: string,
): Anamnesis | null {
  const candidatas = (anamneses || []).filter((a) => {
    if (!a || a.patientId !== patientId) return false;
    if (!ownerUid) return true;
    return a.ownerId === ownerUid || (a.assignedProfessionalIds || []).includes(ownerUid);
  });
  candidatas.sort((a, b) => Math.max(tempo(b.updatedAt), tempo(b.createdAt)) - Math.max(tempo(a.updatedAt), tempo(a.createdAt)));
  return candidatas[0] || null;
}

type RespostaAnamnese = string | string[] | undefined;

function resposta(a: Anamnesis, etapa: number, pergunta: string): RespostaAnamnese {
  return a.stages?.[String(etapa)]?.answers?.[pergunta];
}
function lista(v: RespostaAnamnese): string[] {
  return Array.isArray(v) ? v.filter(Boolean) : v ? [v] : [];
}
function uma(v: RespostaAnamnese): string {
  return typeof v === 'string' ? v : '';
}

// Frequencia da anamnese -> frequencia do protocolo (mesmo sentido).
const FREQ_DIRETA: Record<string, string> = {
  Nunca: 'nunca', Raramente: 'as_vezes', 'Às vezes': 'as_vezes',
  Frequentemente: 'frequentemente', Sempre: 'sempre',
  'Não sabe informar': 'nao_observado', 'Não se aplica': 'nao_observado',
};
// Habilidade frequente na anamnese -> dificuldade no protocolo (inverso).
const FREQ_INVERSA: Record<string, string> = {
  Nunca: 'sempre', Raramente: 'frequentemente', 'Às vezes': 'as_vezes',
  Frequentemente: 'as_vezes', Sempre: 'nunca',
  'Não sabe informar': 'nao_observado', 'Não se aplica': 'nao_observado',
};
// Frequencia de habilidade -> escala de habilidade do protocolo.
const HABILIDADE: Record<string, string> = {
  Nunca: 'ainda_nao', Raramente: 'com_apoio', 'Às vezes': 'com_apoio',
  Frequentemente: 'autonomo', Sempre: 'autonomo',
  'Não sabe informar': 'nao_observado', 'Não se aplica': 'nao_observado',
};

export function autopreencherProtocoloDaAnamnese(
  anamneses: Anamnesis[],
  patientId: string,
  ownerUid?: string,
): AutopreenchimentoProtocolo {
  const a = selecionarAnamneseMaisRecente(anamneses, patientId, ownerUid);
  if (!a) return { respostas: {}, chaves: [] };
  const respostas: RespostasRastreamento = {};
  const set = (chave: string, valor?: string | string[]) => {
    const valores = (Array.isArray(valor) ? valor : valor ? [valor] : []).filter(Boolean);
    if (valores.length) respostas[chave] = [...new Set(valores)].join(',');
  };
  const freq = (etapa: number, pergunta: string, mapa: Record<string, string>) => mapa[uma(resposta(a, etapa, pergunta))];

  // II - Desenvolvimento e historico
  const gestacao = lista(resposta(a, 3, 'intercorrencias_gestacao'));
  const cuidados = lista(resposta(a, 4, 'cuidados_especiais'));
  const idadeGestacional = uma(resposta(a, 4, 'idade_gestacional'));
  const positivasGestacao: string[] = [];
  if (gestacao.some((x) => !['Sem intercorrências relatadas', 'Outro', 'Não sabe informar', 'Não se aplica', 'Prefere não responder'].includes(x))) positivasGestacao.push('intercorrencia_gestacao');
  if (cuidados.some((x) => !['Alta hospitalar regular (sem intercorrências)', 'Outro', 'Não sabe informar', 'Não se aplica', 'Prefere não responder'].includes(x))) positivasGestacao.push('intercorrencia_neonatal');
  if (idadeGestacional.startsWith('Prematuro')) positivasGestacao.push('prematuridade');
  if (positivasGestacao.length) set('desenvolvimento-historico.1', positivasGestacao);
  else if (gestacao.includes('Sem intercorrências relatadas') && cuidados.includes('Alta hospitalar regular (sem intercorrências)') && idadeGestacional.startsWith('A termo')) set('desenvolvimento-historico.1', 'sem_intercorrencias');
  const positivas2 = positivasGestacao.filter((x) => x !== 'prematuridade').map((x) => x === 'intercorrencia_gestacao' ? 'gestacao' : 'neonatal');
  if (positivas2.length) set('desenvolvimento-historico.2', positivas2);
  else if (gestacao.includes('Sem intercorrências relatadas') && cuidados.includes('Alta hospitalar regular (sem intercorrências)')) set('desenvolvimento-historico.2', 'nao');

  const andar = uma(resposta(a, 5, 'andar'));
  set('desenvolvimento-historico.3', { 'Até 12 meses': 'ate_12m', 'Entre 13 e 18 meses': '13_18m', 'Não sabe informar': 'nao_sabe' }[andar]);
  // "Apos 18 meses" e ambiguo entre 19-24 e apos 24: fica manual.
  const fala = uma(resposta(a, 6, 'inicio_fala'));
  set('desenvolvimento-historico.4', { 'Por volta de 12 meses': 'ate_12m', 'Após 24 meses': 'apos_24m', 'Ainda não utiliza fala verbal funcional': 'ainda_nao', 'Não sabe informar': 'nao_sabe' }[fala]);
  // "Entre 13 e 24 meses" e ambiguo entre as faixas do protocolo: manual.
  set('desenvolvimento-historico.5', { 'Por volta de 12 meses': 'nao', 'Após 24 meses': 'sim', 'Ainda não utiliza fala verbal funcional': 'sim', 'Não sabe informar': 'nao_sabe' }[fala]);
  const higiene = uma(resposta(a, 11, 'autonomia_higiene'));
  set('desenvolvimento-historico.7', { Independente: 'nunca', 'Com lembretes verbais': 'as_vezes', 'Com auxílio direto do adulto': 'frequentemente' }[higiene]);
  const familia = lista(resposta(a, 14, 'aprendizagem_familia'));
  const mapaFamilia: Record<string, string> = {
    'Não há relato conhecido': 'nao', 'Leitura / escrita / dislexia': 'aprendizagem',
    'Atenção / hiperatividade': 'tdah', 'Linguagem / fala tardia': 'linguagem',
    'Neurodesenvolvimento / TEA': 'tea', 'Ansiedade / humor': 'emocional',
  };
  set('desenvolvimento-historico.8', familia.map((x) => mapaFamilia[x]).filter(Boolean));
  const acompanhamentos = lista(resposta(a, 13, 'acompanhamentos'));
  const mapaAcomp: Record<string, string> = {
    Neuropediatria: 'neuropediatria', 'Psiquiatria infantil': 'psiquiatria',
    Fonoaudiologia: 'fonoaudiologia', 'Terapia Ocupacional': 'terapia_ocupacional',
    Psicologia: 'psicologia', 'Psicopedagogia anterior': 'psicopedagogia',
    'Pediatria regular': 'outro', Fisioterapia: 'outro', Psicomotricidade: 'outro',
    'Nenhum acompanhamento anterior': 'nao',
  };
  set('desenvolvimento-historico.9', acompanhamentos.map((x) => mapaAcomp[x]).filter(Boolean));
  const medicacao = uma(resposta(a, 13, 'medicamentos_atuais'));
  // "Sim, conforme prescricao" nao diz a classe: fica manual, sem inventar.
  set('desenvolvimento-historico.10', { 'Não faz uso': 'nao', 'Não sabe informar': 'nao_sabe' }[medicacao]);

  // III - Atencao e funcoes executivas
  set('atencao-funcoes-executivas.1', freq(8, 'atencao', FREQ_INVERSA));
  set('atencao-funcoes-executivas.5', freq(9, 'impulsividade', FREQ_DIRETA));
  set('atencao-funcoes-executivas.6', freq(9, 'agitacao', FREQ_DIRETA));
  set('atencao-funcoes-executivas.7', freq(9, 'impulsividade', FREQ_DIRETA));
  set('atencao-funcoes-executivas.8', freq(8, 'planejamento', FREQ_INVERSA));
  set('atencao-funcoes-executivas.9', freq(8, 'flexibilidade', FREQ_INVERSA));
  set('atencao-funcoes-executivas.10', freq(9, 'regulacao_frustracao', FREQ_INVERSA));

  // IV - Interacao social e comunicacao
  const interCriancas = uma(resposta(a, 7, 'interacao_criancas'));
  set('interacao-social-comunicacao.2', {
    'Participa ativamente e faz amizades': 'autonomo',
    'Brinca ao lado (brincadeira paralela)': 'com_apoio',
    'Tem dificuldade em iniciar ou manter trocas': 'com_apoio',
    'Evita contato em grupos': 'ainda_nao',
  }[interCriancas]);
  set('interacao-social-comunicacao.5', {
    'Participa ativamente e faz amizades': 'nunca',
    'Brinca ao lado (brincadeira paralela)': 'as_vezes',
    'Tem dificuldade em iniciar ou manter trocas': 'frequentemente',
    'Evita contato em grupos': 'sempre',
  }[interCriancas]);
  const sons = freq(10, 'sons', FREQ_DIRETA);
  const luz = freq(10, 'luz', FREQ_DIRETA);
  const texturas = freq(10, 'texturas', FREQ_DIRETA);
  const ordem = ['nunca', 'as_vezes', 'frequentemente', 'sempre'];
  const sensoriais = [sons, luz, texturas].filter((x) => ordem.includes(x || ''));
  if (sensoriais.length) set('interacao-social-comunicacao.10', sensoriais.sort((x, y) => ordem.indexOf(y!) - ordem.indexOf(x!))[0]);

  // V - Comportamento e regulacao emocional
  set('comportamento-regulacao-emocional.6', freq(9, 'regulacao_frustracao', FREQ_DIRETA));
  set('comportamento-regulacao-emocional.9', freq(9, 'ansiedade', FREQ_DIRETA));

  // VI - Linguagem e comunicacao
  set('linguagem-comunicacao.1', freq(6, 'compreensao_instrucoes', HABILIDADE));

  // VII - Leitura e escrita
  const leitura = uma(resposta(a, 12, 'leitura'));
  set('leitura-escrita.1', { 'Ainda em fase pré-leitora': 'ainda_nao', 'Reconhece letras/sílabas iniciais': 'com_apoio', 'Lê com lentidão ou trocas frequentes': 'autonomo', 'Compreensão leitora em consolidação': 'autonomo', 'Leitura fluente e compreensiva': 'autonomo' }[leitura]);
  set('leitura-escrita.3', { 'Ainda em fase pré-leitora': 'ainda_nao', 'Reconhece letras/sílabas iniciais': 'ainda_nao', 'Lê com lentidão ou trocas frequentes': 'com_apoio', 'Compreensão leitora em consolidação': 'com_apoio', 'Leitura fluente e compreensiva': 'autonomo' }[leitura]);
  set('leitura-escrita.5', { 'Ainda em fase pré-leitora': 'sempre', 'Reconhece letras/sílabas iniciais': 'frequentemente', 'Lê com lentidão ou trocas frequentes': 'as_vezes', 'Compreensão leitora em consolidação': 'as_vezes', 'Leitura fluente e compreensiva': 'nunca' }[leitura]);
  const escrita = uma(resposta(a, 12, 'escrita'));
  set('leitura-escrita.7', { 'Dificuldades ortográficas ou segmentação': 'frequentemente', 'Escrita compatível com a série': 'nunca' }[escrita]);
  set('leitura-escrita.8', { 'Garatuja / pré-silábica': 'ainda_nao', 'Silábica / alfabética inicial': 'com_apoio', 'Escrita compatível com a série': 'autonomo' }[escrita]);
  set('leitura-escrita.9', { 'Traçado ou organização espacial em desafio': 'frequentemente', 'Escrita compatível com a série': 'nunca' }[escrita]);

  // VIII - Raciocinio logico-matematico
  const matematica = uma(resposta(a, 12, 'matematica'));
  set('raciocinio-logico-matematico.4', { 'Dificuldade com operações ou conceitos': 'frequentemente', 'Resolve problemas com apoio concreto': 'as_vezes', 'Desempenho compatível com a etapa': 'nunca' }[matematica]);
  set('raciocinio-logico-matematico.7', { 'Dificuldade com operações ou conceitos': 'com_apoio', 'Resolve problemas com apoio concreto': 'com_apoio', 'Desempenho compatível com a etapa': 'autonomo' }[matematica]);

  // IX - Memoria e processamento cognitivo
  set('memoria-processamento-cognitivo.1', freq(8, 'memoria', HABILIDADE));

  // X - Desenvolvimento motor e sensorial
  const coordenacao = lista(resposta(a, 5, 'coordenacao_motora'));
  const difFina = coordenacao.includes('Dificuldade em recorte, escrita ou abotoar');
  const pegaFuncional = coordenacao.includes('Pega funcional no lápis / tesoura');
  if (difFina !== pegaFuncional) {
    set('desenvolvimento-motor-sensorial.1', difFina ? 'frequentemente' : 'nunca');
    set('desenvolvimento-motor-sensorial.2', difFina ? 'frequentemente' : 'nunca');
  }
  const difEquilibrio = coordenacao.includes('Dificuldade em atividades esportivas / equilíbrio');
  const boaAmpla = coordenacao.includes('Boa coordenação ampla (corre, salta, equilibra)');
  if (difEquilibrio !== boaAmpla) set('desenvolvimento-motor-sensorial.3', difEquilibrio ? 'frequentemente' : 'nunca');
  if (sensoriais.length) set('desenvolvimento-motor-sensorial.5', sensoriais.sort((x, y) => ordem.indexOf(y!) - ordem.indexOf(x!))[0]);
  set('desenvolvimento-motor-sensorial.6', texturas);
  const alimentacao = uma(resposta(a, 11, 'alimentacao'));
  set('desenvolvimento-motor-sensorial.7', {
    'Variada e tranquila': 'nunca', 'Seletividade leve (poucas recusas)': 'as_vezes',
    'Seletividade moderada a acentuada': 'frequentemente',
    'Dificuldades com texturas/temperaturas específicas': 'frequentemente',
  }[alimentacao]);

  // XI - Sono e rotina
  const sono = uma(resposta(a, 11, 'sono'));
  set('sono-rotina.1', { 'Regular e reparador': 'nunca', 'Demora a iniciar o sono': 'frequentemente' }[sono]);
  set('sono-rotina.2', { 'Regular e reparador': 'nunca', 'Despertares frequentes durante a noite': 'frequentemente', 'Agitado / pesadelos frequentes': 'as_vezes' }[sono]);
  const adaptacao = uma(resposta(a, 12, 'adaptacao_escolar'));
  set('sono-rotina.6', {
    'Boa adaptação e frequência regular': 'nunca', 'Adaptação gradual com suporte': 'as_vezes',
    'Resistência frequente para ir à escola': 'frequentemente',
    'Ainda não frequenta instituição escolar': 'nao_observado',
  }[adaptacao]);

  // XII - Observacao (apenas itens com correspondente direto)
  const atencaoObs = uma(resposta(a, 8, 'atencao'));
  set('observacao-psicopedagogica.4', { Sempre: 'sustentada', Frequentemente: 'sustentada', 'Às vezes': 'oscilante', Raramente: 'distraivel', Nunca: 'distraivel' }[atencaoObs]);
  set('observacao-psicopedagogica.7', { Independente: 'autonomo', 'Com lembretes verbais': 'com_lembretes', 'Com auxílio direto do adulto': 'dependente' }[higiene]);

  // XIII - Conclusao (selecoes do profissional a partir da anamnese)
  const dificuldades = lista(resposta(a, 2, 'dificuldades_percebidas'));
  const mapaDificuldades: Record<string, string> = {
    'Atenção e concentração': 'atencao_executivas', 'Leitura e decodificação': 'leitura_escrita',
    'Escrita e ortografia': 'leitura_escrita', 'Matemática e raciocínio lógico': 'matematica',
    'Linguagem e comunicação': 'linguagem', 'Comportamento e regulação emocional': 'comportamento_emocional',
    'Interação social e brincadeira': 'social_comunicacao', 'Organização e rotina de estudos': 'atencao_executivas',
    'Coordenação motora': 'motor_sensorial',
  };
  set('conclusao-rastreamento.1', dificuldades.map((x) => mapaDificuldades[x]).filter(Boolean));
  const fortes = lista(resposta(a, 15, 'pontos_fortes'));
  const mapaFortes: Record<string, string> = {
    'Boa memória visual ou auditiva': 'memoria_cognitivo', 'Criatividade e imaginação': 'criatividade',
    'Carinho e empatia': 'relacoes', 'Persistência quando motivado(a)': 'persistencia',
  };
  set('conclusao-rastreamento.2', fortes.map((x) => mapaFortes[x]).filter(Boolean));
  const prioridades = lista(resposta(a, 16, 'prioridades_investigacao'));
  const mapaPrioridades: Record<string, string> = {
    'Atenção e funções executivas': 'tdah', 'Consciência fonológica, leitura e escrita': 'dislexia',
    'Raciocínio lógico-matemático': 'discalculia', 'Linguagem expressiva e receptiva': 'tdl',
    'Interação social e comunicação': 'tea', 'Aspectos sensoriais e motores': 'tdc_sensorial',
    'Aspectos socioemocionais': 'ansiedade',
  };
  set('conclusao-rastreamento.3', prioridades.map((x) => mapaPrioridades[x]).filter(Boolean));

  const dataFonte = tempo(a.updatedAt) || tempo(a.createdAt);
  return {
    respostas,
    chaves: Object.keys(respostas),
    fonte: { anamneseId: a.id, data: dataFonte ? new Date(dataFonte).toISOString().slice(0, 10) : undefined },
  };
}
