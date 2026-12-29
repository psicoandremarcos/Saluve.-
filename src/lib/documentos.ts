// Documentos clinicos + Parecer Tecnico-Psicopedagogico.
// Estrutura fiel ao modelo clinico original do proprietario (sem dados do exemplo).
// Logica pura e testavel: nenhuma chamada de rede aqui.

export type OrigemDocumento = 'recebido' | 'relatorio_saluve';

export const TAMANHO_MAXIMO_BYTES = 20 * 1024 * 1024; // 20 MB

export const TIPOS_PERMITIDOS: Record<string, string[]> = {
  pdf: ['application/pdf'],
  doc: ['application/msword'],
  docx: ['application/vnd.openxmlformats-officedocument.wordprocessingml.document'],
  jpg: ['image/jpeg'],
  jpeg: ['image/jpeg'],
  png: ['image/png'],
};

export interface ArquivoInfo { name: string; type: string; size: number }
export interface ValidacaoArquivo { ok: boolean; erro?: string; extensao: string }

export function extensaoDe(nome: string): string {
  const partes = String(nome || '').trim().toLowerCase().split('.');
  return partes.length > 1 ? partes[partes.length - 1] : '';
}

export function validarArquivo(arquivo: ArquivoInfo): ValidacaoArquivo {
  const extensao = extensaoDe(arquivo?.name || '');
  if (!arquivo || !arquivo.name) return { ok: false, erro: 'Nenhum arquivo selecionado.', extensao };
  if (/[\\/\0]/.test(arquivo.name) || arquivo.name.includes('..'))
    return { ok: false, erro: 'Nome de arquivo invalido.', extensao };
  const mimes = TIPOS_PERMITIDOS[extensao];
  if (!mimes) return { ok: false, erro: 'Tipo nao permitido. Envie PDF, DOC, DOCX, JPG ou PNG.', extensao };
  // Alguns navegadores/SO enviam MIME vazio para DOC; nesse caso a extensao manda.
  if (arquivo.type && !mimes.includes(arquivo.type))
    return { ok: false, erro: 'O conteudo do arquivo nao corresponde a extensao.', extensao };
  if (!arquivo.size || arquivo.size <= 0) return { ok: false, erro: 'Arquivo vazio.', extensao };
  if (arquivo.size > TAMANHO_MAXIMO_BYTES)
    return { ok: false, erro: 'Arquivo acima do limite de 20 MB.', extensao };
  return { ok: true, extensao };
}

const seguro = (v: string) => String(v || '').replace(/[^A-Za-z0-9_-]/g, '_');

/** Caminho no Storage segregado por dono, sem nome original identificavel. */
export function caminhoStorage(ownerId: string, patientId: string, documentoId: string, extensao: string): string {
  return `clinical-documents/${seguro(ownerId)}/${seguro(patientId)}/${seguro(documentoId)}.${seguro(extensao).toLowerCase()}`;
}

export interface MetadadosDocumento {
  ownerId: string; patientId: string; origem: OrigemDocumento; categoria: string;
  descricao: string; nomeOriginal: string; mimeType: string; tamanhoBytes: number;
  extensao: string; storagePath: string; dataDocumento: string; versao: number;
  relatorioId: string; secoes: SecaoRelatorio[]; status: string;
  criadoEm: string; atualizadoEm: string; criadoPor: string;
}

export function montarMetadados(p: {
  ownerId: string; patientId: string; origem: OrigemDocumento; categoria?: string;
  descricao?: string; nomeOriginal: string; mimeType: string; tamanhoBytes: number;
  extensao: string; storagePath: string; dataDocumento?: string; versao?: number;
  relatorioId?: string; secoes?: SecaoRelatorio[]; agora?: string;
}): MetadadosDocumento {
  const agora = p.agora || new Date().toISOString();
  return {
    ownerId: p.ownerId, patientId: p.patientId, origem: p.origem,
    categoria: p.categoria || (p.origem === 'recebido' ? 'documento_recebido' : 'parecer_psicopedagogico'),
    descricao: p.descricao || '', nomeOriginal: p.nomeOriginal, mimeType: p.mimeType,
    tamanhoBytes: p.tamanhoBytes, extensao: p.extensao, storagePath: p.storagePath,
    dataDocumento: p.dataDocumento || agora.slice(0, 10), versao: p.versao || 1,
    relatorioId: p.relatorioId || '', secoes: p.secoes || [], status: 'ativo',
    criadoEm: agora, atualizadoEm: agora, criadoPor: p.ownerId,
  };
}

