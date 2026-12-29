import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Download, FileText, FolderOpen, Trash2, Upload } from 'lucide-react';
import type { Patient } from '../types/saluve';
import { filtrarDocumentos, type OrigemDocumento } from '../lib/documentos';
import {
  baixarDocumento, enviarDocumentoRecebido, excluirDocumento, listarDocumentos,
  type DocumentoClinico,
} from '../lib/documentosService';

interface Props { ownerUid: string; patients: Patient[] }

const CATEGORIAS = [
  ['laudo', 'Laudo'], ['exame', 'Exame'], ['relatorio_escola', 'Relatório da escola'],
  ['relatorio_externo', 'Relatório de outro profissional'], ['documento_pessoal', 'Documento pessoal'],
  ['outro', 'Outro'],
] as const;

const formatarTamanho = (bytes: number) => bytes < 1024 * 1024
  ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`;

export default function DocumentosView({ ownerUid, patients }: Props) {
  const [documentos, setDocumentos] = useState<DocumentoClinico[]>([]);
  const [origem, setOrigem] = useState<OrigemDocumento>('recebido');
  const [patientId, setPatientId] = useState('');
  const [busca, setBusca] = useState('');
  const [categoria, setCategoria] = useState<string>('laudo');
  const [descricao, setDescricao] = useState('');
  const [dataDocumento, setDataDocumento] = useState(new Date().toISOString().slice(0, 10));
  const [arquivo, setArquivo] = useState<File | null>(null);
  const [carregando, setCarregando] = useState(false);
  const [erro, setErro] = useState('');
  const [aviso, setAviso] = useState('');

  const recarregar = useCallback(async () => {
    if (!ownerUid) return;
    setCarregando(true); setErro('');
    try { setDocumentos(await listarDocumentos(ownerUid)); }
    catch { setErro('Não foi possível carregar os documentos. Verifique a conexão e tente novamente.'); }
    finally { setCarregando(false); }
  }, [ownerUid]);

  useEffect(() => { void recarregar(); }, [recarregar]);

  const visiveis = useMemo(
    () => filtrarDocumentos(documentos, origem, busca, patientId),
    [documentos, origem, busca, patientId],
  );
  const nomePaciente = (id: string) => patients.find((p) => p.id === id)?.name || 'Paciente';

  async function enviar(e: React.FormEvent) {
    e.preventDefault(); setErro(''); setAviso('');
    if (!arquivo) { setErro('Selecione um arquivo PDF, DOC, DOCX, JPG ou PNG (até 20 MB).'); return; }
    if (!patientId) { setErro('Selecione o paciente.'); return; }
    setCarregando(true);
    try {
      await enviarDocumentoRecebido({ ownerId: ownerUid, patientId, arquivo, categoria, descricao, dataDocumento });
      setArquivo(null); setDescricao(''); setAviso('Documento recebido salvo com segurança.');
      await recarregar();
    } catch (err) {
      setErro(err instanceof Error ? err.message : 'Falha ao enviar o documento.');
    } finally { setCarregando(false); }
  }

  async function baixar(d: DocumentoClinico) {
    setErro('');
    try { await baixarDocumento(d); }
    catch { setErro('Não foi possível baixar este documento.'); }
  }

  async function excluir(d: DocumentoClinico) {
    if (!window.confirm(`Excluir definitivamente "${d.nomeOriginal}"? O registro de auditoria será mantido.`)) return;
    setErro('');
    try { await excluirDocumento(d); setAviso('Documento excluído.'); await recarregar(); }
    catch { setErro('Não foi possível excluir este documento.'); }
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold flex items-center gap-2"><FolderOpen /> Documentos clínicos</h2>
        <p className="text-sm opacity-70">Anexos ficam em armazenamento privado na nuvem (Cloudflare R2, acesso só autenticado pelo servidor; não no aparelho nem como arquivo grande no Firestore), separados entre documentos recebidos e relatórios Saluve.</p>
      </div>
      {erro && <div role="alert" className="rounded-lg bg-red-50 text-red-800 p-3 text-sm">{erro}</div>}
      {aviso && <div className="rounded-lg bg-emerald-50 text-emerald-800 p-3 text-sm">{aviso}</div>}

      <div className="flex flex-wrap gap-3 items-end">
        <label className="text-sm">Paciente
          <select className="block mt-1 rounded-lg border p-2 min-w-56" value={patientId} onChange={(e) => setPatientId(e.target.value)}>
            <option value="">Todos os pacientes</option>
            {patients.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
        </label>
        <label className="text-sm">Buscar
          <input className="block mt-1 rounded-lg border p-2 min-w-56" value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Nome, categoria ou descrição" />
        </label>
        <div className="flex rounded-lg border overflow-hidden" role="tablist" aria-label="Origem dos documentos">
          <button type="button" onClick={() => setOrigem('recebido')} className={`px-4 py-2 text-sm ${origem === 'recebido' ? 'bg-teal-700 text-white' : ''}`}>Documentos recebidos</button>
          <button type="button" onClick={() => setOrigem('relatorio_saluve')} className={`px-4 py-2 text-sm ${origem === 'relatorio_saluve' ? 'bg-teal-700 text-white' : ''}`}>Relatórios Saluve</button>
        </div>
      </div>

      {origem === 'recebido' && (
        <form onSubmit={enviar} className="rounded-2xl border p-4 space-y-3 bg-white/60">
          <h3 className="font-semibold flex items-center gap-2"><Upload size={18} /> Anexar documento recebido</h3>
          <div className="flex flex-wrap gap-3">
            <label className="text-sm">Arquivo (PDF, DOC, DOCX, JPG, PNG · até 20 MB)
              <input type="file" accept=".pdf,.doc,.docx,.jpg,.jpeg,.png" className="block mt-1" onChange={(e) => setArquivo(e.target.files?.[0] || null)} />
            </label>
            <label className="text-sm">Categoria
              <select className="block mt-1 rounded-lg border p-2" value={categoria} onChange={(e) => setCategoria(e.target.value)}>
                {CATEGORIAS.map(([valor, rotulo]) => <option key={valor} value={valor}>{rotulo}</option>)}
              </select>
            </label>
            <label className="text-sm">Data do documento
              <input type="date" className="block mt-1 rounded-lg border p-2" value={dataDocumento} onChange={(e) => setDataDocumento(e.target.value)} />
            </label>
            <label className="text-sm flex-1 min-w-56">Descrição
              <input className="block mt-1 w-full rounded-lg border p-2" value={descricao} onChange={(e) => setDescricao(e.target.value)} placeholder="Ex.: laudo recebido da família" />
            </label>
          </div>
          <button disabled={carregando} className="rounded-lg bg-teal-700 text-white px-4 py-2 text-sm disabled:opacity-50">Salvar documento</button>
        </form>
      )}

      {carregando && <p className="text-sm">Carregando…</p>}
      {!carregando && visiveis.length === 0 && (
        <p className="text-sm opacity-70">{origem === 'recebido' ? 'Nenhum documento recebido para este filtro.' : 'Nenhum relatório Saluve gerado para este filtro. Gere em Pareceres.'}</p>
      )}
      <ul className="space-y-2">
        {visiveis.map((d) => (
          <li key={d.id} className="flex flex-wrap items-center gap-3 rounded-xl border p-3 bg-white/60">
            <FileText className="shrink-0" />
            <div className="flex-1 min-w-56">
              <p className="font-medium text-sm">{d.nomeOriginal}{d.origem === 'relatorio_saluve' ? ` · v${d.versao}` : ''}</p>
              <p className="text-xs opacity-70">{nomePaciente(d.patientId)} · {d.categoria} · {formatarTamanho(d.tamanhoBytes)} · {d.dataDocumento}{d.descricao ? ` · ${d.descricao}` : ''}</p>
            </div>
            <button type="button" onClick={() => void baixar(d)} className="flex items-center gap-1 rounded-lg border px-3 py-1.5 text-sm"><Download size={16} /> Baixar</button>
            <button type="button" onClick={() => void excluir(d)} className="flex items-center gap-1 rounded-lg border px-3 py-1.5 text-sm text-red-700"><Trash2 size={16} /> Excluir</button>
          </li>
        ))}
      </ul>
    </div>
  );
}
