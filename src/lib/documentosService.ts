import { addDoc, collection, deleteDoc, doc, getDocs, query, setDoc, updateDoc, where } from 'firebase/firestore';
import { auth, db } from './firebase';
import {
  caminhoStorage, gerarPdfParecer, montarMetadados, proximaVersao, validarArquivo,
  type MetadadosDocumento, type Parecer,
} from './documentos';

export interface DocumentoClinico extends MetadadosDocumento { id: string }


async function apiDocumento(metodo: string, patientId: string, arquivo: string, corpo?: Blob, tipo?: string): Promise<Response> {
  const usuario = auth.currentUser;
  if (!usuario) throw new Error('Sessão expirada. Entre novamente.');
  const token = await usuario.getIdToken();
  const resposta = await fetch(`/api/documentos/${encodeURIComponent(patientId)}/${encodeURIComponent(arquivo)}`, {
    method: metodo,
    headers: { Authorization: `Bearer ${token}`, ...(tipo ? { 'Content-Type': tipo } : {}) },
    body: corpo,
  });
  if (!resposta.ok) throw new Error('Falha no armazenamento seguro do documento.');
  return resposta;
}

const COLECAO = 'clinical_documents';
const AUDITORIA = 'clinical_document_audit';

async function auditar(ownerId: string, documentoId: string, patientId: string, acao: string) {
  try {
    await addDoc(collection(db, AUDITORIA), {
      ownerId, documentoId, patientId, acao, atorId: ownerId,
      criadoEm: new Date().toISOString(),
    });
  } catch { /* auditoria nao deve bloquear a operacao principal ja concluida */ }
}

function novoId(): string {
  return typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID() : `doc-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export async function listarDocumentos(ownerId: string): Promise<DocumentoClinico[]> {
  const snap = await getDocs(query(collection(db, COLECAO), where('ownerId', '==', ownerId)));
  return snap.docs
    .map((d) => ({ id: d.id, ...(d.data() as MetadadosDocumento) }))
    .filter((d) => d.status !== 'excluido')
    .sort((a, b) => b.criadoEm.localeCompare(a.criadoEm));
}

export async function enviarDocumentoRecebido(p: {
  ownerId: string; patientId: string; arquivo: File; categoria: string;
  descricao?: string; dataDocumento?: string;
}): Promise<DocumentoClinico> {
  const validacao = validarArquivo(p.arquivo);
  if (!validacao.ok) throw new Error(validacao.erro);
  if (!p.ownerId || !p.patientId) throw new Error('Selecione o paciente antes de enviar.');
  const id = novoId();
  const storagePath = caminhoStorage(p.ownerId, p.patientId, id, validacao.extensao);
  const mimeType = p.arquivo.type || 'application/octet-stream';
  await apiDocumento('PUT', p.patientId, `${id}.${validacao.extensao}`, p.arquivo, mimeType);
  const metadados = montarMetadados({
    ownerId: p.ownerId, patientId: p.patientId, origem: 'recebido', categoria: p.categoria,
    descricao: p.descricao, nomeOriginal: p.arquivo.name, mimeType,
    tamanhoBytes: p.arquivo.size, extensao: validacao.extensao, storagePath,
    dataDocumento: p.dataDocumento,
  });
  try {
    await setDoc(doc(db, COLECAO, id), metadados);
  } catch (e) {
    await apiDocumento('DELETE', p.patientId, storagePath.split('/').pop() || '').catch(() => undefined);
    throw e;
  }
  await auditar(p.ownerId, id, p.patientId, 'criacao');
  return { id, ...metadados };
}

/** Salva o PDF do parecer como nova versao, preservando as anteriores. */
export async function salvarRelatorioPdf(p: {
  ownerId: string; patientId: string; parecer: Parecer; nomePaciente?: string;
}): Promise<DocumentoClinico> {
  if (!p.ownerId || !p.patientId) throw new Error('Selecione o paciente antes de gerar.');
  const relatorioId = `parecer-${p.patientId}`;
  const existentes = (await listarDocumentos(p.ownerId))
    .filter((d) => d.origem === 'relatorio_saluve' && d.relatorioId === relatorioId);
  const versao = proximaVersao(existentes.map((d) => d.versao));
  const pdf = gerarPdfParecer(p.parecer);
  const blob = new Blob([pdf.buffer as ArrayBuffer], { type: 'application/pdf' });
  const id = novoId();
  const storagePath = caminhoStorage(p.ownerId, p.patientId, id, 'pdf');
  await apiDocumento('PUT', p.patientId, `${id}.pdf`, blob, 'application/pdf');
  const metadados = montarMetadados({
    ownerId: p.ownerId, patientId: p.patientId, origem: 'relatorio_saluve',
    categoria: 'parecer_psicopedagogico',
    descricao: `Parecer técnico-psicopedagógico v${versao}`,
    nomeOriginal: `parecer-psicopedagogico-v${versao}.pdf`, mimeType: 'application/pdf',
    tamanhoBytes: blob.size, extensao: 'pdf', storagePath,
    dataDocumento: p.parecer.dataEmissao, versao, relatorioId, secoes: p.parecer.secoes,
  });
  try {
    await setDoc(doc(db, COLECAO, id), metadados);
  } catch (e) {
    await apiDocumento('DELETE', p.patientId, storagePath.split('/').pop() || '').catch(() => undefined);
    throw e;
  }
  await auditar(p.ownerId, id, p.patientId, 'geracao_relatorio');
  return { id, ...metadados };
}

/** Download autenticado via SDK (sem URL publica permanente). */
export async function baixarDocumento(documento: DocumentoClinico): Promise<void> {
  const blob = await (await apiDocumento('GET', documento.patientId, documento.storagePath.split('/').pop() || '')).blob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = documento.nomeOriginal || 'documento';
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
  await auditar(documento.ownerId, documento.id, documento.patientId, 'download');
}

export async function atualizarDescricao(documento: DocumentoClinico, descricao: string): Promise<void> {
  await updateDoc(doc(db, COLECAO, documento.id), {
    descricao, atualizadoEm: new Date().toISOString(),
  });
  await auditar(documento.ownerId, documento.id, documento.patientId, 'edicao_metadados');
}

/** Exclusao definitiva do arquivo e dos metadados; a auditoria permanece. */
export async function excluirDocumento(documento: DocumentoClinico): Promise<void> {
  await auditar(documento.ownerId, documento.id, documento.patientId, 'exclusao');
  await apiDocumento('DELETE', documento.patientId, documento.storagePath.split('/').pop() || '');
  await deleteDoc(doc(db, COLECAO, documento.id));
}