export function proximaVersao(versoesExistentes: number[]): number {
  const validas = (versoesExistentes || []).filter((v) => Number.isFinite(v) && v > 0);
  return validas.length ? Math.max(...validas) + 1 : 1;
}

export function filtrarDocumentos<T extends { origem: OrigemDocumento; nomeOriginal: string; categoria: string; descricao: string; patientId: string }>(
  docs: T[], origem: OrigemDocumento, busca = '', patientId = '',
): T[] {
  const q = busca.trim().toLowerCase();
  return (docs || []).filter((d) => d.origem === origem
    && (!patientId || d.patientId === patientId)
    && (!q || `${d.nomeOriginal} ${d.categoria} ${d.descricao}`.toLowerCase().includes(q)));
}

// ---------- Idade e datas ----------
export interface Idade { anos: number; meses: number; dias: number; texto: string }

function parseData(v: string | Date): Date | null {
  if (v instanceof Date) return isNaN(v.getTime()) ? null : v;
  const m = String(v || '').match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (m) return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  const d = new Date(v);
  return isNaN(d.getTime()) ? null : d;
}

export function calcularIdade(nascimento: string, referencia: string | Date = new Date()): Idade | null {
  const nasc = parseData(nascimento); const ref = parseData(referencia as string);
  if (!nasc || !ref || ref < nasc) return null;
  let anos = ref.getFullYear() - nasc.getFullYear();
  let meses = ref.getMonth() - nasc.getMonth();
  let dias = ref.getDate() - nasc.getDate();
  if (dias < 0) {
    meses -= 1;
    dias += new Date(ref.getFullYear(), ref.getMonth(), 0).getDate();
  }
  if (meses < 0) { anos -= 1; meses += 12; }
  const partes: string[] = [];
  if (anos) partes.push(`${anos} ano${anos > 1 ? 's' : ''}`);
  if (meses) partes.push(`${meses} ${meses > 1 ? 'meses' : 'mes'}`);
  if (dias || !partes.length) partes.push(`${dias} dia${dias === 1 ? '' : 's'}`);
  return { anos, meses, dias, texto: partes.join(', ') };
}

const MESES = ['janeiro','fevereiro','marco','abril','maio','junho','julho','agosto','setembro','outubro','novembro','dezembro'];
export function dataPorExtenso(v: string | Date): string {
  const d = parseData(v as string);
  if (!d) return '';
  return `${d.getDate()} de ${MESES[d.getMonth()]} de ${d.getFullYear()}`;
}
export function dataBR(v: string): string {
  const d = parseData(v);
  if (!d) return '';
  const p = (n: number) => String(n).padStart(2, '0');
  return `${p(d.getDate())}/${p(d.getMonth() + 1)}/${d.getFullYear()}`;
}

// ---------- Modelo do parecer (estrutura do modelo clinico original) ----------
export const TITULO_PARECER = 'PARECER TÉCNICO-PSICOPEDAGÓGICO';
export const SUBTITULO_PARECER = 'Acompanhamento do desenvolvimento e da aprendizagem';
export const SECOES_MODELO = [
  '1 IDENTIFICAÇÃO',
  '2 FINALIDADE E CONTEXTUALIZAÇÃO',
  '3 DESENVOLVIMENTO E APRENDIZAGEM NA FAIXA ETÁRIA',
  '4 FUNDAMENTAÇÃO CURRICULAR – BNCC',
  '5 ASPECTOS PSICOPEDAGÓGICOS A ACOMPANHAR',
  '6 REFERENCIAL TEÓRICO E ANÁLISE PSICOPEDAGÓGICA',
  '7 CONSIDERAÇÕES FINAIS E ENCAMINHAMENTOS',
  '8 REFERÊNCIAS',
];

