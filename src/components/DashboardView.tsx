import {
  Activity, ArrowRight, BookOpen, CalendarDays, ClipboardList, Compass,
  FileText, Plus, Sparkles, Target, TrendingUp, Users, Wallet
} from 'lucide-react';
import {
  Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis
} from 'recharts';
import saluveIslandMap from '../assets/images/saluve_island_map_1797863941336.jpg';
import type {
  AbaProgram, AbaSession, Anamnesis, Appointment, Evaluation, Evolution,
  FinancialEntry, Intervention, LibraryItem, MissionLog, NavModule, Patient,
  SaluvePet, Screening
} from '../types/saluve';

interface DashboardProps {
  userName: string;
  specialty?: string;
  patients: Patient[];
  anamneses: Anamnesis[];
  evaluations: Evaluation[];
  interventions: Intervention[];
  abaPrograms: AbaProgram[];
  abaSessions?: AbaSession[];
  pets?: SaluvePet[];
  missionLogs: MissionLog[];
  screenings: Screening[];
  evolutions: Evolution[];
  appointments: Appointment[];
  financialEntries?: FinancialEntry[];
  libraryItems?: LibraryItem[];
  onOpenProtectedPlay: () => void;
  onNavigate: (module: NavModule, patientId?: string) => void;
}

export function DashboardView({
  userName, patients, anamneses, evaluations, interventions, abaPrograms,
  abaSessions = [], pets = [], missionLogs, screenings, evolutions,
  appointments, financialEntries = [], onOpenProtectedPlay, onNavigate
}: DashboardProps) {
  const firstName = userName.split(' ')[0] || 'Profissional';
  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Bom dia' : hour < 18 ? 'Boa tarde' : 'Boa noite';
  const activePatients = patients.filter(p => p.status === 'active').length;
  const completedAnamneses = anamneses.filter(a => a.status === 'completed').length;
  const abaTrials = abaSessions.reduce((sum, s) => sum + s.trialsTotal, 0);
  const abaIndependent = abaSessions.reduce((sum, s) => sum + s.independentCount, 0);
  const abaIndependence = abaTrials ? Math.round(abaIndependent / abaTrials * 100) : 0;
  const receivedTotal = financialEntries
    .filter(e => e.type === 'income' && e.status === 'paid')
    .reduce((sum, e) => sum + e.amount, 0);
  const receivedLabel = new Intl.NumberFormat('pt-BR', {
    style: 'currency', currency: 'BRL', maximumFractionDigits: 0
  }).format(receivedTotal);
  const todayStr = new Date().toISOString().slice(0, 10);
  const upcomingAppointments = appointments
    .filter(a => a.status !== 'cancelled' && a.date >= todayStr)
    .sort((a, b) => `${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`))
    .slice(0, 5);
  const chartData = [
    { name: 'Anamnese', total: anamneses.length, fill: '#2776A8' },
    { name: 'Avaliação', total: evaluations.length, fill: '#63977B' },
    { name: 'Intervenção', total: interventions.length, fill: '#8A9C68' },
    { name: 'ABA', total: abaPrograms.length + abaSessions.length, fill: '#C49A53' },
    { name: 'Rastreio', total: screenings.length, fill: '#B77C68' },
    { name: 'Missões', total: missionLogs.length, fill: '#7C8CA5' }
  ];
  const recentFeed = [
    ...missionLogs.map(m => ({
      id: `m_${m.id}`, ts: m.createdAt?.toMillis() || 0,
      kind: 'Saluve Play', title: m.missionTitle,
      subtitle: `${patients.find(p => p.id === m.patientId)?.name || 'Paciente'} · ${m.correctCount}/${m.attempts} acertos`,
      target: 'saluve_play' as NavModule, patientId: m.patientId
    })),
    ...evaluations.map(e => ({
      id: `e_${e.id}`, ts: e.updatedAt?.toMillis() || e.createdAt?.toMillis() || 0,
      kind: 'Avaliação', title: e.title,
      subtitle: `${patients.find(p => p.id === e.patientId)?.name || 'Paciente'} · ${e.area}`,
      target: 'evaluations' as NavModule, patientId: e.patientId
    })),
    ...evolutions.map(e => ({
      id: `ev_${e.id}`, ts: e.updatedAt?.toMillis() || e.createdAt?.toMillis() || 0,
      kind: e.type === 'report' ? 'Parecer' : 'Evolução', title: e.title,
      subtitle: `${patients.find(p => p.id === e.patientId)?.name || 'Paciente'} · ${e.date.split('-').reverse().join('/')}`,
      target: 'evolutions' as NavModule, patientId: e.patientId
    }))
  ].sort((a, b) => b.ts - a.ts).slice(0, 5);

  return (
    <main className="space-y-10 pb-10 text-[#243746]">
      <header className="relative overflow-hidden rounded-[2rem] bg-[#EAF1F2] px-6 py-8 sm:px-10 sm:py-10">
        <div className="absolute -right-10 -top-16 h-64 w-64 rounded-full bg-[#D5E5DC] opacity-70 blur-2xl" />
        <div className="relative flex flex-col justify-between gap-8 lg:flex-row lg:items-end">
          <div className="max-w-2xl">
            <p className="mb-3 text-xs font-bold uppercase tracking-[0.2em] text-[#55786D]">
              {new Date().toLocaleDateString('pt-BR', { weekday: 'long', day: '2-digit', month: 'long' })}
            </p>
            <h1 className="font-display text-4xl font-semibold leading-tight tracking-tight text-[#203B43] sm:text-5xl">
              {greeting}, {firstName}.
            </h1>
            <p className="mt-3 max-w-xl text-sm leading-6 text-[#52696C] sm:text-base">
              Seu espaço de cuidado está pronto. Aqui está o panorama do seu trabalho e o que merece atenção hoje.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <button onClick={() => onNavigate('patients')} className="inline-flex items-center gap-2 rounded-full bg-[#244D50] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#183C40]">
              <Plus className="h-4 w-4" /> Novo paciente
            </button>
            <button onClick={() => onNavigate('anamnesis')} className="inline-flex items-center gap-2 rounded-full border border-[#B8CCCA] bg-white/70 px-5 py-3 text-sm font-semibold text-[#31585A] transition hover:bg-white">
              <ClipboardList className="h-4 w-4" /> Iniciar anamnese
            </button>
          </div>
        </div>
      </header>

      <section aria-label="Indicadores do espaço" className="grid grid-cols-2 gap-y-6 border-y border-[#DCE5E2] py-6 sm:grid-cols-4">
        {[
          { label: 'Pacientes ativos', value: activePatients, note: `${patients.length} cadastrados`, icon: Users, action: () => onNavigate('patients') },
          { label: 'Anamneses', value: anamneses.length, note: `${completedAnamneses} concluídas`, icon: ClipboardList, action: () => onNavigate('anamnesis') },
          { label: 'Independência ABA', value: `${abaIndependence}%`, note: `${abaIndependent} de ${abaTrials} tentativas`, icon: TrendingUp, action: () => onNavigate('aba') },
          { label: 'Total recebido', value: receivedLabel, note: 'Entradas pagas', icon: Wallet, action: () => onNavigate('finance') }
        ].map((item, index) => {
          const Icon = item.icon;
          return <button key={item.label} onClick={item.action} className={`group flex min-w-0 items-start gap-3 text-left ${index ? 'sm:border-l sm:border-[#DCE5E2] sm:pl-6' : ''}`}>
            <span className="mt-1 text-[#66877B]"><Icon className="h-5 w-5" /></span>
            <span className="min-w-0">
              <span className="block text-xs font-medium text-[#718184]">{item.label}</span>
              <span className="mt-1 block truncate font-display text-2xl font-semibold tracking-tight text-[#243F43] sm:text-3xl">{item.value}</span>
              <span className="mt-1 block text-[11px] text-[#879596]">{item.note}</span>
            </span>
          </button>;
        })}
      </section>

      <section className="grid gap-8 lg:grid-cols-[1.35fr_0.85fr]">
        <div className="min-w-0">
          <div className="mb-4 flex items-end justify-between gap-4">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#82918D]">Seu ambiente de trabalho</p>
              <h2 className="mt-1 font-display text-2xl font-semibold text-[#29474A]">Acesso rápido</h2>
            </div>
            <span className="text-xs text-[#8A9996]">Módulos Saluve</span>
          </div>
          <div className="divide-y divide-[#E2E9E6]">
            {[
              { label: 'Pacientes', desc: 'Cadastros e acompanhamento', icon: Users, id: 'patients' as NavModule },
              { label: 'Anamnese', desc: 'Histórico e levantamento inicial', icon: ClipboardList, id: 'anamnesis' as NavModule },
              { label: 'Avaliações', desc: 'Instrumentos e resultados', icon: Activity, id: 'evaluations' as NavModule },
              { label: 'Intervenções', desc: 'Planejamento terapêutico', icon: Target, id: 'interventions' as NavModule },
              { label: 'Módulo ABA', desc: 'Programas e registro de sessões', icon: TrendingUp, id: 'aba' as NavModule },
              { label: 'Rastreio', desc: 'Triagens e instrumentos', icon: Compass, id: 'screenings' as NavModule },
              { label: 'Financeiro', desc: 'Receitas e organização', icon: Wallet, id: 'finance' as NavModule },
              { label: 'Biblioteca', desc: 'Materiais de apoio', icon: BookOpen, id: 'library' as NavModule }
            ].map(item => {
              const Icon = item.icon;
              return <button key={item.id} onClick={() => onNavigate(item.id)} className="group flex w-full items-center gap-4 py-3.5 text-left transition hover:pl-2">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#EDF3EF] text-[#66877B]"><Icon className="h-[18px] w-[18px]" /></span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-semibold text-[#314D4E]">{item.label}</span>
                  <span className="mt-0.5 block text-xs text-[#879492]">{item.desc}</span>
                </span>
                <ArrowRight className="h-4 w-4 text-[#A5B3AE] transition group-hover:translate-x-1 group-hover:text-[#557D70]" />
              </button>;
            })}
          </div>
        </div>

        <div className="min-w-0">
          <div className="mb-4">
            <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#82918D]">Hoje e próximos dias</p>
            <h2 className="mt-1 font-display text-2xl font-semibold text-[#29474A]">Agenda</h2>
          </div>
          {upcomingAppointments.length ? <div className="divide-y divide-[#E2E9E6]">
            {upcomingAppointments.map(a => <div key={a.id} className="flex gap-4 py-4">
              <div className="w-14 shrink-0 text-center">
                <span className="block text-[10px] font-bold uppercase tracking-wider text-[#84938F]">{new Date(`${a.date}T12:00:00`).toLocaleDateString('pt-BR', { weekday: 'short' })}</span>
                <span className="mt-0.5 block font-display text-2xl font-semibold text-[#365B58]">{a.date.slice(8, 10)}</span>
                <span className="text-[10px] text-[#8B9995]">{a.time}</span>
              </div>
              <div className="min-w-0 border-l border-[#DCE6E1] pl-4">
                <p className="truncate text-sm font-semibold text-[#3D5554]">{a.patientName || 'Atendimento'}</p>
                <p className="mt-1 text-xs text-[#899692]">{a.title || a.type || 'Sessão agendada'}</p>
              </div>
            </div>)}
          </div> : <p className="border-l-2 border-[#DCE6E1] py-3 pl-4 text-sm text-[#879492]">Nenhum atendimento futuro registrado.</p>}
          <button onClick={() => onNavigate('schedule')} className="mt-4 inline-flex items-center gap-2 text-xs font-bold text-[#557D70] hover:text-[#294F48]">
            Abrir agenda <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </section>

      <section className="relative isolate overflow-hidden rounded-[2rem] bg-[#173F4A] text-white">
        <img src={saluveIslandMap} alt="" className="absolute inset-0 -z-20 h-full w-full object-cover opacity-55" />
        <div className="absolute inset-0 -z-10 bg-gradient-to-r from-[#123B46] via-[#174653]/90 to-[#174653]/35" />
        <div className="flex flex-col gap-6 px-6 py-8 sm:px-9 sm:py-9 md:flex-row md:items-center md:justify-between">
          <div className="max-w-xl">
            <p className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.18em] text-[#D9E8D8]"><Sparkles className="h-4 w-4" /> Aprender brincando</p>
            <h2 className="mt-2 font-display text-3xl font-semibold">Saluve Play</h2>
            <p className="mt-2 text-sm leading-6 text-white/80">Um espaço interativo de aprendizagem, missões e cuidado com os companheiros virtuais.</p>
            <p className="mt-3 text-xs text-white/70">{pets.length} companheiro(s) · {missionLogs.length} missões registradas</p>
          </div>
          <div className="flex flex-wrap gap-3">
            <button onClick={() => onNavigate('saluve_play')} className="inline-flex items-center gap-2 rounded-full bg-white px-5 py-3 text-sm font-bold text-[#214B50] hover:bg-[#E9F1E9]">Explorar Saluve Play <ArrowRight className="h-4 w-4" /></button>
            <button onClick={onOpenProtectedPlay} className="rounded-full border border-white/50 px-5 py-3 text-sm font-semibold text-white hover:bg-white/10">Modo criança protegido</button>
          </div>
        </div>
      </section>

      <section className="grid gap-8 lg:grid-cols-[1fr_1fr]">
        <div className="min-w-0">
          <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#82918D]">Visão geral</p>
          <h2 className="mt-1 font-display text-2xl font-semibold text-[#29474A]">Panorama do trabalho</h2>
          <p className="mt-1 text-xs text-[#879492]">Registros por área, com base nos dados cadastrados.</p>
          <div className="mt-5 h-[240px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} layout="vertical" margin={{ top: 4, right: 14, left: 0, bottom: 4 }} barCategoryGap={10}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E6ECE8" horizontal={false} />
                <XAxis type="number" allowDecimals={false} hide />
                <YAxis type="category" dataKey="name" width={84} tick={{ fill: '#748581', fontSize: 10, fontWeight: 600 }} axisLine={false} tickLine={false} />
                <Tooltip cursor={{ fill: '#F0F4F1' }} contentStyle={{ border: '1px solid #DDE7E1', borderRadius: 12, fontSize: 12 }} />
                <Bar dataKey="total" radius={[0, 7, 7, 0]} barSize={13} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
        <div className="min-w-0">
          <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#82918D]">Movimentações recentes</p>
          <h2 className="mt-1 font-display text-2xl font-semibold text-[#29474A]">Atividade recente</h2>
          {recentFeed.length ? <div className="mt-4 divide-y divide-[#E2E9E6]">
            {recentFeed.map(item => <button key={item.id} onClick={() => onNavigate(item.target, item.patientId)} className="flex w-full items-start gap-3 py-3 text-left hover:bg-[#F5F8F5]">
              <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-[#789B86]" />
              <span className="min-w-0 flex-1">
                <span className="block text-[10px] font-bold uppercase tracking-wider text-[#8A9994]">{item.kind}</span>
                <span className="mt-0.5 block truncate text-sm font-semibold text-[#3B5552]">{item.title}</span>
                <span className="mt-0.5 block truncate text-xs text-[#8A9994]">{item.subtitle}</span>
              </span>
              <ArrowRight className="mt-2 h-4 w-4 shrink-0 text-[#A5B3AE]" />
            </button>)}
          </div> : <p className="mt-4 border-l-2 border-[#DCE6E1] py-3 pl-4 text-sm text-[#879492]">As atividades recentes aparecerão aqui conforme os registros forem realizados.</p>}
        </div>
      </section>
      <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-[#DCE5E2] pt-5 text-xs text-[#91A09B]">
        <span>Espaço Saluve · cuidado, desenvolvimento e aprendizagem</span>
        <button onClick={() => onNavigate('reports_generator')} className="inline-flex items-center gap-2 font-semibold text-[#66877B] hover:text-[#315B50]"><FileText className="h-3.5 w-3.5" /> Gerar parecer</button>
      </footer>
    </main>
  );
}
