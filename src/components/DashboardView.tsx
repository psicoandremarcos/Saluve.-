import {
  Activity, ArrowRight, BookOpen, CalendarDays, CheckCircle2, ClipboardList,
  FileText, Plus, Sparkles, Target, TrendingUp, Users
} from 'lucide-react';
import {
  Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis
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

function localDateKey(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return year + '-' + month + '-' + day;
}

export function DashboardView({
  userName, patients, anamneses, evaluations, interventions, abaPrograms,
  abaSessions = [], pets = [], missionLogs, screenings, evolutions,
  appointments, financialEntries = [], onOpenProtectedPlay, onNavigate
}: DashboardProps) {
  const firstName = userName.trim().split(/\s+/)[0] || 'Profissional';
  const now = new Date();
  const greeting = now.getHours() < 12 ? 'Bom dia' : now.getHours() < 18 ? 'Boa tarde' : 'Boa noite';
  const todayStr = localDateKey(now);
  const activePatients = patients.filter(p => p.status === 'active').length;
  const todayAppointments = appointments.filter(a => a.date === todayStr && a.status !== 'cancelled');
  const completedAnamneses = anamneses.filter(a => a.status === 'completed').length;
  const abaTrials = abaSessions.reduce((sum, s) => sum + s.trialsTotal, 0);
  const abaIndependent = abaSessions.reduce((sum, s) => sum + s.independentCount, 0);
  const abaIndependence = abaTrials ? Math.round(abaIndependent / abaTrials * 100) : 0;
  const activeEvaluations = evaluations.filter(e => e.status === 'in_progress').length;
  const pendingReports = evolutions.filter(e => e.type === 'report' && e.status !== 'finalized').length;
  const activeInterventions = interventions.length + abaPrograms.length;
  const receivedTotal = financialEntries
    .filter(e => e.type === 'income' && e.status === 'paid')
    .reduce((sum, e) => sum + e.amount, 0);
  const receivedLabel = new Intl.NumberFormat('pt-BR', {
    style: 'currency', currency: 'BRL', maximumFractionDigits: 0
  }).format(receivedTotal);
  const upcomingAppointments = appointments
    .filter(a => a.status !== 'cancelled' && a.date >= todayStr)
    .sort((a, b) => (a.date + ' ' + a.time).localeCompare(b.date + ' ' + b.time))
    .slice(0, 4);

  const chartData = [
    { name: 'Anamnese', total: anamneses.length, fill: '#E8B62E' },
    { name: 'Avaliações', total: evaluations.length, fill: '#398CCB' },
    { name: 'Intervenções', total: interventions.length, fill: '#38A477' },
    { name: 'ABA', total: abaPrograms.length + abaSessions.length, fill: '#E58A42' },
    { name: 'Rastreios', total: screenings.length, fill: '#6B9BC8' },
    { name: 'Missões', total: missionLogs.length, fill: '#70B58A' }
  ];

  const recentFeed = [
    ...missionLogs.map(m => ({
      id: 'm_' + m.id, ts: m.createdAt?.toMillis() || 0,
      kind: 'Saluve Play', title: m.missionTitle,
      subtitle: (patients.find(p => p.id === m.patientId)?.name || 'Paciente') + ' · ' + m.correctCount + '/' + m.attempts + ' acertos',
      target: 'saluve_play' as NavModule, patientId: m.patientId, tone: 'orange'
    })),
    ...evaluations.map(e => ({
      id: 'e_' + e.id, ts: e.updatedAt?.toMillis() || e.createdAt?.toMillis() || 0,
      kind: 'Avaliação', title: e.title,
      subtitle: (patients.find(p => p.id === e.patientId)?.name || 'Paciente') + ' · ' + e.area,
      target: 'evaluations' as NavModule, patientId: e.patientId, tone: 'blue'
    })),
    ...evolutions.map(e => ({
      id: 'ev_' + e.id, ts: e.updatedAt?.toMillis() || e.createdAt?.toMillis() || 0,
      kind: e.type === 'report' ? 'Parecer' : 'Evolução', title: e.title,
      subtitle: (patients.find(p => p.id === e.patientId)?.name || 'Paciente') + ' · ' + e.date.split('-').reverse().join('/'),
      target: 'evolutions' as NavModule, patientId: e.patientId, tone: 'green'
    }))
  ].sort((a, b) => b.ts - a.ts).slice(0, 4);

  const metrics = [
    { label: 'Pacientes ativos', value: activePatients, detail: patients.length + ' cadastrados', icon: Users, tone: 'green', action: () => onNavigate('patients') },
    { label: 'Planos em acompanhamento', value: activeInterventions, detail: 'Intervenções e programas ABA', icon: Target, tone: 'blue', action: () => onNavigate('interventions') },
    { label: 'Atendimentos hoje', value: todayAppointments.length, detail: 'Compromissos na agenda', icon: CalendarDays, tone: 'orange', action: () => onNavigate('schedule') },
    { label: 'Independência ABA', value: abaIndependence + '%', detail: abaIndependent + ' de ' + abaTrials + ' tentativas', icon: TrendingUp, tone: 'yellow', action: () => onNavigate('aba') },
    { label: 'Avaliações em andamento', value: activeEvaluations, detail: 'Processos em aberto', icon: ClipboardList, tone: 'blue', action: () => onNavigate('evaluations') },
    { label: 'Pareceres pendentes', value: pendingReports, detail: 'Aguardando finalização', icon: FileText, tone: 'orange', action: () => onNavigate('reports_generator') }
  ];

  const shortcuts = [
    { label: 'Pacientes', description: 'Prontuários e cadastros', icon: Users, tone: 'green', action: () => onNavigate('patients') },
    { label: 'Anamnese', description: 'Investigar e registrar', icon: ClipboardList, tone: 'yellow', action: () => onNavigate('anamnesis') },
    { label: 'Intervenção', description: 'Metas e estratégias', icon: Target, tone: 'blue', action: () => onNavigate('interventions') },
    { label: 'Agenda', description: 'Organizar atendimentos', icon: CalendarDays, tone: 'orange', action: () => onNavigate('schedule') }
  ];

  return (
    <main data-dashboard-release="2026-12-25-experience-v3" className="saluve-dashboard space-y-6 pb-10 text-[#243B4A] sm:space-y-7">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-[#EAF4ED] px-3 py-1 text-[10px] font-bold uppercase tracking-[.14em] text-[#347B58]">
              Espaço de acompanhamento
            </span>
            <span className="text-xs font-medium capitalize text-[#8293A0]">
              {now.toLocaleDateString('pt-BR', { weekday: 'long', day: '2-digit', month: 'long' })}
            </span>
          </div>
          <h1 className="mt-2 font-display text-3xl font-semibold tracking-tight text-[#18394D] sm:text-[2.55rem]">
            {greeting}, {firstName}!
          </h1>
          <p className="mt-1 text-sm text-[#718391]">Cada processo tem seu tempo. Acompanhe por aqui os próximos passos.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button onClick={() => onNavigate('patients')} className="inline-flex items-center gap-2 rounded-xl bg-[#16865D] px-4 py-2.5 text-sm font-bold text-white shadow-[0_4px_0_#0F6847] transition hover:-translate-y-0.5 hover:bg-[#11764F]">
            <Plus className="h-4 w-4" /> Novo paciente
          </button>
          <button onClick={() => onNavigate('anamnesis')} className="inline-flex items-center gap-2 rounded-xl border border-[#D9E5EA] bg-white px-4 py-2.5 text-sm font-bold text-[#36576B] shadow-sm transition hover:border-[#B8D4E0] hover:bg-[#F7FBFD]">
            <ClipboardList className="h-4 w-4" /> Nova anamnese
          </button>
        </div>
      </header>

      <section className="relative isolate overflow-hidden rounded-[1.8rem] bg-[#123D55] shadow-[0_16px_36px_rgba(22,58,76,.16)]">
        <div className="absolute -right-16 -top-24 h-72 w-72 rounded-full bg-[#2E8BC0]/35 blur-2xl" />
        <div className="absolute -bottom-32 right-[28%] h-64 w-64 rounded-full bg-[#25A66F]/30 blur-3xl" />
        <div className="absolute right-[38%] top-0 h-full w-px rotate-[24deg] bg-white/10" />
        <div className="relative grid min-h-[238px] items-center gap-5 px-6 py-7 sm:px-9 lg:grid-cols-[1fr_250px] lg:py-8">
          <div className="max-w-[650px]">
            <span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-[10px] font-bold uppercase tracking-[.17em] text-[#D9F1E2]">
              <Sparkles className="h-3.5 w-3.5 text-[#FFD35A]" /> Aprendizagem, desenvolvimento e cuidado
            </span>
            <h2 className="mt-4 max-w-xl font-display text-3xl font-semibold leading-[1.12] text-white sm:text-[2.7rem]">
              Um caminho de descobertas começa com pequenas conquistas.
            </h2>
            <p className="mt-3 max-w-lg text-sm leading-6 text-[#D0E1E9]">
              Um espaço para acompanhar cada jornada, organizar intervenções e transformar registros em próximos passos.
            </p>
            <div className="mt-5 flex flex-wrap gap-2">
              <button onClick={() => onNavigate('saluve_play')} className="inline-flex items-center gap-2 rounded-xl bg-[#FFD35A] px-4 py-2.5 text-sm font-extrabold text-[#29445A] shadow-[0_4px_0_#D9A92C] transition hover:-translate-y-0.5">
                Explorar Saluve Play <ArrowRight className="h-4 w-4" />
              </button>
              <button onClick={() => onNavigate('patients')} className="inline-flex items-center gap-2 rounded-xl border border-white/25 bg-white/10 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-white/15">
                Acessar pacientes
              </button>
            </div>
          </div>
          <div className="relative hidden h-[205px] items-center justify-center lg:flex">
            <div className="absolute h-48 w-48 rounded-full border border-dashed border-white/25" />
            <div className="absolute h-36 w-36 rounded-full bg-[#F8D66A]/15 blur-xl" />
            <div className="absolute right-2 top-5 h-4 w-4 rounded-full bg-[#F6C94C] shadow-[0_0_22px_#F6C94C]" />
            <div className="absolute bottom-5 left-5 h-3 w-3 rounded-full bg-[#69C99A]" />
            <img src="/assets/mascots/raposa_exploradora.png" alt="Raposa Exploradora do Saluve" className="relative z-10 h-52 w-52 object-contain drop-shadow-[0_12px_12px_rgba(0,0,0,.25)]" />
            <span className="absolute bottom-0 right-0 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-[10px] font-bold text-white/90">Vamos descobrir?</span>
          </div>
        </div>
        <div className="relative grid grid-cols-3 border-t border-white/10 bg-white/[.06]">
          <div className="px-4 py-3 text-center sm:px-6">
            <p className="text-lg font-extrabold text-white">{patients.length}</p>
            <p className="text-[10px] font-medium text-[#C5D9E2]">pacientes cadastrados</p>
          </div>
          <div className="border-x border-white/10 px-4 py-3 text-center sm:px-6">
            <p className="text-lg font-extrabold text-white">{activeInterventions}</p>
            <p className="text-[10px] font-medium text-[#C5D9E2]">planos e programas</p>
          </div>
          <div className="px-4 py-3 text-center sm:px-6">
            <p className="text-lg font-extrabold text-white">{missionLogs.length}</p>
            <p className="text-[10px] font-medium text-[#C5D9E2]">missões registradas</p>
          </div>
        </div>
      </section>

      <section aria-label="Acessos rápidos" className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {shortcuts.map(item => {
          const Icon = item.icon;
          const styles: Record<string, string> = {
            green: 'bg-[#EAF5EE] text-[#27835B]',
            yellow: 'bg-[#FFF5D9] text-[#B48216]',
            blue: 'bg-[#EAF3FA] text-[#347FAF]',
            orange: 'bg-[#FFF0E5] text-[#C66D2D]'
          };
          return (
            <button key={item.label} onClick={item.action} className="group flex items-center gap-3 rounded-2xl border border-[#E2EAF0] bg-white p-3.5 text-left shadow-[0_4px_14px_rgba(30,65,84,.04)] transition hover:-translate-y-1 hover:border-[#BFD6E1] hover:shadow-md sm:p-4">
              <span className={'flex h-11 w-11 shrink-0 items-center justify-center rounded-[14px] ' + styles[item.tone]}>
                <Icon className="h-5 w-5" />
              </span>
              <span className="min-w-0">
                <span className="block text-sm font-extrabold text-[#29485B]">{item.label}</span>
                <span className="mt-0.5 block text-[10px] leading-4 text-[#8293A0]">{item.description}</span>
              </span>
              <ArrowRight className="ml-auto h-4 w-4 shrink-0 text-[#A8BAC4] transition group-hover:translate-x-0.5" />
            </button>
          );
        })}
      </section>

      <section aria-label="Indicadores do acompanhamento" className="grid grid-cols-2 gap-3 xl:grid-cols-3 2xl:grid-cols-6">
        {metrics.map(item => {
          const Icon = item.icon;
          const tones: Record<string, { bg: string; icon: string; line: string }> = {
            green: { bg: '#EAF5EE', icon: '#27835B', line: '#45A977' },
            blue: { bg: '#EAF3FA', icon: '#347FAF', line: '#4C9BCB' },
            orange: { bg: '#FFF0E5', icon: '#C66D2D', line: '#E99A5D' },
            yellow: { bg: '#FFF5D9', icon: '#B48216', line: '#E5BC48' }
          };
          const tone = tones[item.tone];
          return (
            <button key={item.label} onClick={item.action} className="group relative overflow-hidden rounded-2xl border border-[#E2EAF0] bg-white p-4 text-left shadow-[0_4px_16px_rgba(30,65,84,.035)] transition hover:-translate-y-1 hover:shadow-md sm:p-5">
              <span className="absolute inset-x-0 top-0 h-1" style={{ background: tone.line }} />
              <span className="flex h-10 w-10 items-center justify-center rounded-xl" style={{ background: tone.bg, color: tone.icon }}>
                <Icon className="h-5 w-5" />
              </span>
              <span className="mt-3 block text-[11px] font-semibold leading-4 text-[#748895]">{item.label}</span>
              <span className="mt-0.5 block font-display text-3xl font-semibold tracking-tight text-[#24465A]">{item.value}</span>
              <span className="mt-1 block text-[10px] leading-4 text-[#9AAAB3]">{item.detail}</span>
            </button>
          );
        })}
      </section>

      <section className="grid gap-5 xl:grid-cols-[1.2fr_.8fr]">
        <div className="relative overflow-hidden rounded-[1.7rem] border border-[#E2EAF0] bg-white p-5 shadow-[0_5px_20px_rgba(30,65,84,.045)] sm:p-6">
          <div className="absolute -right-10 -top-12 h-40 w-40 rounded-full bg-[#EAF5EE] blur-2xl" />
          <div className="relative flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-[10px] font-extrabold uppercase tracking-[.17em] text-[#8AA0AC]">Um mundo de descobertas</p>
              <h2 className="mt-1 font-display text-2xl font-semibold text-[#24465A]">Saluve Play</h2>
              <p className="mt-1 text-xs text-[#8195A0]">{pets.length} companheiro(s) · {missionLogs.length} missões registradas</p>
            </div>
            <button onClick={() => onNavigate('saluve_play')} className="inline-flex items-center gap-1.5 rounded-full bg-[#EAF5EE] px-3 py-2 text-xs font-extrabold text-[#27835B] transition hover:bg-[#DDF0E4]">
              Abrir ambiente <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
          <div className="relative mt-5 grid grid-cols-3 gap-2 sm:grid-cols-6">
            {mascots.map(mascot => (
              <button key={mascot.file} onClick={() => onNavigate('saluve_play')} className="group flex min-w-0 flex-col items-center rounded-2xl border border-[#EDF1F2] bg-[#F8FBFC] px-1.5 py-3 transition hover:-translate-y-1 hover:border-[#CDE4D5] hover:bg-[#F0F8F2]">
                <img src={'/assets/mascots/' + mascot.file} alt={mascot.name} className="h-14 w-14 object-contain transition duration-200 group-hover:scale-110" />
                <span className="mt-1 text-center text-[9px] font-bold leading-tight text-[#718894]">{mascot.name}</span>
              </button>
            ))}
          </div>
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-[#FFF7E4] px-4 py-3">
            <p className="text-xs font-medium text-[#8B7139]">Brincar, aprender e cuidar: uma jornada de cada vez.</p>
            <button onClick={onOpenProtectedPlay} className="rounded-lg border border-[#E9D79F] bg-white/70 px-3 py-1.5 text-[11px] font-extrabold text-[#98751E] transition hover:bg-white">Modo protegido</button>
          </div>
        </div>

        <div className="rounded-[1.7rem] border border-[#E2EAF0] bg-white p-5 shadow-[0_5px_20px_rgba(30,65,84,.045)] sm:p-6">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-[10px] font-extrabold uppercase tracking-[.17em] text-[#8AA0AC]">Organização</p>
              <h2 className="mt-1 font-display text-2xl font-semibold text-[#24465A]">Sua agenda</h2>
              <p className="mt-1 text-xs text-[#8195A0]">Próximos compromissos</p>
            </div>
            <span className="rounded-xl bg-[#FFF0E5] px-3 py-2 text-xs font-extrabold text-[#C66D2D]">{todayAppointments.length} hoje</span>
          </div>
          {upcomingAppointments.length ? (
            <div className="mt-4 divide-y divide-[#EDF1F2]">
              {upcomingAppointments.map(a => (
                <button key={a.id} onClick={() => onNavigate('schedule')} className="flex w-full items-center gap-3 py-3 text-left transition hover:bg-[#FAFCFD]">
                  <span className="flex h-11 w-11 shrink-0 flex-col items-center justify-center rounded-xl bg-[#EAF3FA] text-[#347FAF]">
                    <span className="text-[9px] font-extrabold uppercase">{new Date(a.date + 'T12:00:00').toLocaleDateString('pt-BR', { weekday: 'short' }).replace('.', '')}</span>
                    <span className="text-lg font-extrabold leading-none">{a.date.slice(8, 10)}</span>
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-bold text-[#35566A]">{a.patientName || 'Atendimento'}</span>
                    <span className="block truncate text-[11px] text-[#8A9CA6]">{a.sessionType || 'Sessão agendada'}</span>
                  </span>
                  <span className="text-xs font-extrabold tabular-nums text-[#66889A]">{a.time}</span>
                </button>
              ))}
            </div>
          ) : (
            <div className="mt-5 rounded-2xl border border-dashed border-[#DCE7EC] bg-[#F8FBFC] px-4 py-7 text-center">
              <CalendarDays className="mx-auto h-7 w-7 text-[#A5BAC5]" />
              <p className="mt-2 text-sm font-bold text-[#5B7482]">Agenda tranquila por enquanto</p>
              <p className="mt-1 text-xs text-[#91A2AB]">Nenhum atendimento futuro registrado.</p>
            </div>
          )}
          <button onClick={() => onNavigate('schedule')} className="mt-3 inline-flex items-center gap-2 text-xs font-extrabold text-[#347FAF] hover:underline">Ver agenda completa <ArrowRight className="h-3.5 w-3.5" /></button>
        </div>
      </section>

      <section className="grid gap-5 xl:grid-cols-[.95fr_1.05fr]">
        <div className="rounded-[1.7rem] border border-[#E2EAF0] bg-white p-5 shadow-[0_5px_20px_rgba(30,65,84,.045)] sm:p-6">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-[10px] font-extrabold uppercase tracking-[.17em] text-[#8AA0AC]">Visão geral</p>
              <h2 className="mt-1 font-display text-xl font-semibold text-[#24465A]">Panorama do trabalho</h2>
            </div>
            <span className="rounded-xl bg-[#EAF3FA] p-2.5 text-[#347FAF]"><Activity className="h-5 w-5" /></span>
          </div>
          <div className="mt-4 h-[225px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 8, right: 8, left: -22, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#EAF0F2" vertical={false} />
                <XAxis dataKey="name" tick={{ fill: '#748B98', fontSize: 9 }} axisLine={false} tickLine={false} />
                <YAxis allowDecimals={false} tick={{ fill: '#9AABB4', fontSize: 10 }} axisLine={false} tickLine={false} />
                <Tooltip cursor={{ fill: '#F3F8FA' }} contentStyle={{ border: '1px solid #DCE7EC', borderRadius: 12, fontSize: 11 }} />
                <Bar dataKey="total" radius={[7, 7, 0, 0]} barSize={27}>
                  {chartData.map(entry => <Cell key={entry.name} fill={entry.fill} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-2 flex flex-wrap gap-x-4 gap-y-2 text-[11px] font-medium text-[#7F929D]">
            <span>{completedAnamneses} anamneses concluídas</span>
            <span>{receivedLabel} recebidos</span>
          </div>
        </div>

        <div className="rounded-[1.7rem] border border-[#E2EAF0] bg-white p-5 shadow-[0_5px_20px_rgba(30,65,84,.045)] sm:p-6">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-[10px] font-extrabold uppercase tracking-[.17em] text-[#8AA0AC]">Movimentações</p>
              <h2 className="mt-1 font-display text-xl font-semibold text-[#24465A]">Atividade recente</h2>
            </div>
            <span className="rounded-xl bg-[#FFF5D9] p-2.5 text-[#B48216]"><CheckCircle2 className="h-5 w-5" /></span>
          </div>
          {recentFeed.length ? (
            <div className="mt-3 divide-y divide-[#EDF1F2]">
              {recentFeed.map(item => (
                <button key={item.id} onClick={() => onNavigate(item.target, item.patientId)} className="flex w-full items-center gap-3 rounded-lg py-3 text-left transition hover:bg-[#FAFCFD]">
                  <span className={'h-3 w-3 shrink-0 rounded-full ' + (item.tone === 'orange' ? 'bg-[#E99A5D]' : item.tone === 'blue' ? 'bg-[#4C9BCB]' : 'bg-[#45A977]')} />
                  <span className="min-w-0 flex-1">
                    <span className="block text-[9px] font-extrabold uppercase tracking-wider text-[#91A3AD]">{item.kind}</span>
                    <span className="mt-0.5 block truncate text-sm font-bold text-[#3D5B6C]">{item.title}</span>
                    <span className="mt-0.5 block truncate text-[11px] text-[#8A9CA6]">{item.subtitle}</span>
                  </span>
                  <ArrowRight className="h-4 w-4 shrink-0 text-[#A8BAC4]" />
                </button>
              ))}
            </div>
          ) : (
            <div className="mt-4 rounded-2xl border border-dashed border-[#DCE7EC] bg-[#F8FBFC] p-5 text-sm text-[#8A9CA6]">
              As atividades aparecerão aqui conforme os registros forem realizados.
            </div>
          )}
          <button onClick={() => onNavigate('reports_generator')} className="mt-3 inline-flex items-center gap-2 text-xs font-extrabold text-[#16865D]"><FileText className="h-3.5 w-3.5" /> Gerar parecer</button>
        </div>
      </section>

      <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-[#E1EAF0] px-1 pt-4 text-[11px] text-[#91A2AB]">
        <span>Espaço Saluve · cuidado, desenvolvimento e aprendizagem</span>
        <button onClick={() => onNavigate('library')} className="inline-flex items-center gap-1.5 font-bold text-[#347FAF] hover:underline"><BookOpen className="h-3.5 w-3.5" /> Biblioteca de materiais</button>
      </footer>
    </main>
  );
}