export interface SecaoRelatorio { id: string; titulo: string; conteudo: string }
export interface CampoIdentificacao { rotulo: string; valor: string }
export interface Parecer {
  titulo: string; subtitulo: string; identificacao: CampoIdentificacao[];
  secoes: SecaoRelatorio[]; municipio: string; uf: string; dataEmissao: string;
  profissionalNome: string; profissionalTitulo: string;
}

export interface PacienteLike {
  id: string; name?: string; birthDate?: string; school?: string; schoolYear?: string;
  classGroup?: string; guardianName?: string; guardianRelation?: string; city?: string;
  mainComplaint?: string; diagnosisHypothesis?: string; potentialities?: string;
  barriers?: string; notes?: string;
}

export interface RegistrosLike {
  evolucoes?: { date?: string; content?: string; type?: string }[];
  avaliacoes?: { date?: string; instrument?: string; result?: string; notes?: string }[];
  intervencoes?: { title?: string; objective?: string; strategy?: string; status?: string }[];
}

const limpo = (v?: string) => String(v || '').trim();
const juntar = (linhas: (string | false | null | undefined)[]) => linhas.filter(Boolean).join('\n');

/**
 * Monta o parecer SOMENTE com dados registrados. Campo sem registro fica vazio
 * para o profissional completar na previa editavel; nada clinico e inventado.
 */
export function montarParecer(
  paciente: PacienteLike,
  registros: RegistrosLike = {},
  opcoes: { profissionalNome?: string; municipio?: string; uf?: string; dataEmissao?: string; natureza?: string; instituicao?: string } = {},
): Parecer {
  const dataEmissao = opcoes.dataEmissao || new Date().toISOString().slice(0, 10);
  const idade = paciente.birthDate ? calcularIdade(paciente.birthDate, dataEmissao) : null;
  const identificacao: CampoIdentificacao[] = [
    { rotulo: 'Instituição de ensino', valor: limpo(opcoes.instituicao) || limpo(paciente.school) },
    { rotulo: 'Criança', valor: limpo(paciente.name) },
    { rotulo: 'Data de nascimento', valor: paciente.birthDate ? dataBR(paciente.birthDate) : '' },
    { rotulo: 'Idade na data de emissão', valor: idade ? idade.texto : '' },
    { rotulo: 'Responsável', valor: juntar([limpo(paciente.guardianName), limpo(paciente.guardianRelation) && `(${limpo(paciente.guardianRelation)})`]).replace('\n(', ' (') },
    { rotulo: 'Município', valor: limpo(opcoes.municipio) || limpo(paciente.city) },
    { rotulo: 'Natureza do documento', valor: limpo(opcoes.natureza) || 'Parecer técnico-psicopedagógico de acompanhamento do desenvolvimento e da aprendizagem' },
  ];
  const evos = (registros.evolucoes || []).filter((e) => limpo(e.content));
  const avals = registros.avaliacoes || [];
  const ints = registros.intervencoes || [];
  const secoes: SecaoRelatorio[] = [
    { id: 'identificacao', titulo: SECOES_MODELO[0], conteudo: identificacao.map((c) => `${c.rotulo}: ${c.valor}`).join('\n') },
    { id: 'finalidade', titulo: SECOES_MODELO[1], conteudo: 'Este parecer tem por finalidade registrar, de forma técnica, o acompanhamento psicopedagógico do desenvolvimento e da aprendizagem da criança identificada, a partir dos dados registrados no atendimento. Trata-se de documento de natureza não diagnóstica: não substitui avaliação médica, psicológica ou de outra especialidade, e suas considerações limitam-se às informações registradas até a data de emissão.' },
    { id: 'desenvolvimento', titulo: SECOES_MODELO[2], conteudo: juntar([
      idade && `Idade na data de emissão: ${idade.texto}.`,
      limpo(paciente.schoolYear) && `Ano escolar registrado: ${limpo(paciente.schoolYear)}.`,
      limpo(paciente.classGroup) && `Turma registrada: ${limpo(paciente.classGroup)}.`,
      limpo(paciente.potentialities) && `Potencialidades registradas: ${limpo(paciente.potentialities)}`,
      limpo(paciente.barriers) && `Barreiras registradas: ${limpo(paciente.barriers)}`,
    ]) },
    // BNCC: sem codigo registrado, fica vazio para o profissional indicar os aplicaveis.
    { id: 'bncc', titulo: SECOES_MODELO[3], conteudo: '' },
    { id: 'aspectos', titulo: SECOES_MODELO[4], conteudo: juntar([
      limpo(paciente.mainComplaint) && `5.1 Queixa principal registrada: ${limpo(paciente.mainComplaint)}`,
      limpo(paciente.diagnosisHypothesis) && `5.2 Hipótese registrada em prontuário (a confirmar por avaliação específica): ${limpo(paciente.diagnosisHypothesis)}`,
      ...avals.map((a, i) => `5.${i + 3} Avaliação registrada${a.date ? ` em ${dataBR(a.date)}` : ''}${limpo(a.instrument) ? ` (${limpo(a.instrument)})` : ''}: ${limpo(a.result) || limpo(a.notes)}`),
    ]) },
    { id: 'analise', titulo: SECOES_MODELO[5], conteudo: juntar([
      evos.length ? `Registros de evolução considerados: ${evos.length}.` : '',
      ...evos.slice(-10).map((e) => `${e.date ? dataBR(e.date) + ' — ' : ''}${limpo(e.content)}`),
      ...ints.map((i) => limpo(i.objective) && `Objetivo de intervenção registrado${limpo(i.title) ? ` (${limpo(i.title)})` : ''}: ${limpo(i.objective)}`),
    ]) },
    { id: 'consideracoes', titulo: SECOES_MODELO[6], conteudo: juntar(
      ints.filter((i) => limpo(i.strategy)).map((i) => `- ${limpo(i.strategy)}`),
    ) },
    { id: 'referencias', titulo: SECOES_MODELO[7], conteudo: '' },
  ];
  return {
    titulo: TITULO_PARECER, subtitulo: SUBTITULO_PARECER, identificacao, secoes,
    municipio: limpo(opcoes.municipio) || limpo(paciente.city), uf: limpo(opcoes.uf),
    dataEmissao, profissionalNome: limpo(opcoes.profissionalNome),
    profissionalTitulo: 'Psicopedagogo',
  };
}

