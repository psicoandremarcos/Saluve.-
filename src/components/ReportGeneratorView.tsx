import React, { useMemo, useState } from 'react';
import { AlertTriangle, Download, FileText, Save } from 'lucide-react';
import type { Anamnesis, Evaluation, Evolution, Intervention, Patient } from '../types/saluve';
import {
  gerarPdfParecer, montarParecer, secoesPendentes, type Parecer,
} from '../lib/documentos';
import { salvarRelatorioPdf } from '../lib/documentosService';

interface Props {
  ownerUid: string;
  professionalName?: string;
  professionalSpecialty?: string;
  patients: Patient[];
  anamneses?: Anamnesis[];
  abaPrograms?: unknown[];
  abaSessions?: unknown[];
  missionLogs?: unknown[];
  screenings?: unknown[];
  evolutions: Evolution[];
  evaluations: Evaluation[];
  interventions: Intervention[];
  initialPatientId?: string | null;
  onRefresh?: () => Promise<void>;
  onSaveReport?: (patientId: string, reportTitle: string, reportContent: string) => void;
}

/**
 * Gerador do Parecer Tecnico-Psicopedagogico, fiel a estrutura do modelo
 * clinico original do proprietario. Preenche apenas com dados registrados;
 * secoes sem registro ficam vazias e sinalizadas para completar na previa.
 */
