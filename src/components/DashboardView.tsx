import {
  Activity, ArrowRight, BookOpen, CalendarDays, CheckCircle2,
  ClipboardList, FileText, Plus, Sparkles, Target, TrendingUp,
  Users, Wallet
} from 'lucide-react';
import {
  Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis
} from 'recharts';
import type {
  AbaProgram, AbaSession, Anamnesis, Appointment, Evaluation, Evolution,
  FinancialEntry, Intervention, MissionLog, NavModule, Patient, SaluvePet, Screening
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
  libraryItems?: unknown[];
  onOpenProtectedPlay: () => void;
  onNavigate: (module: NavModule, patientId?: string) => void;
}

const mascots = [
  { name: 'Raposa Exploradora', file: 'raposa_exploradora.png' },
  { name: 'Tartaruga Guardiã', file: 'tartaruga_guardia.png' },
  { name: 'Bem-te-vi da Ilha', file: 'bem_te_vi.png' },
  { name: 'Capivara Acolhedora', file: 'capivara_acolhedora.png' },
  { name: 'Ouriço Atento', file: 'ourico_atento.png' },
  { name: 'Coelho Saltitante', file: 'coelho_saltitante.png' }
];

export function DashboardView({
  userName, patients, anamneses, evaluations, interventions, abaPrograms,
  abaSessions = [], pets = [], missionLogs, screenings, evolutions,
  appointments, financialEntries = [], onOpenProtectedPlay, onNavigate
}: DashboardProps) {
  const firstName = userName.split(' ')[0] || 'Profissional';
  const now = new Date();
  const greeting = now.getHours() < 12 ? 'Bom dia' : now.getHours() < 18 ? 'Boa tarde' : 'Boa noite';
  const activePatients = patients.filter(p => p.status === 'active').length;
  const todayStr = now.toISOString().slice(0, 10);
  const todayAppointments = appointments.filter(a => a.date === todayStr && a.status !== 'cancelled');
  const completedAnamneses = anamneses.filter(a => a.status === 'completed').length;
  const abaTrials = abaSessions.reduce((sum, s) => sum + s.trialsTotal, 0);
  const abaIndependent = abaSessions.reduce((sum, s) => sum + s.independentCount, 0);
  const abaIndependence = abaTrials ? Math.round(abaIndependent / abaTrials * 100) : 0;
  const activeEvaluations = evaluations.filter(e => e.status === 'in_progress').length;
  const pendingReports = evolutions.filter(e => e.type === 'report' && e.status !== 'finalized').length;
  const receivedTotal = financialEntries.filter(e => e.type === 'income' && e.status === 'paid').reduce((sum, e) => sum + e.amount, 0);
  const receivedLabel = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 }).format(receivedTotal);
  const upcomingAppointments = appointments
    .filter(a => a.status !== 'cancelled' && a.date >= todayStr)
    .sort((a, b) => `${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`))
    .slice(0, 4);
  const chartData = [
    { name: 'Anamnese', total: anamneses.length },
    { name: 'Avaliações', total: evaluations.length },
    { name: 'Intervenções', total: interventions.length },
    { name: 'ABA', total: abaPrograms.length + abaSessions.length },
    { name: 'Rastreios', total: screenings.length },
    { name: 'Missões', total: missionLogs.length }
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
  ].sort((a, b) => b.ts - a.ts).slice(0, 4);

  const metrics = [
    { label: 'Pacientes ativos', value: activePatients, detail: `${patients.length} cadastrados`, icon: Users, tone: 'mint', action: () => onNavigate('patients') },
    { label: 'Metas de intervenção', value: interventions.length + abaPrograms.length, detail: 'Em acompanhamento', icon: Target, tone: 'lilac', action: () => onNavigate('interventions') },
    { label: 'Atendimentos hoje', value: todayAppointments.length, detail: 'Na sua agenda', icon: CalendarDays, tone: 'peach', action: () => onNavigate('schedule') },
    { label: 'Independência ABA', value: `${abaIndependence}%`, detail: `${abaIndependent} de ${abaTrials} tentativas`, icon: TrendingUp, tone: 'blue', action: () => onNavigate('aba') },
    { label: 'Avaliações em andamento', value: activeEvaluations, detail: 'Investigações abertas', icon: ClipboardList, tone: 'lilac', action: () => onNavigate('evaluations') },
    { label: 'Pareceres pendentes', value: pendingReports, detail: 'Aguardando finalização', icon: FileText, tone: 'peach', action: () => onNavigate('reports_generator') }
  ];

  return (
    <main data-dashboard-release="2026-12-25-approved-layout-v2" className="saluve-dashboard space-y-6 pb-10 text-[#30443F] sm:space-y-7">
      <header className="flex flex-wrap items-end justify-between gap-4 px-1">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[.16em] text-[#82948B]">
            {now.toLocaleDateString('pt-BR', { weekday: 'long', day: '2-digit', month: 'long' })}
          </p>
          <h1 className="mt-1 font-display text-3xl font-semibold tracking-tight text-[#29483D] sm:text-[2.15rem]">
            {greeting}, {firstName}!
          </h1>
          <p className="mt-1 text-sm text-[#7C8D84]">Que bom ter você por aqui. Vamos cuidar de cada conquista?</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button onClick={() => onNavigate('patients')} className="inline-flex items-center gap-2 rounded-xl bg-[#477C63] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#37684F]">
            <Plus className="h-4 w-4" /> Novo paciente
          </button>
          <button onClick={() => onNavigate('anamnesis')} className="inline-flex items-center gap-2 rounded-xl border border-[#DCE7DF] bg-white px-4 py-2.5 text-sm font-semibold text-[#547563] transition hover:bg-[#F5F9F5]">
            <ClipboardList className="h-4 w-4" /> Nova anamnese
          </button>
        </div>
      </header>

      <section className="relative isolate overflow-hidden rounded-[1.7rem] bg-[#E5F0E5] shadow-sm">
        <div className="absolute -right-10 -top-20 h-64 w-64 rounded-full bg-[#D0E5D1] blur-3xl" />
        <div className="absolute -bottom-24 left-[42%] h-56 w-56 rounded-full bg-[#F5E6CF] opacity-80 blur-3xl" />
        <div className="relative flex min-h-[220px] items-center justify-between gap-4 px-6 py-7 sm:px-9 sm:py-8">
          <div className="max-w-[560px]">
            <span className="inline-flex items-center gap-2 rounded-full bg-white/70 px-3 py-1.5 text-[10px] font-bold uppercase tracking-[.16em] text-[#64846C]">
              <Sparkles className="h-3.5 w-3.5" /> Espaço Saluve
            </span>
            <h2 className="mt-4 max-w-lg font-display text-3xl font-semibold leading-tight text-[#315743] sm:text-[2.55rem]">
              Aprender também é uma forma de cuidar!
            </h2>
            <p className="mt-2 max-w-md text-sm leading-6 text-[#688071]">
              Um espaço para acompanhar processos, celebrar avanços e transformar pequenas conquistas em novas possibilidades.
            </p>
            <button onClick={() => onNavigate('saluve_play')} className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#477C63] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#37684F]">
              Conhecer o Saluve Play <ArrowRight className="h-4 w-4" />
            </button>
          </div>
          <div className="hidden shrink-0 items-center justify-center sm:flex">
            <div className="relative flex h-44 w-44 items-center justify-center rounded-full bg-white/45">
              <div className="absolute inset-3 rounded-full border border-white/70" />
              <img src="/assets/mascots/raposa_exploradora.png" alt="Raposa Exploradora do Saluve" className="relative z-10 h-40 w-40 object-contain drop-shadow-md" />
            </div>
          </div>
        </div>
      </section>

      <section aria-label="Resumo do espaço" className="grid grid-cols-2 gap-3 xl:grid-cols-3 2xl:grid-cols-6">
        {metrics.map(item => {
          const Icon = item.icon;
          const tones: Record<string, string> = {
            mint: 'bg-[#E8F2E9] text-[#5E896C]',
            lilac: 'bg-[#F0ECF8] text-[#8877A8]',
            peach: 'bg-[#FBEEE3] text-[#C18B60]',
            blue: 'bg-[#E8F0F6] text-[#6C8EAA]'
          };
          return (
            <button key={item.label} onClick={item.action} className="group rounded-2xl border border-[#E8EEE9] bg-white p-4 text-left shadow-[0_3px_14px_rgba(49,78,59,.035)] transition hover:-translate-y-0.5 hover:shadow-md sm:p-5">
              <span className={`flex h-10 w-10 items-center justify-center rounded-xl ${tones[item.tone]}`}><Icon className="h-5 w-5" /></span>
              <span className="mt-3 block text-xs font-medium text-[#819087]">{item.label}</span>
              <span className="mt-0.5 block font-display text-3xl font-semibold tracking-tight text-[#365344]">{item.value}</span>
              <span className="mt-1 block text-[11px] text-[#A0ACA4]">{item.detail}</span>
            </button>
          );
        })}
      </section>

      <section className="grid gap-5 xl:grid-cols-[1.25fr_.75fr]">
        <div className="overflow-hidden rounded-[1.6rem] border border-[#E8EEE9] bg-white p-5 shadow-[0_3px_14px_rgba(49,78,59,.035)] sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[.17em] text-[#9AA79D]">Um mundo de descobertas</p>
              <h2 className="mt-1 font-display text-2xl font-semibold text-[#365344]">Saluve Play</h2>
              <p className="mt-1 text-xs text-[#89988E]">{pets.length} companheiro(s) · {missionLogs.length} missões registradas</p>
            </div>
            <button onClick={() => onNavigate('saluve_play')} className="inline-flex items-center gap-1.5 text-xs font-bold text-[#64866D] hover:text-[#3E684C]">Abrir ambiente <ArrowRight className="h-3.5 w-3.5" /></button>
          </div>
          <div className="mt-5 grid grid-cols-3 gap-2 sm:grid-cols-6">
            {mascots.map((mascot, index) => (
              <button key={mascot.file} onClick={() => onNavigate('saluve_play')} className="group flex min-w-0 flex-col items-center rounded-xl bg-[#F6F8F4] px-1.5 py-3 transition hover:bg-[#EDF4EC]">
                <img src={`/assets/mascots/${mascot.file}`} alt={mascot.name} className="h-14 w-14 object-contain transition group-hover:scale-105" />
                <span className="mt-1 text-center text-[9px] font-semibold leading-tight text-[#74877A]">{mascot.name.split(' ')[0]}</span>
              </button>
            ))}
          </div>
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-[#F0F5EF] px-4 py-3">
            <p className="text-xs text-[#718675]">Aprendizagem, brincadeiras e cuidado em um só lugar.</p>
            <button onClick={onOpenProtectedPlay} className="text-xs font-bold text-[#557A60] hover:underline">Modo protegido</button>
          </div>
        </div>

        <div className="rounded-[1.6rem] border border-[#E8EEE9] bg-white p-5 shadow-[0_3px_14px_rgba(49,78,59,.035)] sm:p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[.17em] text-[#9AA79D]">Organização</p>
              <h2 className="mt-1 font-display text-2xl font-semibold text-[#365344]">Sua agenda</h2>
            </div>
            <span className="rounded-xl bg-[#FBEFE5] px-3 py-2 text-xs font-bold text-[#B98157]">{todayAppointments.length} hoje</span>
          </div>
          {upcomingAppointments.length ? (
            <div className="mt-4 divide-y divide-[#EEF2EE]">
              {upcomingAppointments.map(a => (
                <div key={a.id} className="flex items-center gap-3 py-3">
                  <div className="flex h-11 w-11 shrink-0 flex-col items-center justify-center rounded-xl bg-[#EDF4EC] text-[#5C8065]">
                    <span className="text-[9px] font-bold uppercase">{new Date(`${a.date}T12:00:00`).toLocaleDateString('pt-BR', { weekday: 'short' }).replace('.', '')}</span>
                    <span className="text-lg font-semibold leading-none">{a.date.slice(8, 10)}</span>
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-[#4B6253]">{a.patientName || 'Atendimento'}</p>
                    <p className="truncate text-[11px] text-[#9AA69D]">{a.sessionType || 'Sessão agendada'}</p>
                  </div>
                  <span className="text-xs font-semibold tabular-nums text-[#78907E]">{a.time}</span>
                </div>
              ))}
            </div>
          ) : <p className="mt-5 rounded-xl bg-[#F7F9F6] p-4 text-sm text-[#8D9B91]">Nenhum atendimento futuro registrado.</p>}
          <button onClick={() => onNavigate('schedule')} className="mt-3 inline-flex items-center gap-2 text-xs font-bold text-[#64866D]">Ver agenda completa <ArrowRight className="h-3.5 w-3.5" /></button>
        </div>
      </section>

      <section className="grid gap-5 xl:grid-cols-[.9fr_1.1fr]">
        <div className="rounded-[1.6rem] border border-[#E8EEE9] bg-white p-5 shadow-[0_3px_14px_rgba(49,78,59,.035)] sm:p-6">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[.17em] text-[#9AA79D]">Acompanhamento</p>
              <h2 className="mt-1 font-display text-xl font-semibold text-[#365344]">Panorama do trabalho</h2>
            </div>
            <span className="rounded-xl bg-[#F0F5EF] p-2 text-[#6F9278]"><Activity className="h-5 w-5" /></span>
          </div>
          <div className="mt-4 h-[220px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 8, right: 8, left: -22, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#EDF1EC" vertical={false} />
                <XAxis dataKey="name" tick={{ fill: '#87968B', fontSize: 9 }} axisLine={false} tickLine={false} />
                <YAxis allowDecimals={false} tick={{ fill: '#A0ACA2', fontSize: 10 }} axisLine={false} tickLine={false} />
                <Tooltip cursor={{ fill: '#F4F7F2' }} contentStyle={{ border: '1px solid #E4EBE3', borderRadius: 12, fontSize: 11 }} />
                <Bar dataKey="total" fill="#86A98B" radius={[6, 6, 0, 0]} barSize={25} />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-1 flex flex-wrap gap-x-4 gap-y-2 text-[11px] text-[#8B9A8F]">
            <span>{completedAnamneses} anamneses concluídas</span>
            <span>{receivedLabel} recebidos</span>
          </div>
        </div>

        <div className="rounded-[1.6rem] border border-[#E8EEE9] bg-white p-5 shadow-[0_3px_14px_rgba(49,78,59,.035)] sm:p-6">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[.17em] text-[#9AA79D]">O que aconteceu por aqui</p>
              <h2 className="mt-1 font-display text-xl font-semibold text-[#365344]">Atividade recente</h2>
            </div>
            <span className="rounded-xl bg-[#F0ECF8] p-2 text-[#8A7BA8]"><CheckCircle2 className="h-5 w-5" /></span>
          </div>
          {recentFeed.length ? <div className="mt-3 divide-y divide-[#EEF2EE]">
            {recentFeed.map(item => (
              <button key={item.id} onClick={() => onNavigate(item.target, item.patientId)} className="flex w-full items-center gap-3 py-3 text-left transition hover:bg-[#FAFBF9]">
                <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-[#91B397]" />
                <span className="min-w-0 flex-1">
                  <span className="block text-[9px] font-bold uppercase tracking-wider text-[#A0ACA2]">{item.kind}</span>
                  <span className="mt-0.5 block truncate text-sm font-semibold text-[#506657]">{item.title}</span>
                  <span className="mt-0.5 block truncate text-[11px] text-[#9AA69D]">{item.subtitle}</span>
                </span>
                <ArrowRight className="h-4 w-4 shrink-0 text-[#B4C0B5]" />
              </button>
            ))}
          </div> : <p className="mt-4 rounded-xl bg-[#F7F9F6] p-4 text-sm text-[#8D9B91]">As atividades aparecerão aqui conforme os registros forem realizados.</p>}
          <button onClick={() => onNavigate('reports_generator')} className="mt-3 inline-flex items-center gap-2 text-xs font-bold text-[#64866D]"><FileText className="h-3.5 w-3.5" /> Gerar parecer</button>
        </div>
      </section>

      <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-[#E6ECE6] px-1 pt-4 text-[11px] text-[#A1ADA3]">
        <span>Espaço Saluve · cuidado, desenvolvimento e aprendizagem</span>
        <button onClick={() => onNavigate('library')} className="inline-flex items-center gap-1.5 font-semibold text-[#78927D]"><BookOpen className="h-3.5 w-3.5" /> Biblioteca de materiais</button>
      </footer>
    </main>
  );
}