/** Secoes sem conteudo (para sinalizar na previa, sem inventar texto). */
export function secoesPendentes(parecer: Parecer): string[] {
  return parecer.secoes.filter((s) => !s.conteudo.trim()).map((s) => s.titulo);
}

// ---------- PDF (A4, sem biblioteca externa) ----------
interface LinhaPdf { texto: string; negrito?: boolean; tamanho?: number; centro?: boolean; espacoAntes?: number }

function quebrar(texto: string, largura: number): string[] {
  const linhas: string[] = [];
  for (const paragrafo of String(texto || '').split('\n')) {
    if (!paragrafo.trim()) { linhas.push(''); continue; }
    let atual = '';
    for (const palavra of paragrafo.split(/\s+/)) {
      if ((atual + ' ' + palavra).trim().length > largura && atual) { linhas.push(atual); atual = palavra; }
      else atual = (atual + ' ' + palavra).trim();
    }
    if (atual) linhas.push(atual);
  }
  return linhas;
}

export function linhasDoParecer(p: Parecer): LinhaPdf[] {
  const linhas: LinhaPdf[] = [
    { texto: p.titulo, negrito: true, tamanho: 15, centro: true },
    { texto: p.subtitulo, tamanho: 11, centro: true, espacoAntes: 4 },
  ];
  for (const secao of p.secoes) {
    linhas.push({ texto: secao.titulo, negrito: true, tamanho: 12, espacoAntes: 14 });
    for (const l of quebrar(secao.conteudo, 92)) linhas.push({ texto: l, tamanho: 11 });
  }
  const localData = [p.municipio && p.uf ? `${p.municipio} – ${p.uf}` : p.municipio, dataPorExtenso(p.dataEmissao)].filter(Boolean).join(', ');
  linhas.push({ texto: localData ? `${localData}.` : '', tamanho: 11, espacoAntes: 24 });
  linhas.push({ texto: '________________________________________', tamanho: 11, centro: true, espacoAntes: 36 });
  if (p.profissionalNome) linhas.push({ texto: p.profissionalNome, negrito: true, tamanho: 11, centro: true });
  linhas.push({ texto: p.profissionalTitulo, tamanho: 11, centro: true });
  return linhas;
}

