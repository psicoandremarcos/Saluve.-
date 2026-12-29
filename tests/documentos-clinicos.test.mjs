import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  TAMANHO_MAXIMO_BYTES, calcularIdade, caminhoStorage, filtrarDocumentos,
  gerarPdfParecer, montarMetadados, montarParecer, proximaVersao,
  secoesPendentes, validarArquivo, SECOES_MODELO,
} from '../src/lib/documentos.ts';

// 1. Validacao de tipo/MIME/tamanho
for (const [name, type] of [
  ['laudo.pdf', 'application/pdf'], ['doc.doc', 'application/msword'],
  ['doc.docx', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'],
  ['foto.jpg', 'image/jpeg'], ['foto.png', 'image/png'],
]) assert.equal(validarArquivo({ name, type, size: 1024 }).ok, true, name);
for (const arquivo of [
  { name: 'x.exe', type: 'application/octet-stream', size: 10 },
  { name: 'x.html', type: 'text/html', size: 10 },
  { name: 'x.svg', type: 'image/svg+xml', size: 10 },
  { name: 'x.pdf', type: 'text/html', size: 10 },
  { name: 'x.pdf', type: 'application/pdf', size: TAMANHO_MAXIMO_BYTES + 1 },
  { name: 'x.pdf', type: 'application/pdf', size: 0 },
]) assert.equal(validarArquivo(arquivo).ok, false, arquivo.name);

// 2. Metadados, ownerId e caminho segregado sem nome original
const caminho = caminhoStorage('dono1', 'pac1', 'doc1', 'pdf');
assert.equal(caminho, 'clinical-documents/dono1/pac1/doc1.pdf');
const meta = montarMetadados({
  ownerId: 'dono1', patientId: 'pac1', origem: 'recebido', nomeOriginal: 'laudo.pdf',
  mimeType: 'application/pdf', tamanhoBytes: 10, extensao: 'pdf', storagePath: caminho,
  agora: '2026-12-29T00:00:00.000Z',
});
assert.equal(meta.ownerId, 'dono1');
assert.equal(meta.criadoPor, 'dono1');
assert.equal(meta.origem, 'recebido');
assert.ok(meta.criadoEm && meta.atualizadoEm && meta.dataDocumento);

// 3. Separacao recebido vs relatorio Saluve
const docs = [
  { origem: 'recebido', nomeOriginal: 'a.pdf', categoria: 'laudo', descricao: '', patientId: 'p1' },
  { origem: 'relatorio_saluve', nomeOriginal: 'parecer.pdf', categoria: 'parecer', descricao: '', patientId: 'p1' },
];
assert.equal(filtrarDocumentos(docs, 'recebido').length, 1);
assert.equal(filtrarDocumentos(docs, 'relatorio_saluve')[0].nomeOriginal, 'parecer.pdf');

// 4/5/6. Estrutura do modelo, idade e dado ausente nao inventado
const parecer = montarParecer(
  { id: 'p1', name: 'Crianca Ficticia', birthDate: '2020-01-31', school: 'Escola Ficticia', guardianName: 'Responsavel Ficticio' },
  {},
  { profissionalNome: 'Profissional Ficticio', municipio: 'Fortaleza', uf: 'CE', dataEmissao: '2026-12-29' },
);
assert.deepEqual(parecer.secoes.map((s) => s.titulo), SECOES_MODELO);
assert.equal(parecer.titulo, 'PARECER TÉCNICO-PSICOPEDAGÓGICO');
assert.match(parecer.identificacao.find((c) => c.rotulo.startsWith('Idade')).valor, /6 anos, 10 meses, 28 dias/);
assert.deepEqual(calcularIdade('2020-02-29', '2021-02-28'), { anos: 0, meses: 11, dias: 30, texto: '11 meses, 30 dias' });
assert.equal(calcularIdade('2020-01-01', '2020-01-01').texto, '0 dias');
assert.ok(secoesPendentes(parecer).some((t) => t.includes('BNCC')));
assert.ok(secoesPendentes(parecer).some((t) => t.includes('REFERÊNCIAS')));
assert.match(parecer.secoes[1].conteudo, /não diagnóstica/);

// 7. Versionamento preserva anteriores (proxima e sempre maior)
assert.equal(proximaVersao([]), 1);
assert.equal(proximaVersao([1, 2]), 3);
assert.equal(proximaVersao([3, 1]), 4);

// 8. Regras: dono, tipo, tamanho e negacao geral
const worker = readFileSync(new URL('../src/index.ts', import.meta.url), 'utf8');
assert.match(worker, /handleDocumentos/);
assert.match(worker, /verifyFirebaseIdToken/);
assert.match(worker, /clinical-documents\/\$\{uid\}/);
assert.match(worker, /DOC_MAX = 20 \* 1024 \* 1024/);
const wrangler = readFileSync(new URL('../wrangler.jsonc', import.meta.url), 'utf8');
assert.match(wrangler, /saluve-documentos-privados/);
const firestoreRules = readFileSync(new URL('../firestore.rules', import.meta.url), 'utf8');
assert.match(firestoreRules, /match \/clinical_documents\/\{documentId\}/);
assert.match(firestoreRules, /match \/clinical_document_audit\/\{auditId\}/);
assert.match(firestoreRules, /data\.ownerId == request\.auth\.uid/);

// 9. PDF nao vazio, cabecalho e secoes
const pdf = gerarPdfParecer(parecer);
const texto = Buffer.from(pdf).toString('latin1');
assert.ok(pdf.length > 1000);
assert.ok(texto.startsWith('%PDF-1.4'));
assert.match(texto, /PARECER/);
assert.match(texto, /IDENTIFICA/);
assert.match(texto, /Psicopedagogo/);
assert.match(texto, /29 de dezembro de 2026/);

console.log('documentos-clinicos: ok');
