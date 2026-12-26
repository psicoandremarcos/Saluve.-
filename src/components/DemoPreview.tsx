import { useState } from 'react';
import { CalendarDays, ClipboardList, Compass, FileText, Home, Layers, Settings, ShieldCheck, Target, Users, Wallet, BookOpen } from 'lucide-react';
import { DashboardView } from './DashboardView';
import { SaluveLogo } from './SaluveLogo';
import type { AbaProgram, Anamnesis, Appointment, Evaluation, Evolution, Intervention, MissionLog, Patient, Screening } from '../types/saluve';

// All records below are local fixtures for the isolated visual preview only.
// Preview data is intentionally synthetic and remains in browser memory only.
const today = new Date();
const dateKey = (offset: number) => {
  const value = new Date(today);
  value.setDate(value.getDate() + offset);
  return [value.getFullYear(), String(value.getMonth() + 1).padStart(2, '0'), String(value.getDate()).padStart(2, '0')].join('-');
};
const stamp = { toMillis: () => Date.now() };
const patients = [
  { id: 'demo-p1', ownerId: 'demo', name: 'Lara Oliveira', birthDate: '2018-04-12', status: 'active', createdAt: stamp, updatedAt: stamp },
  { id: 'demo-p2', ownerId: 'demo', name: 'Miguel Santos', birthDate: '2016-09-03', status: 'active', createdAt: stamp, updatedAt: stamp },
  { id: 'demo-p3', ownerId: 'demo', name: 'Clara Ferreira', birthDate: '2019-01-20', status: 'active', createdAt: stamp, updatedAt: stamp },
  { id: 'demo-p4', ownerId: 'demo', name: 'Theo Lima', birthDate: '2017-07-08', status: 'active', createdAt: stamp, updatedAt: stamp },
] as unknown as Patient[];
const evaluations = [
  { id: 'demo-e1', ownerId: 'demo', patientId: 'demo-p1', title: 'Avaliação de leitura e escrita', area: 'Linguagem', status: 'in_progress', date: dateKey(0), createdAt: stamp, updatedAt: stamp },
  { id: 'demo-e2', ownerId: 'demo', patientId: 'demo-p2', title: 'Atenção e funções executivas', area: 'Cognição', status: 'in_progress', date: dateKey(0), createdAt: stamp, updatedAt: stamp },
] as unknown as Evaluation[];
const interventions = [
  { id: 'demo-i1', ownerId: 'demo', patientId: 'demo-p1', title: 'Consciência fonológica', domain: 'Linguagem', objective: 'Ampliar habilidades fonológicas', progress: 65, status: 'active', linkedMissionIds: [], createdAt: stamp, updatedAt: stamp },
  { id: 'demo-i2', ownerId: 'demo', patientId: 'demo-p3', title: 'Atenção compartilhada', domain: 'Atenção', objective: 'Fortalecer atenção compartilhada', progress: 40, status: 'active', linkedMissionIds: [], createdAt: stamp, updatedAt: stamp },
] as unknown as Intervention[];
const abaPrograms = [
  { id: 'demo-aba1', ownerId: 'demo', patientId: 'demo-p2', programName: 'Comunicação funcional', domain: 'Comunicação', promptLevel: 'gestual', criterionPercent: 80, trialsCount: 10, independentCount: 7, status: 'active', createdAt: stamp },
] as unknown as AbaProgram[];
const appointments = [
  { id: 'demo-a1', ownerId: 'demo', patientId: 'demo-p1', patientName: 'Lara Oliveira', date: dateKey(0), time: '09:00', durationMin: 50, sessionType: 'Psicopedagogia', status: 'confirmed', createdAt: stamp, updatedAt: stamp },
  { id: 'demo-a2', ownerId: 'demo', patientId: 'demo-p2', patientName: 'Miguel Santos', date: dateKey(1), time: '10:30', durationMin: 50, sessionType: 'Intervenção ABA', status: 'scheduled', createdAt: stamp, updatedAt: stamp },
  { id: 'demo-a3', ownerId: 'demo', patientId: 'demo-p3', patientName: 'Clara Ferreira', date: dateKey(2), time: '14:00', durationMin: 50, sessionType: 'Avaliação', status: 'scheduled', createdAt: stamp, updatedAt: stamp },
] as unknown as Appointment[];
const anamneses = [
  { id: 'demo-an1', ownerId: 'demo', patientId: 'demo-p4', version: 'structured-v2', status: 'completed', currentStage: 16, completedStagesCount: 16, stages: {}, createdAt: stamp, updatedAt: stamp },
] as unknown as Anamnesis[];
const evolutions = [
  { id: 'demo-ev1', ownerId: 'demo', patientId: 'demo-p1', type: 'evolution', title: 'Avanços na leitura de palavras', date: dateKey(0), content: 'Registro demonstrativo.', status: 'finalized', createdAt: stamp, updatedAt: stamp },
] as unknown as Evolution[];
const screenings: Screening[] = [];
const missionLogs: MissionLog[] = [];