const paraLatin1 = (s: string) => s.replace(/[–—]/g, '-').replace(/[“”]/g, '"').replace(/[‘’]/g, "'")
  .split('').map((c) => (c.charCodeAt(0) <= 255 ? c : '?')).join('');
const escaparPdf = (s: string) => paraLatin1(s).replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)');

export function gerarPdfParecer(parecer: Parecer): Uint8Array {
  const linhas = linhasDoParecer(parecer);
  const paginas: LinhaPdf[][] = [];
  let pagina: LinhaPdf[] = []; let y = 800;
  for (const linha of linhas) {
    const altura = (linha.tamanho || 11) + 5 + (linha.espacoAntes || 0);
    if (y - altura < 56 && pagina.length) { paginas.push(pagina); pagina = []; y = 800; }
    pagina.push(linha); y -= altura;
  }
  if (pagina.length || !paginas.length) paginas.push(pagina);

  const objetos: string[] = [];
  const fonteNormal = 3; const fonteNegrito = 4;
  const idsPaginas = paginas.map((_, i) => 5 + i * 2);
  objetos[1] = '<< /Type /Catalog /Pages 2 0 R >>';
  objetos[2] = `<< /Type /Pages /Kids [${idsPaginas.map((id) => `${id} 0 R`).join(' ')}] /Count ${paginas.length} >>`;
  objetos[fonteNormal] = '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>';
  objetos[fonteNegrito] = '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>';
  paginas.forEach((linhasPagina, i) => {
    const idPagina = idsPaginas[i]; const idConteudo = idPagina + 1;
    objetos[idPagina] = `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 ${fonteNormal} 0 R /F2 ${fonteNegrito} 0 R >> >> /Contents ${idConteudo} 0 R >>`;
    let cy = 800; const comandos: string[] = [];
    for (const linha of linhasPagina) {
      cy -= (linha.espacoAntes || 0) + (linha.tamanho || 11);
      if (linha.texto) {
        const x = linha.centro ? Math.max(56, (595 - linha.texto.length * (linha.tamanho || 11) * 0.52) / 2) : 56;
        comandos.push(`BT /${linha.negrito ? 'F2' : 'F1'} ${linha.tamanho || 11} Tf ${x.toFixed(1)} ${cy.toFixed(1)} Td (${escaparPdf(linha.texto)}) Tj ET`);
      }
      cy -= 5;
    }
    const stream = comandos.join('\n');
    objetos[idConteudo] = `<< /Length ${paraLatin1(stream).length} >>\nstream\n${stream}\nendstream`;
  });

  let pdf = '%PDF-1.4\n'; const offsets: number[] = [0];
  for (let id = 1; id < objetos.length; id++) {
    offsets[id] = paraLatin1(pdf).length;
    pdf += `${id} 0 obj\n${objetos[id]}\nendobj\n`;
  }
  const xref = paraLatin1(pdf).length;
  pdf += `xref\n0 ${objetos.length}\n0000000000 65535 f \n`;
  for (let id = 1; id < objetos.length; id++) pdf += `${String(offsets[id]).padStart(10, '0')} 00000 n \n`;
  pdf += `trailer\n<< /Size ${objetos.length} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`;
  const latin = paraLatin1(pdf);
  const bytes = new Uint8Array(latin.length);
  for (let i = 0; i < latin.length; i++) bytes[i] = latin.charCodeAt(i) & 0xff;
  return bytes;
}
