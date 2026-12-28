import { useCallback, useEffect, useRef, useState } from 'react';
import { addDoc, collection, doc, getDoc, getDocs, query, serverTimestamp, setDoc, updateDoc, where } from 'firebase/firestore';
import { db } from '../lib/firebase';
import type { OwnershipMetadata, Patient } from '../types/saluve';

export interface AtendimentoSession extends OwnershipMetadata {
  id: string; patientId: string; patientName: string; ownerId: string;
  startedAt: string; status: 'em_atendimento' | 'concluido';
}
type SaveState = 'ocioso' | 'salvando' | 'salvo' | 'pendente' | 'erro';
interface Props {
  uid: string; email: string; professionalName: string; patients: Patient[];
  session: AtendimentoSession | null; showStart: boolean;
  pendingPatientId: string | null; onPendingChange: (id: string | null) => void;
  onActivated: (s: AtendimentoSession) => void; onClosed: () => void;
}
const draftKey = (uid: string, sid: string) => 'saluve:atendimento-draft:' + uid + ':' + sid;
const fmt = (iso: string) => new Date(iso).toLocaleString('pt-BR');

export default function AtendimentoSessionBar(p: Props) {
  const [interrupted, setInterrupted] = useState<AtendimentoSession | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [note, setNote] = useState('');
  const [noteId, setNoteId] = useState(() => crypto.randomUUID());
  const [noteCreatedAt, setNoteCreatedAt] = useState(() => new Date().toISOString());
  const [saveState, setSaveState] = useState<SaveState>('ocioso');
  const [savedAt, setSavedAt] = useState('');
  const [notesCount, setNotesCount] = useState(0);
  const [locked, setLocked] = useState(false);
  const timer = useRef<number | undefined>(undefined);
  const session = p.session;

  const audit = useCallback(async (action: string, s: AtendimentoSession) => {
    try { await addDoc(collection(db, 'audit_logs'), { actorUid: p.uid, actorEmail: p.email, action, targetType: 'atendimento_sessao', targetId: s.id, details: s.patientId, createdAt: serverTimestamp() }); } catch { /* auditoria nao bloqueia cuidado; sessao e a fonte primaria */ }
  }, [p.uid, p.email]);

  // Interrupcao != encerramento: sessao ativa encontrada ao entrar NAO abre ficha;
  // apenas sinaliza discretamente para retomar ou encerrar.
  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const queries = [getDocs(query(collection(db, 'atendimento_sessoes'), where('ownerId', '==', p.uid)))];
        for (let index = 0; index < p.patients.length; index += 30) {
          const ids = p.patients.slice(index, index + 30).map(patient => patient.id);
          if (ids.length) {
            queries.push(getDocs(query(collection(db, 'atendimento_sessoes'), where('patientId', 'in', ids))));
          }
        }
        const snapshots = await Promise.all(queries);
        const sessions = new Map(snapshots.flatMap(snap => snap.docs.map(d => [
          d.id,
          { id: d.id, ...(d.data() as Omit<AtendimentoSession, 'id'>) },
        ] as const)));
        const open = [...sessions.values()]
          .filter(s => s.status === 'em_atendimento')
          .sort((a, b) => b.startedAt.localeCompare(a.startedAt))[0];
        if (alive && open) setInterrupted(open);
      } catch { /* regras novas podem nao estar publicadas; nao expor clinica */ }
    })();
    return () => { alive = false; };
  }, [p.uid, p.patients]);

  const loadDraft = useCallback((s: AtendimentoSession) => {
    try {
      const raw = localStorage.getItem(draftKey(p.uid, s.id));
      if (raw) { const d = JSON.parse(raw); if (d.patientId === s.patientId && d.text) { setNote(d.text); setNoteId(d.noteId || crypto.randomUUID()); setNoteCreatedAt(d.createdAt || new Date().toISOString()); setSaveState('pendente'); return; } }
    } catch { /* rascunho ilegivel nao e descartado do servidor */ }
    setNote(''); setNoteId(crypto.randomUUID()); setNoteCreatedAt(new Date().toISOString()); setSaveState('ocioso');
  }, [p.uid]);

  const flushNote = useCallback(async (s: AtendimentoSession, text: string, id: string, createdAt: string): Promise<boolean> => {
    if (!text.trim()) return true;
    // Protecao contra gravar no paciente errado: vinculo imutavel da sessao.
    const patient = p.patients.find(item => item.id === s.patientId);
    if (s.ownerId !== p.uid && !patient?.assignedProfessionalIds?.includes(p.uid)) {
      setSaveState('erro'); setError('Sessão de outro profissional. Anotação não gravada.'); return false;
    }
    setSaveState('salvando');
    try {
      await setDoc(doc(db, 'atendimento_sessoes', s.id, 'anotacoes', id), {
        ownerId: s.ownerId, professionalId: p.uid, professionalName: p.professionalName,
        createdBy: p.uid,
        assignedProfessionalIds: patient?.assignedProfessionalIds || [],
        ...(patient?.clinicId ? { clinicId: patient.clinicId } : {}),
        ...(patient?.institutionId ? { institutionId: patient.institutionId } : {}),
        patientId: s.patientId, sessionId: s.id, text, status: 'registrada',
        createdAt, updatedAt: new Date().toISOString(),
      }, { merge: true });
      localStorage.removeItem(draftKey(p.uid, s.id));
      setSaveState('salvo'); setSavedAt(new Date().toLocaleTimeString('pt-BR')); setError('');
      return true;
    } catch {
      setSaveState(navigator.onLine ? 'erro' : 'pendente');
      setError('Não foi possível confirmar o salvamento. A anotação foi preservada neste aparelho e será reenviada.');
      return false;
    }
  }, [p.uid, p.professionalName, p.patients]);

  // Autosave com rascunho local imediato (refresh/queda/fechamento nao perdem).
  useEffect(() => {
    if (!session || !note.trim()) return;
    localStorage.setItem(draftKey(p.uid, session.id), JSON.stringify({ noteId, text: note, patientId: session.patientId, createdAt: noteCreatedAt, updatedAt: new Date().toISOString() }));
    setSaveState(prev => prev === 'salvando' ? prev : 'pendente');
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => { void flushNote(session, note, noteId, noteCreatedAt); }, 900);
    return () => window.clearTimeout(timer.current);
  }, [note, session, noteId, noteCreatedAt, flushNote, p.uid]);

  useEffect(() => {
    const retry = () => { if (session && note.trim()) void flushNote(session, note, noteId, noteCreatedAt); };
    const beforeUnload = (e: BeforeUnloadEvent) => { if (session && (saveState === 'pendente' || saveState === 'erro' || saveState === 'salvando')) { e.preventDefault(); } };
    window.addEventListener('online', retry); window.addEventListener('beforeunload', beforeUnload);
    return () => { window.removeEventListener('online', retry); window.removeEventListener('beforeunload', beforeUnload); };
  }, [session, note, noteId, noteCreatedAt, saveState, flushNote]);

  // Heartbeat + bloqueio por inatividade (oculta clinica sem encerrar).
  useEffect(() => {
    if (!session) return;
    const beat = window.setInterval(() => { void updateDoc(doc(db, 'atendimento_sessoes', session.id), { lastSeenAt: new Date().toISOString(), updatedAt: serverTimestamp() }).catch(() => undefined); }, 60000);
    let idle = window.setTimeout(() => setLocked(true), 15 * 60 * 1000);
    const reset = () => { window.clearTimeout(idle); idle = window.setTimeout(() => setLocked(true), 15 * 60 * 1000); };
    window.addEventListener('pointerdown', reset); window.addEventListener('keydown', reset);
    void getDocs(collection(db, 'atendimento_sessoes', session.id, 'anotacoes')).then(s => setNotesCount(s.size)).catch(() => undefined);
    return () => { window.clearInterval(beat); window.clearTimeout(idle); window.removeEventListener('pointerdown', reset); window.removeEventListener('keydown', reset); };
  }, [session]);

  async function start() {
    const patient = p.patients.find(x => x.id === p.pendingPatientId);
    if (!patient || busy) return;
    if (interrupted) { setError('Há um atendimento interrompido. Retome ou encerre antes de iniciar outro.'); return; }
    setBusy(true); setError('');
    try {
      const id = crypto.randomUUID(); const startedAt = new Date().toISOString();
      const s: AtendimentoSession = { id, patientId: patient.id, patientName: patient.name, ownerId: patient.ownerId, startedAt, status: 'em_atendimento' };
      await setDoc(doc(db, 'atendimento_sessoes', id), {
        ownerId: patient.ownerId, professionalId: p.uid, professionalName: p.professionalName,
        createdBy: p.uid,
        assignedProfessionalIds: patient.assignedProfessionalIds || [],
        ...(patient.clinicId ? { clinicId: patient.clinicId } : {}),
        ...(patient.institutionId ? { institutionId: patient.institutionId } : {}),
        patientId: patient.id, patientName: patient.name, status: 'em_atendimento',
        startedAt, endedAt: null, lastSeenAt: startedAt, createdAt: serverTimestamp(), updatedAt: serverTimestamp(),
      });
      await audit('atendimento_iniciado', s);
      loadDraft(s); p.onActivated(s);
    } catch { setError('Não foi possível iniciar e registrar o atendimento. Nenhuma ficha foi aberta. Verifique a conexão e as regras publicadas.'); }
    finally { setBusy(false); }
  }

  async function close(s: AtendimentoSession) {
    if (busy) return;
    setBusy(true); setError('');
    try {
      // Verificar pendencias e confirmar persistencia antes de encerrar.
      const text = session?.id === s.id ? note : (() => { try { return JSON.parse(localStorage.getItem(draftKey(p.uid, s.id)) || '{}').text || ''; } catch { return ''; } })();
      const id = session?.id === s.id ? noteId : (() => { try { return JSON.parse(localStorage.getItem(draftKey(p.uid, s.id)) || '{}').noteId || crypto.randomUUID(); } catch { return crypto.randomUUID(); } })();
      if (text.trim() && !(await flushNote(s, text, id, noteCreatedAt))) { setError('Encerramento interrompido: há anotação não confirmada. Ela foi preservada; tente novamente com conexão.'); return; }
      const endedAt = new Date().toISOString();
      await updateDoc(doc(db, 'atendimento_sessoes', s.id), { status: 'concluido', endedAt, lastSeenAt: endedAt, updatedAt: serverTimestamp() });
      const check = await getDoc(doc(db, 'atendimento_sessoes', s.id));
      if (!check.exists() || check.data().status !== 'concluido') { setError('Persistência do encerramento não confirmada. A sessão foi mantida aberta.'); return; }
      await audit('atendimento_encerrado', { ...s, status: 'concluido' });
      localStorage.removeItem(draftKey(p.uid, s.id));
      setInterrupted(null); setNote(''); setSaveState('ocioso'); setLocked(false);
      p.onClosed();
    } catch { setError('Não foi possível encerrar com confirmação. Nenhuma informação clínica foi apagada.'); }
    finally { setBusy(false); }
  }

  function resume() { if (!interrupted) return; const s = interrupted; setInterrupted(null); loadDraft(s); void audit('atendimento_retomado', s); p.onActivated(s); }

  const saveLabel = saveState === 'salvando' ? 'Salvando…' : saveState === 'salvo' ? 'Salvo às ' + savedAt : saveState === 'pendente' ? 'Pendente de sincronização (preservado neste aparelho)' : saveState === 'erro' ? 'Erro ao salvar — preservado, tentando novamente' : 'Autosave ativo';

  return (
    <div className="mb-6 space-y-3">
      {error && <div role="alert" className="rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900">{error}</div>}
      {!session && interrupted && (
        <div className="flex flex-wrap items-center gap-3 rounded-xl border border-slate-300 bg-slate-50 px-4 py-3 text-sm text-slate-800">
          <span>Há um atendimento interrompido iniciado em {fmt(interrupted.startedAt)}. Nenhuma ficha foi aberta automaticamente.</span>
          <button onClick={resume} className="rounded-lg bg-teal-700 px-3 py-1.5 font-semibold text-white">Retomar atendimento</button>
          <button disabled={busy} onClick={() => void close(interrupted)} className="rounded-lg border border-slate-400 px-3 py-1.5 font-semibold disabled:opacity-50">Encerrar atendimento</button>
        </div>
      )}
      {!session && p.showStart && !interrupted && (
        <section aria-label="Abertura de atendimento" className="rounded-2xl border border-teal-200 bg-white p-5 shadow-sm">
          <h2 className="text-base font-bold text-slate-900">Abrir atendimento</h2>
          <p className="mt-1 text-sm text-slate-600">Selecione o paciente. A ficha e os recursos clínicos só são abertos após iniciar o atendimento.</p>
          <div className="mt-4 flex flex-wrap gap-3">
            <select aria-label="Selecionar paciente" value={p.pendingPatientId || ''} onChange={e => p.onPendingChange(e.target.value || null)} className="min-w-64 flex-1 rounded-xl border border-slate-300 px-3 py-2.5 text-sm">
              <option value="">Selecionar paciente…</option>
              {p.patients.map(x => <option key={x.id} value={x.id}>{x.name}</option>)}
            </select>
            <button disabled={!p.pendingPatientId || busy} onClick={() => void start()} className="rounded-xl bg-teal-700 px-5 py-2.5 text-sm font-bold tracking-wide text-white disabled:cursor-not-allowed disabled:opacity-40">{busy ? 'INICIANDO…' : 'INICIAR ATENDIMENTO'}</button>
          </div>
        </section>
      )}
      {session && (
        <section aria-label="Atendimento em andamento" className="sticky top-0 z-30 rounded-2xl border border-teal-300 bg-teal-50 p-4 shadow-sm">
          <div className="flex flex-wrap items-center gap-3">
            <span className="h-2.5 w-2.5 rounded-full bg-teal-600" aria-hidden />
            <strong className="text-sm text-teal-950">Em atendimento: {session.patientName}</strong>
            <span className="text-xs text-teal-900">Início: {fmt(session.startedAt)} · Sessão {session.id.slice(0, 8)}</span>
            <span aria-live="polite" className="text-xs font-semibold text-teal-900">{saveLabel}</span>
            <button disabled={busy} onClick={() => void close(session)} className="ml-auto rounded-xl bg-rose-700 px-5 py-2.5 text-sm font-bold tracking-wide text-white disabled:opacity-50">{busy ? 'ENCERRANDO…' : 'ENCERRAR ATENDIMENTO'}</button>
          </div>
          <label className="mt-3 block text-xs font-semibold text-teal-950" htmlFor="atendimento-anotacao">Anotação clínica desta sessão ({notesCount} já registrada(s) nesta sessão)</label>
          <textarea id="atendimento-anotacao" value={note} onChange={e => setNote(e.target.value)} rows={3} placeholder="Digite a anotação. O salvamento é automático e vinculado a este paciente, profissional, sessão e horário." className="mt-1 w-full rounded-xl border border-teal-200 bg-white px-3 py-2 text-sm" />
          <button disabled={!note.trim() || saveState === 'salvando'} onClick={async () => { if (await flushNote(session, note, noteId, noteCreatedAt)) { setNotesCount(c => c + 1); setNote(''); setNoteId(crypto.randomUUID()); setNoteCreatedAt(new Date().toISOString()); setSaveState('ocioso'); } }} className="mt-2 rounded-lg border border-teal-700 px-3 py-1.5 text-sm font-semibold text-teal-800 disabled:opacity-40">Registrar e iniciar nova anotação</button>
        </section>
      )}
      {session && locked && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-6" role="dialog" aria-modal="true" aria-label="Tela bloqueada por inatividade">
          <div className="max-w-sm rounded-2xl bg-white p-6 text-center shadow-xl">
            <h2 className="font-bold text-slate-900">Tela bloqueada por inatividade</h2>
            <p className="mt-2 text-sm text-slate-600">O atendimento continua aberto e nada foi apagado. Desbloqueie para continuar.</p>
            <button onClick={() => setLocked(false)} className="mt-4 rounded-xl bg-teal-700 px-5 py-2.5 font-bold text-white">Desbloquear</button>
          </div>
        </div>
      )}
    </div>
  );
}