export function DemoPreview() {
  const [feedback, setFeedback] = useState('');
  const [selectedModule, setSelectedModule] = useState('home');
  const handleNavigate = (module: string) => {
    const labels: Record<string, string> = { home: 'Início', patients: 'Pacientes', schedule: 'Agenda', evaluations: 'Avaliações', interventions: 'Intervenções', anamnesis: 'Anamnese', evolutions: 'Evoluções', library: 'Biblioteca', finance: 'Financeiro', saluve_play: 'Saluve Play' };
    setSelectedModule(module);
    setFeedback(`Demonstração: ${labels[module] || module} selecionado.`);
  };
  const handleProtectedPlay = () => setFeedback('Modo protegido demonstrativo: a área infantil ficaria protegida nesta etapa.');
  return (
    <div className="saluve-demo-shell min-h-screen bg-[#F5F8F4] text-[#203B32] lg:flex">
      <aside className="hidden w-[248px] shrink-0 border-r border-[#E2EBE2] bg-[#FCFEFC] lg:flex lg:flex-col">
        <div className="flex h-20 items-center gap-3 border-b border-[#E5EDE2] px-5">
          <SaluveLogo size="sm" />
          <div><p className="font-display text-xl font-bold text-[#203A2C]">Saluve</p><p className="text-[10px] text-[#718272]">Psicopedagogia &amp; Play</p></div>
        </div>
        <nav className="flex-1 space-y-5 overflow-auto px-3 py-5">
          <div><p className="px-3 pb-2 text-[10px] font-bold uppercase tracking-widest text-[#718272]">Principal</p>
            <button type="button" onClick={() => handleNavigate('home')} className="flex w-full items-center gap-3 rounded-xl bg-[#2F8050] px-3 py-2.5 text-left text-sm font-semibold text-white"><Home size={17}/> Início</button>
            <button type="button" onClick={() => handleNavigate('patients')} className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm text-[#405A48]"><Users size={17}/> Pacientes</button>
          </div>
          <div><p className="px-3 pb-2 text-[10px] font-bold uppercase tracking-widest text-[#718272]">Clínica &amp; ABA</p>
            <button type="button" onClick={() => handleNavigate('anamnesis')} className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm text-[#405A48]"><ClipboardList size={17}/> Anamnese</button>
            <button type="button" onClick={() => handleNavigate('evaluations')} className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm text-[#405A48]"><Layers size={17}/> Avaliação psicopedagógica</button>
            <button type="button" onClick={() => handleNavigate('interventions')} className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm text-[#405A48]"><Target size={17}/> Intervenção</button>
          </div>
          <div><p className="px-3 pb-2 text-[10px] font-bold uppercase tracking-widest text-[#718272]">Ambiente lúdico</p>
            <button type="button" onClick={() => handleNavigate('saluve_play')} className="flex w-full items-center gap-3 rounded-xl bg-[#FFF2E7] px-3 py-2.5 text-left text-sm font-semibold text-[#B45309]"><Compass size={17}/> Saluve Play</button>
          </div>
          <div><p className="px-3 pb-2 text-[10px] font-bold uppercase tracking-widest text-[#718272]">Rotina &amp; documentos</p>
            <button type="button" onClick={() => handleNavigate('evolutions')} className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm text-[#405A48]"><FileText size={17}/> Evoluções e relatórios</button>
            <button type="button" onClick={() => handleNavigate('schedule')} className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm text-[#405A48]"><CalendarDays size={17}/> Agenda</button>
            <button type="button" onClick={() => handleNavigate('finance')} className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm text-[#405A48]"><Wallet size={17}/> Financeiro</button>
            <button type="button" onClick={() => handleNavigate('library')} className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm text-[#405A48]"><BookOpen size={17}/> Biblioteca</button>
          </div>
        </nav>
        <div className="m-3 rounded-2xl border border-[#E1EADF] bg-[#F2F7EF] p-3"><div className="flex items-center gap-2"><span className="grid h-9 w-9 place-items-center rounded-xl bg-[#DCEFE0] text-sm font-bold text-[#2F8050]">DE</span><div><p className="text-xs font-bold">Demonstração</p><p className="text-[10px] text-[#718272]">Dados fictícios</p></div></div></div>
      </aside>
      <div className="min-w-0 flex-1">
        <header className="flex min-h-16 items-center justify-between border-b border-[#E2EBE2] bg-[#FCFEFC]/95 px-4 sm:px-7">
          <div className="flex items-center gap-2"><span className="text-sm font-semibold text-[#56705D]">Saluve</span><span className="text-[#B5C6B5]">/</span><span className="text-sm font-bold text-[#203B32]">{({ home: 'Início', patients: 'Pacientes', anamnesis: 'Anamnese', evaluations: 'Avaliação', interventions: 'Intervenção', saluve_play: 'Saluve Play', evolutions: 'Evoluções', schedule: 'Agenda', finance: 'Financeiro', library: 'Biblioteca' } as Record<string, string>)[selectedModule] || 'Início'}</span></div>
          <div className="flex items-center gap-2 rounded-full border border-[#DCE9DC] bg-white px-3 py-1.5 text-xs font-semibold text-[#3D7650]"><ShieldCheck size={14}/> Prévia isolada</div>
        </header>
        <nav aria-label="Navegação dos módulos" className="flex gap-2 overflow-x-auto border-b border-[#E2EBE2] bg-white/90 px-4 py-2.5 lg:hidden">
          {([
            ['home', 'Início'], ['patients', 'Pacientes'], ['anamnesis', 'Anamnese'],
            ['evaluations', 'Avaliação'], ['interventions', 'Intervenção'],
            ['saluve_play', 'Saluve Play'], ['evolutions', 'Evoluções'],
            ['schedule', 'Agenda'], ['finance', 'Financeiro'], ['library', 'Biblioteca']
          ] as [string, string][]).map(([key, label]) => (
            <button key={key} type="button" onClick={() => handleNavigate(key)} aria-current={selectedModule === key ? 'page' : undefined} className={`shrink-0 rounded-full border px-3.5 py-2 text-xs font-bold transition ${selectedModule === key ? 'border-[#2F8050] bg-[#2F8050] text-white shadow-sm' : 'border-[#DFE9DF] bg-[#F7FAF6] text-[#45604C] hover:border-[#9BC7A4]'}`}>
              {label}
            </button>
          ))}
        </nav>
        {feedback && <div role="status" aria-live="polite" className="saluve-demo-feedback fixed bottom-5 right-5 z-50 max-w-sm rounded-2xl border border-white/60 px-5 py-3 text-sm font-bold text-white shadow-2xl" onAnimationEnd={() => undefined}>{feedback}<button type="button" className="ml-3 rounded-full bg-white/20 px-2 py-1" onClick={() => setFeedback('')} aria-label="Fechar aviso">×</button></div>}
        <main className="mx-auto max-w-[1460px] p-4 pb-10 sm:p-6 lg:p-8">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#CDE4D0] bg-[#F0F8F0] px-4 py-3 text-xs text-[#356447]">
            <span><strong>Modo demonstração:</strong> nomes, agenda e registros são fictícios. Nenhum dado real é consultado ou salvo.</span>
            <span className="font-bold">Visualização do painel inicial</span>
          </div>
          <DashboardView userName="André (demonstração)" patients={patients} anamneses={anamneses} evaluations={evaluations} interventions={interventions} abaPrograms={abaPrograms} abaSessions={[]} pets={[]} missionLogs={missionLogs} screenings={screenings} evolutions={evolutions} appointments={appointments} onOpenProtectedPlay={handleProtectedPlay} onNavigate={handleNavigate}/>
        </main>
      </div>
    </div>
  );
}