export default function ReportGeneratorView({ ownerUid, professionalName, patients, evolutions, evaluations, interventions, initialPatientId, onRefresh, onSaveReport }: Props) {
  const [patientId, setPatientId] = useState(initialPatientId || '');
  const [profissional, setProfissional] = useState(professionalName || '');
  const [municipio, setMunicipio] = useState('');
  const [uf, setUf] = useState('');
  const [dataEmissao, setDataEmissao] = useState(new Date().toISOString().slice(0, 10));
  const [parecer, setParecer] = useState<Parecer | null>(null);
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState('');
  const [aviso, setAviso] = useState('');

  const paciente = useMemo(() => patients.find((p) => p.id === patientId), [patients, patientId]);
  const pendentes = parecer ? secoesPendentes(parecer) : [];

  function montar() {
    setErro(''); setAviso('');
    if (!paciente) { setErro('Selecione o paciente.'); return; }
    setParecer(montarParecer(
      {
        id: paciente.id, name: paciente.name, birthDate: paciente.birthDate,
        school: paciente.school, schoolYear: paciente.schoolStage,
        guardianName: paciente.guardianName, notes: paciente.notes,
      },
      {
        evolucoes: evolutions.filter((e) => e.patientId === paciente.id && e.type !== 'report')
          .map((e) => ({ date: e.date, content: e.content, type: e.type })),
        avaliacoes: evaluations.filter((e) => e.patientId === paciente.id)
          .map((e) => ({ date: e.date, instrument: e.instrument, result: e.summary || e.performanceLevel, notes: e.observations })),
        intervencoes: interventions.filter((i) => i.patientId === paciente.id)
          .map((i) => ({ title: i.title, objective: i.objective, strategy: i.strategies, status: i.status })),
      },
      { profissionalNome: profissional, municipio, uf, dataEmissao },
    ));
  }

  function editarSecao(id: string, conteudo: string) {
    setParecer((atual) => atual && {
      ...atual,
      secoes: atual.secoes.map((s) => (s.id === id ? { ...s, conteudo } : s)),
    });
  }

  function baixarPdf() {
    if (!parecer) return;
    const pdf = gerarPdfParecer(parecer);
    const url = URL.createObjectURL(new Blob([pdf.buffer as ArrayBuffer], { type: 'application/pdf' }));
    const a = document.createElement('a');
    a.href = url; a.download = 'parecer-psicopedagogico.pdf';
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
  }

  async function gerarESalvar() {
    if (!parecer || !paciente) return;
    setSalvando(true); setErro(''); setAviso('');
    try {
      const salvo = await salvarRelatorioPdf({ ownerId: ownerUid, patientId: paciente.id, parecer });
      onSaveReport?.(paciente.id, `Parecer técnico-psicopedagógico v${salvo.versao}`,
        parecer.secoes.map((s) => `${s.titulo}\n${s.conteudo}`).join('\n\n'));
      await onRefresh?.(); setAviso(`Relatório Saluve salvo como versão ${salvo.versao} em Documentos clínicos. Versões anteriores foram preservadas.`);
    } catch {
      setErro('Não foi possível salvar o PDF no Firebase Storage. Verifique em homologação se o bucket e as regras (storage.rules/firestore.rules) foram publicados. Você ainda pode baixar o PDF.');
    } finally { setSalvando(false); }
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold flex items-center gap-2"><FileText /> Parecer técnico-psicopedagógico</h2>
        <p className="text-sm opacity-70">Modelo clínico do profissional, preenchido somente com dados registrados. Revise e complete a prévia editável antes de gerar o PDF; nenhum conteúdo clínico é inventado.</p>
      </div>
      {erro && <div role="alert" className="rounded-lg bg-red-50 text-red-800 p-3 text-sm">{erro}</div>}
      {aviso && <div className="rounded-lg bg-emerald-50 text-emerald-800 p-3 text-sm">{aviso}</div>}

      <div className="flex flex-wrap gap-3 items-end rounded-2xl border p-4 bg-white/60">
        <label className="text-sm">Paciente
          <select className="block mt-1 rounded-lg border p-2 min-w-56" value={patientId} onChange={(e) => { setPatientId(e.target.value); setParecer(null); }}>
            <option value="">Selecione…</option>
            {patients.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
        </label>
        <label className="text-sm">Nome do profissional
          <input className="block mt-1 rounded-lg border p-2 min-w-56" value={profissional} onChange={(e) => setProfissional(e.target.value)} placeholder="Como assina o parecer" />
        </label>
        <label className="text-sm">Município
          <input className="block mt-1 rounded-lg border p-2" value={municipio} onChange={(e) => setMunicipio(e.target.value)} />
        </label>
        <label className="text-sm">UF
          <input className="block mt-1 rounded-lg border p-2 w-20" maxLength={2} value={uf} onChange={(e) => setUf(e.target.value.toUpperCase())} />
        </label>
        <label className="text-sm">Data de emissão
          <input type="date" className="block mt-1 rounded-lg border p-2" value={dataEmissao} onChange={(e) => setDataEmissao(e.target.value)} />
        </label>
        <button type="button" onClick={montar} className="rounded-lg bg-teal-700 text-white px-4 py-2 text-sm">Montar prévia com dados registrados</button>
      </div>

      {parecer && (
        <div className="space-y-4">
          <div className="text-center">
            <h3 className="text-lg font-bold">{parecer.titulo}</h3>
            <p className="text-sm opacity-70">{parecer.subtitulo}</p>
          </div>
          {pendentes.length > 0 && (
            <div className="flex gap-2 rounded-lg bg-amber-50 text-amber-900 p-3 text-sm">
              <AlertTriangle size={18} className="shrink-0" />
              <span>Sem dado registrado nestas seções (complete na prévia, se aplicável): {pendentes.join('; ')}.</span>
            </div>
          )}
          {parecer.secoes.map((secao) => (
            <label key={secao.id} className="block">
              <span className="font-semibold text-sm">{secao.titulo}</span>
              <textarea
                className="mt-1 w-full rounded-lg border p-3 text-sm" rows={secao.id === 'identificacao' ? 7 : 5}
                value={secao.conteudo} onChange={(e) => editarSecao(secao.id, e.target.value)}
                placeholder="Sem dado registrado — complete aqui, se aplicável."
              />
            </label>
          ))}
          <p className="text-sm opacity-70">Fecho: {parecer.municipio || 'Município'}{parecer.uf ? ` – ${parecer.uf}` : ''}, data de emissão por extenso, linha de assinatura, {parecer.profissionalNome || 'nome do profissional'}, Psicopedagogo.</p>
          <div className="flex flex-wrap gap-3">
            <button type="button" disabled={salvando} onClick={() => void gerarESalvar()} className="flex items-center gap-2 rounded-lg bg-teal-700 text-white px-4 py-2 text-sm disabled:opacity-50"><Save size={16} /> Gerar PDF e salvar nova versão</button>
            <button type="button" onClick={baixarPdf} className="flex items-center gap-2 rounded-lg border px-4 py-2 text-sm"><Download size={16} /> Baixar PDF sem salvar</button>
          </div>
        </div>
      )}
    </div>
  );
}
