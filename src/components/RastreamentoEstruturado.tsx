import { useEffect, useMemo, useRef, useState } from 'react';
import type { Anamnesis, Patient, Screening } from '../types/saluve';
import { saveScreening } from '../lib/firestoreService'; import PerfilFuncionalPlayPanel from './PerfilFuncionalPlayPanel';
import { INSTRUMENTOS_PADRONIZADOS_AUTORIZADOS, ROTEIROS_RASTREAMENTO, ROTULO_NATUREZA, buscarRoteiro } from '../lib/rastreamentoInstrumentos';
import { autopreencherProtocoloDaAnamnese } from '../lib/anamneseProtocolo';
import { LIMITE_PAYLOAD_ESTRUTURADO, PREFIXO_PAYLOAD_RASTREAMENTO, perguntasNumeradas, podeFinalizar, progressoRastreamento, resumoDescritivo, textoRelatorioRastreamento, textoResumoArmazenado, type FonteAnamnese, type IdentificacaoRastreamento, type RespostasRastreamento } from '../lib/rastreamento';

// Persistencia: payload completo versionado em structuredPayload (campo
// proprio, limite explicito). observations guarda apenas um ponteiro
// compativel com versoes antigas; registros legados sem prefixo sao
// preservados e nao sao interpretados. Nada e truncado silenciosamente.
const PREFIXO = PREFIXO_PAYLOAD_RASTREAMENTO;
interface Payload { instrumentId: string; perguntasVersao?: number; status: 'rascunho' | 'finalizado'; answers: RespostasRastreamento; currentSection: number; respondent: string; completedAt?: string | null; identificacao?: IdentificacaoRastreamento; fonteAnamnese?: FonteAnamnese; autopreenchidos?: string[] }
function decodificar(s: Screening): Payload | null {
  try {
    const bruto = s.structuredPayload?.startsWith(PREFIXO) ? s.structuredPayload : s.observations?.startsWith(PREFIXO) ? s.observations : null;
    if (!bruto) return null;
    const p = JSON.parse(bruto.slice(PREFIXO.length));
    return buscarRoteiro(p.instrumentId) && p.answers ? p : null;
  } catch { return null; }
}
const hoje = () => new Date().toISOString().slice(0, 10);
function idadeDe(nascimento?: string, referencia = new Date()): string {
  if (!nascimento) return '';
  const nasc = new Date(`${nascimento.slice(0, 10)}T00:00:00`);
  if (Number.isNaN(nasc.getTime())) return '';
  let anos = referencia.getFullYear() - nasc.getFullYear();
  const aniversario = new Date(referencia.getFullYear(), nasc.getMonth(), nasc.getDate());
  if (referencia < aniversario) anos -= 1;
  return anos >= 0 ? `${anos} anos` : '';
}
function identificacaoDoPaciente(patient: Patient | undefined, dataAvaliacao: string, profissional?: string): IdentificacaoRastreamento {
  const nascimento = patient?.birthDate ? patient.birthDate.slice(0, 10) : '';
  return {
    nome: patient?.name || '', nascimento, idade: idadeDe(nascimento),
    escola: patient?.school || '', anoTurma: patient?.schoolStage || '',
    responsavel: patient?.guardianName || '', dataAvaliacao, profissional: profissional || '',
  };
}
export default function RastreamentoEstruturado({ patients, screenings, anamneses = [], ownerUid, professionalName }: { patients: Patient[]; screenings: Screening[]; anamneses?: Anamnesis[]; ownerUid: string; professionalName?: string }) {
  const [patientId, setPatientId] = useState('');
  const [instrumentId, setInstrumentId] = useState(ROTEIROS_RASTREAMENTO[0].id);
  const [answers, setAnswers] = useState<RespostasRastreamento>({});
  const [identificacao, setIdentificacao] = useState<IdentificacaoRastreamento>({});
  const [sectionIdx, setSectionIdx] = useState(0);
  const [recordId, setRecordId] = useState<string | undefined>(undefined);
  const [status, setStatus] = useState<'rascunho' | 'finalizado'>('rascunho');
  const [respondent, setRespondent] = useState('guardian');
  const [appliedDate, setAppliedDate] = useState(hoje());
  const [msg, setMsg] = useState('');
  const [showReport, setShowReport] = useState(false);
  const [autopreenchidos, setAutopreenchidos] = useState<string[]>([]);
  const [fonteAnamnese, setFonteAnamnese] = useState<FonteAnamnese | undefined>(undefined);
  const inst = buscarRoteiro(instrumentId)!;
  const patient = patients.find((p) => p.id === patientId);
  const prog = useMemo(() => progressoRastreamento(inst, answers), [inst, answers]);
  const perguntas = useMemo(() => perguntasNumeradas(inst), [inst]);
  const estruturados = useMemo(() => screenings.map((s) => ({ s, p: decodificar(s) })).filter((x) => x.p), [screenings]);
  const timer = useRef<number | undefined>(undefined);

  async function persistir(nextAnswers: RespostasRastreamento, nextSection: number, nextStatus: 'rascunho' | 'finalizado', idAtual = recordId) {
    if (!patientId || !ownerUid) return idAtual;
    const p = progressoRastreamento(inst, nextAnswers);
    const payload: Payload = { instrumentId: inst.id, perguntasVersao: inst.id === 'protocolo-psicopedagogico' ? 3 : 2, status: nextStatus, answers: nextAnswers, currentSection: nextSection, respondent, completedAt: nextStatus === 'finalizado' ? new Date().toISOString() : null, identificacao: inst.id === 'protocolo-psicopedagogico' ? identificacaoDoPaciente(patient, appliedDate, professionalName) : undefined, fonteAnamnese: inst.id === 'protocolo-psicopedagogico' ? fonteAnamnese : undefined, autopreenchidos: inst.id === 'protocolo-psicopedagogico' ? autopreenchidos : undefined };
    const structuredPayload = PREFIXO + JSON.stringify(payload);
    if (structuredPayload.length > LIMITE_PAYLOAD_ESTRUTURADO) {
      setMsg(`Não foi possível salvar: o registro tem ${structuredPayload.length} caracteres e o limite seguro é ${LIMITE_PAYLOAD_ESTRUTURADO}. Reduza textos muito longos; nada foi truncado nem salvo parcialmente. O rascunho continua neste dispositivo.`);
      throw new Error('payload_rastreamento_acima_do_limite');
    }
    const relatorio = textoResumoArmazenado(inst, nextAnswers);
    const ponteiro = PREFIXO + JSON.stringify({ instrumentId: inst.id, perguntasVersao: payload.perguntasVersao, status: nextStatus, answers: {}, currentSection: nextSection, respondent, completedAt: payload.completedAt, payloadRef: 'structuredPayload' });
    const data = { patientId, domain: inst.categoria, instrumentName: inst.titulo, respondentType: respondent as Screening['respondentType'], classificationLevel: 'rastreamento' as const, appliedDate, attentionPoints: relatorio, observations: ponteiro, structuredPayload };
    const id = await saveScreening(ownerUid, data, idAtual);
    const novoId = typeof id === 'string' ? id : idAtual;
    if (novoId) setRecordId(novoId);
    setMsg(nextStatus === 'finalizado' ? 'Rastreamento finalizado e salvo no histórico.' : `Rascunho salvo automaticamente (${p.percentual}%).`);
    return novoId;
  }
  function agendarAutosave(nextAnswers: RespostasRastreamento, nextSection: number) {
    try { localStorage.setItem(`saluve-rastreio:${ownerUid}:${patientId}:${inst.id}`, JSON.stringify({ answers: nextAnswers, sectionIdx: nextSection, recordId })); } catch { /* backup local opcional */ }
    if (!recordId) return;
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => { persistir(nextAnswers, nextSection, 'rascunho').catch((e) => { if (!(e instanceof Error && e.message === 'payload_rastreamento_acima_do_limite')) setMsg('Não foi possível salvar agora; o rascunho ficou neste dispositivo.'); }); }, 800);
  }
  useEffect(() => () => window.clearTimeout(timer.current), []);
  async function iniciar() { if (!patientId) { setMsg('Selecione um paciente para iniciar.'); return; } setStatus('rascunho'); setShowReport(false); try { await persistir(answers, sectionIdx, 'rascunho', undefined); } catch (e) { if (!(e instanceof Error && e.message === 'payload_rastreamento_acima_do_limite')) setMsg('Não foi possível criar o rascunho. Verifique a sessão e tente novamente.'); } }
  function responder(chave: string, valor: string) { if (status === 'finalizado') return; setAutopreenchidos((a) => a.filter((c) => c !== chave)); const next = { ...answers, [chave]: valor }; setAnswers(next); agendarAutosave(next, sectionIdx); }
  function alternarMultipla(chave: string, valor: string) {
    if (status === 'finalizado') return;
    const atuais = (answers[chave] || '').split(',').filter(Boolean);
    const proximos = atuais.includes(valor) ? atuais.filter((v) => v !== valor) : [...atuais, valor];
    responder(chave, proximos.join(','));
  }
  function irSecao(idx: number) { const next = Math.max(0, Math.min(inst.secoes.length - 1, idx)); setSectionIdx(next); agendarAutosave(answers, next); }
  async function finalizar() { if (!podeFinalizar(inst, answers)) { setMsg(`Não é possível finalizar: faltam ${prog.pendentes.length} pergunta(s).`); return; } try { await persistir(answers, sectionIdx, 'finalizado'); setStatus('finalizado'); setShowReport(true); } catch (e) { if (!(e instanceof Error && e.message === 'payload_rastreamento_acima_do_limite')) setMsg('Não foi possível finalizar agora.'); } }
  function retomar(s: Screening, p: Payload) { setPatientId(s.patientId); setInstrumentId(p.instrumentId); setAnswers(p.answers || {}); setSectionIdx(p.currentSection || 0); setRecordId(s.id); setStatus(p.status); setRespondent(p.respondent || s.respondentType || 'Responsável'); setIdentificacao(p.identificacao || {}); setFonteAnamnese(p.fonteAnamnese); setAutopreenchidos(p.autopreenchidos || []); setAppliedDate(s.appliedDate || hoje()); setShowReport(p.status === 'finalizado'); setMsg(p.status === 'finalizado' ? 'Registro finalizado carregado do histórico.' : 'Rascunho retomado. O autosave continua ativo.'); }
  function novo(proximoInstrumento = inst, proximoPaciente = patient) {
    const auto = proximoInstrumento.id === 'protocolo-psicopedagogico' && proximoPaciente ? autopreencherProtocoloDaAnamnese(anamneses, proximoPaciente.id, ownerUid) : null;
    setAnswers(auto?.respostas || {});
    setAutopreenchidos(auto?.chaves || []);
    setFonteAnamnese(auto?.fonte);
    setIdentificacao(proximoInstrumento.id === 'protocolo-psicopedagogico' ? identificacaoDoPaciente(proximoPaciente, appliedDate, professionalName) : {});
    setSectionIdx(0); setRecordId(undefined); setStatus('rascunho'); setShowReport(false);
    setMsg(auto && auto.chaves.length ? `${auto.chaves.length} item(ns) autopreenchido(s) da anamnese mais recente. Confira e altere o que precisar; a anamnese original não é alterada.` : '');
  }
  function imprimirPdf() { const texto = textoRelatorioRastreamento(inst, answers, patient?.name || 'Paciente', appliedDate, identificacao.nome ? identificacao : identificacaoDoPaciente(patient, appliedDate, professionalName), fonteAnamnese); const w = window.open('', '_blank'); if (!w) return; const esc = texto.replace(/&/g, '&amp;').replace(/</g, '&lt;'); w.document.write(`<html><head><title>Relatório de rastreamento</title></head><body style="font-family:Arial,sans-serif;white-space:pre-wrap;line-height:1.5;padding:32px">${esc}</body></html>`); w.document.close(); w.focus(); w.print(); }
  const secao = inst.secoes[sectionIdx];
  const perguntasSecao = perguntas.filter((p) => p.secaoId === secao.id);
  return (
    <section className="space-y-6 rounded-3xl border border-teal-100 bg-white p-5 shadow-sm">
      <div className="space-y-2">
        <h2 className="text-xl font-bold text-slate-800">Rastreamento estruturado</h2>
        <p className="text-sm text-slate-600">Roteiros temáticos de múltipla escolha e o Protocolo de Rastreamento Psicopedagógico completo, por seção, com progresso, pendências, autosave, retomada e relatório descritivo. Sem diagnóstico automático e sem pontos de corte.</p>
        <div className="grid gap-3 md:grid-cols-2">
          <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4"><strong className="text-amber-900">1) Roteiros autorais não validados</strong><p className="text-sm text-amber-800">Questionários originais do Saluve para organizar observações. Não são instrumentos científicos padronizados, não têm normas nem validação psicométrica.</p></div>
          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4"><strong className="text-slate-800">2) Instrumentos padronizados autorizados</strong><p className="text-sm text-slate-600">{INSTRUMENTOS_PADRONIZADOS_AUTORIZADOS.length === 0 ? 'Nenhum instrumento padronizado está autorizado nesta versão. Só entram aqui itens fiéis, com licença/autorização documentada e correção oficial.' : `${INSTRUMENTOS_PADRONIZADOS_AUTORIZADOS.length} instrumento(s) autorizado(s).`}</p></div>
        </div>
      </div>
      <div className="grid gap-3 md:grid-cols-4">
        <label className="text-sm font-medium">Paciente<select className="mt-1 w-full rounded-xl border p-2" value={patientId} onChange={(e) => { const id = e.target.value; setPatientId(id); novo(inst, patients.find((p) => p.id === id)); }}><option value="">Selecione…</option>{patients.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select></label>
        <label className="text-sm font-medium">Informante<select className="mt-1 w-full rounded-xl border p-2" value={respondent} onChange={(e) => setRespondent(e.target.value)}><option value="guardian">Responsável</option><option value="teacher">Educador</option><option value="professional">Profissional</option></select></label>
        <label className="text-sm font-medium">Data de aplicação<input type="date" className="mt-1 w-full rounded-xl border p-2" value={appliedDate} onChange={(e) => { setAppliedDate(e.target.value); if (inst.id === 'protocolo-psicopedagogico') setIdentificacao((a) => ({ ...a, dataAvaliacao: e.target.value })); }} /></label>
        <div className="flex items-end gap-2"><button className="rounded-xl bg-teal-600 px-4 py-2 font-semibold text-white disabled:opacity-50" disabled={!patientId || !!recordId} onClick={iniciar}>Iniciar e salvar rascunho</button><button className="rounded-xl border px-4 py-2" onClick={() => novo()}>Novo</button></div>
      </div>
      {inst.id === 'protocolo-psicopedagogico' && (() => { const idf = identificacao.nome ? identificacao : identificacaoDoPaciente(patient, appliedDate, professionalName); return (<div className="rounded-2xl border border-teal-100 bg-teal-50 p-4 text-sm"><strong>I – Identificação</strong><div className="mt-2 grid gap-1 md:grid-cols-2"><span>Nome do estudante: {idf.nome || 'Selecione o paciente'}</span><span>Data de nascimento: {idf.nascimento || 'Não informado'}</span><span>Idade: {idf.idade || 'Não informado'}</span><span>Escola: {idf.escola || 'Não informado'}</span><span>Ano/turma: {idf.anoTurma || 'Não informado'}</span><span>Responsável: {idf.responsavel || 'Não informado'}</span><span>Data da avaliação: {idf.dataAvaliacao || appliedDate}</span><span>Profissional responsável: {idf.profissional || 'Não informado'}</span></div></div>); })()}
      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">{ROTEIROS_RASTREAMENTO.map((r) => (<button key={r.id} onClick={() => { setInstrumentId(r.id); novo(r, patient); }} className={`rounded-2xl border p-4 text-left ${r.id === inst.id ? 'border-teal-500 bg-teal-50' : 'border-slate-200 bg-white'}`}><span className="text-xs font-bold uppercase text-teal-700">{r.categoria}</span><strong className="mt-1 block text-slate-800">{r.titulo}</strong><span className="mt-2 inline-block rounded-full bg-amber-100 px-2 py-1 text-xs font-semibold text-amber-900">{ROTULO_NATUREZA[r.natureza]}</span><span className="mt-2 block text-xs text-slate-500">{r.publico} · {r.periodoReferencia}</span></button>))}</div>
      <div className="space-y-3 rounded-2xl border border-slate-200 p-4">
        <h3 className="font-bold text-slate-800">{inst.titulo}</h3>
        <p className="text-sm text-slate-600"><strong>Objetivo:</strong> {inst.objetivo}</p>
        <p className="text-sm text-slate-600"><strong>Público:</strong> {inst.publico} · <strong>Informante:</strong> {inst.informante} · <strong>Período:</strong> {inst.periodoReferencia}</p>
        <p className="text-sm text-slate-600"><strong>Instruções:</strong> {inst.instrucoes}</p>
        <p className="text-sm font-semibold text-amber-800">{ROTULO_NATUREZA[inst.natureza]}. {inst.limites}</p>
        <div className="flex flex-wrap items-center gap-3 text-sm"><strong>Progresso: {prog.respondidas}/{prog.total} ({prog.percentual}%)</strong><span>{prog.pendentes.length} pendente(s)</span><span>Status: {status}</span>{msg && <span className="text-teal-700">{msg}</span>}</div>
        <div className="h-3 overflow-hidden rounded-full bg-slate-100" role="progressbar" aria-valuenow={prog.percentual} aria-valuemin={0} aria-valuemax={100}><div className="h-full bg-teal-500" style={{ width: `${prog.percentual}%` }} /></div>
        {prog.pendentes.length > 0 && <div className="flex flex-wrap gap-2 text-xs"><span className="font-semibold">Pendentes:</span>{prog.pendentes.map((p) => <button key={p.chave} className="rounded-full bg-rose-50 px-2 py-1 text-rose-700" onClick={() => irSecao(inst.secoes.findIndex((s) => s.id === p.secaoId))}>{p.secaoTitulo} · Q{p.numeroNaSecao}</button>)}</div>}
        <div className="flex flex-wrap gap-2">{inst.secoes.map((s, i) => <button key={s.id} onClick={() => irSecao(i)} className={`rounded-full px-3 py-1 text-sm ${i === sectionIdx ? 'bg-teal-600 text-white' : 'bg-slate-100'}`}>{i + 1}. {s.titulo}</button>)}</div>
        <h4 className="font-semibold">Seção {sectionIdx + 1} de {inst.secoes.length}: {secao.titulo}</h4><p className="text-sm text-slate-500">{secao.descricao}</p>{secao.areaInvestigacao && <p className="text-sm font-medium text-teal-800">{secao.areaInvestigacao}</p>}
        {perguntasSecao.map((p) => { const selecionados = (answers[p.chave] || '').split(',').filter(Boolean); return (<fieldset key={p.chave} className="rounded-2xl border border-slate-100 bg-slate-50 p-4"><legend className="px-1 font-medium text-slate-800">{p.numeroNaSecao}. {p.texto}{autopreenchidos.includes(p.chave) && <span className="ml-2 rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-semibold text-emerald-800">da anamnese</span>}</legend>{p.tipo === 'multipla' && <p className="mt-1 text-xs text-slate-500">Selecione uma ou mais alternativas.</p>}<div className="mt-2 flex flex-wrap gap-2">{p.escala.map((o) => { const ativo = p.tipo === 'multipla' ? selecionados.includes(o.valor) : answers[p.chave] === o.valor; return (<label key={o.valor} className={`cursor-pointer rounded-full border px-3 py-2 text-sm ${ativo ? 'border-teal-600 bg-teal-600 text-white' : 'border-slate-300 bg-white'}`}><input className="sr-only" type={p.tipo === 'multipla' ? 'checkbox' : 'radio'} name={p.chave} value={o.valor} checked={ativo} disabled={status === 'finalizado'} onChange={() => p.tipo === 'multipla' ? alternarMultipla(p.chave, o.valor) : responder(p.chave, o.valor)} />{o.rotulo}</label>); })}</div></fieldset>); })}
        <div className="flex flex-wrap justify-between gap-2"><button className="rounded-xl border px-4 py-2 disabled:opacity-40" disabled={sectionIdx === 0} onClick={() => irSecao(sectionIdx - 1)}>← Voltar</button>{sectionIdx < inst.secoes.length - 1 ? <button className="rounded-xl bg-slate-800 px-4 py-2 text-white" onClick={() => irSecao(sectionIdx + 1)}>Avançar →</button> : <button className="rounded-xl bg-teal-700 px-4 py-2 font-semibold text-white disabled:opacity-40" disabled={!prog.completo || status === 'finalizado'} onClick={finalizar}>Finalizar rastreamento</button>}</div>
        {!prog.completo && <p className="text-sm text-rose-600">Não é possível finalizar incompleto: responda todas as perguntas.</p>}
      </div>
      {status === 'finalizado' && inst.id !== 'protocolo-psicopedagogico' && <PerfilFuncionalPlayPanel inst={inst} answers={answers} />}{showReport && (<div className="space-y-3 rounded-2xl border border-teal-200 bg-teal-50 p-4"><h3 className="font-bold">Relatório resumido</h3><pre className="whitespace-pre-wrap text-sm text-slate-700">{textoRelatorioRastreamento(inst, answers, patient?.name || 'Paciente', appliedDate, identificacao.nome ? identificacao : identificacaoDoPaciente(patient, appliedDate, professionalName), fonteAnamnese)}</pre><div className="grid gap-3 md:grid-cols-2">{resumoDescritivo(inst, answers).map((sec) => <div key={sec.secaoId} className="rounded-xl bg-white p-3 text-sm"><strong>{sec.titulo}</strong>{sec.distribuicao.filter((d) => d.quantidade).map((d) => <div key={d.valor}>{d.rotulo}: {d.quantidade}</div>)}</div>)}</div><button className="rounded-xl bg-slate-800 px-4 py-2 text-white" onClick={imprimirPdf}>Imprimir / salvar PDF</button></div>)}
      <div className="space-y-2"><h3 className="font-bold text-slate-800">Histórico estruturado (rascunhos e finalizados)</h3>{estruturados.length === 0 ? <p className="text-sm text-slate-500">Nenhum rastreamento estruturado ainda. Registros legados continuam abaixo, preservados.</p> : estruturados.map(({ s, p }) => p && (<div key={s.id} className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-slate-200 p-3 text-sm"><span><strong>{patients.find((x) => x.id === s.patientId)?.name || 'Paciente'}</strong> · {s.instrumentName} · {s.appliedDate} · {p.status}</span><button className="rounded-xl border px-3 py-1" onClick={() => retomar(s, p)}>{p.status === 'finalizado' ? 'Ver relatório' : 'Retomar rascunho'}</button></div>))}</div>
    </section>
  );
}
