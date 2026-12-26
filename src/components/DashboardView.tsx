import {
  Activity, ArrowRight, BookOpen, CalendarDays, CheckCircle2,
  ClipboardList, FileText, Plus, Sparkles, Target, TrendingUp,
  Users, Wallet, Gamepad2, Star
} from 'lucide-react';
import {
  CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis
} from 'recharts';
import saluveIslandMap from '../assets/images/saluve_island_map_1797863941336.jpg';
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
  appointments, onOpenProtectedPlay, onNavigate
}: DashboardProps) {
  const firstName = userName.trim().split(/\s+/)[0] || 'Profissional';
  const now = new Date();
  const greeting = now.getHours() < 12 ? 'Bom dia' : now.getHours() < 18 ? 'Boa tarde' : 'Boa noite';
  const todayStr = localDateKey(now);
  const weekEnd = new Date(now);
  weekEnd.setDate(now.getDate() + 6);
  const weekEndStr = localDateKey(weekEnd);
  const activePatients = patients.filter(p => p.status === 'active').length;
  const todayAppointments = appointments.filter(a => a.date === todayStr && a.status !== 'cancelled');
  const activeEvaluations = evaluations.filter(e => e.status === 'in_progress').length;
  const activeInterventions = interventions.filter(item => item.status === 'active').length + abaPrograms.filter(item => item.status === 'active').length;
  const upcomingAppointments = appointments
    .filter(a => a.status !== 'cancelled' && a.date >= todayStr && a.date <= weekEndStr)
    .sort((a, b) => (a.date + ' ' + a.time).localeCompare(b.date + ' ' + b.time))
    .slice(0, 5);

  const chartSources = [
    ...anamneses, ...evaluations, ...interventions, ...abaPrograms,
    ...abaSessions, ...screenings, ...evolutions, ...missionLogs
  ];
  const chartData = Array.from({ length: 6 }, (_, index) => {
    const monthDate = new Date(now.getFullYear(), now.getMonth() - 5 + index, 1);
    const monthKey = monthDate.getFullYear() + '-' + String(monthDate.getMonth() + 1).padStart(2, '0');
    const total = chartSources.filter(item => {
      const timestamp = item.createdAt?.toMillis?.();
      if (!timestamp) return false;
      const created = new Date(timestamp);
      return created.getFullYear() + '-' + String(created.getMonth() + 1).padStart(2, '0') === monthKey;
    }).length;
    return {
      month: monthDate.toLocaleDateString('pt-BR', { month: 'short' }).replace('.', ''),
      total
    };
  });

  const recentFeed = [
    ...missionLogs.map(m => ({
      id: 'm_' + m.id, ts: m.createdAt?.toMillis?.() || 0,
      kind: 'Saluve Play', title: m.missionTitle,
      subtitle: (patients.find(p => p.id === m.patientId)?.name || 'Paciente') + ' · ' + m.correctCount + '/' + m.attempts + ' acertos',
      target: 'saluve_play' as NavModule, patientId: m.patientId, icon: Gamepad2, tone: 'orange'
    })),
    ...anamneses.map(a => ({
      id: 'a_' + a.id, ts: a.updatedAt?.toMillis?.() || a.createdAt?.toMillis?.() || 0,
      kind: 'Anamnese', title: 'Anamnese ' + (a.status === 'completed' ? 'concluída' : 'atualizada'),
      subtitle: patients.find(p => p.id === a.patientId)?.name || 'Paciente',
      target: 'anamnesis' as NavModule, patientId: a.patientId, icon: ClipboardList, tone: 'green'
    })),
    ...evaluations.map(e => ({
      id: 'e_' + e.id, ts: e.updatedAt?.toMillis() || e.createdAt?.toMillis() || 0,
      kind: 'Avaliação', title: e.title,
      subtitle: (patients.find(p => p.id === e.patientId)?.name || 'Paciente') + ' · ' + e.area,
      target: 'evaluations' as NavModule, patientId: e.patientId, icon: Activity, tone: 'purple'
    })),
    ...interventions.map(e => ({
      id: 'i_' + e.id, ts: e.updatedAt?.toMillis?.() || e.createdAt?.toMillis?.() || 0,
      kind: 'Intervenção', title: e.title,
      subtitle: patients.find(p => p.id === e.patientId)?.name || 'Paciente',
      target: 'interventions' as NavModule, patientId: e.patientId, icon: Target, tone: 'blue'
    })),
    ...evolutions.map(e => ({
      id: 'ev_' + e.id, ts: e.updatedAt?.toMillis() || e.createdAt?.toMillis() || 0,
      kind: e.type === 'report' ? 'Parecer' : 'Evolução', title: e.title,
      subtitle: (patients.find(p => p.id === e.patientId)?.name || 'Paciente') + ' · ' + e.date.split('-').reverse().join('/'),
      target: 'evolutions' as NavModule, patientId: e.patientId, icon: FileText, tone: 'orange'
    }))
  ].sort((a, b) => b.ts - a.ts).slice(0, 4);

  const metrics = [
    { label: 'Pacientes ativos', value: activePatients, icon: Users, tone: 'blue', action: () => onNavigate('patients') },
    { label: 'Atendimentos hoje', value: todayAppointments.length, icon: CalendarDays, tone: 'green', action: () => onNavigate('schedule') },
    { label: 'Avaliações em andamento', value: activeEvaluations, icon: ClipboardList, tone: 'purple', action: () => onNavigate('evaluations') },
    { label: 'Intervenções ativas', value: activeInterventions, icon: Target, tone: 'orange', action: () => onNavigate('interventions') }
  ];

  const quickAccess = [
    { label: 'Nova Anamnese', icon: ClipboardList, tone: 'green', action: () => onNavigate('anamnesis') },
    { label: 'Registrar Evolução', icon: TrendingUp, tone: 'purple', action: () => onNavigate('evolutions') },
    { label: 'Agendar Atendimento', icon: CalendarDays, tone: 'orange', action: () => onNavigate('schedule') },
    { label: 'Consultar Biblioteca', icon: BookOpen, tone: 'blue', action: () => onNavigate('library') },
    { label: 'Controle Financeiro', icon: Wallet, tone: 'green', action: () => onNavigate('finance') }
  ];

  const toneClasses: Record<string, string> = {
    blue: 'bg-[#EAF4FF] text-[#1684D5] border-[#D6E9FF]',
    green: 'bg-[#EAF7EF] text-[#15965B] border-[#D2EEDC]',
    purple: 'bg-[#F3EDFF] text-[#9060E8] border-[#E6D9FF]',
    orange: 'bg-[#FFF1E7] text-[#F07822] border-[#FFE0CB]'
  };

  return (
    <main data-dashboard-release="reference-cuidar-desenvolver-v2" className="saluve-dashboard relative isolate space-y-5 overflow-hidden rounded-[2rem] px-1 pb-10 text-[#203B32] sm:space-y-6 sm:px-2">
      <header className="dashboard-welcome relative z-10 flex flex-wrap items-center justify-between gap-3 rounded-[1.5rem] border border-white/80 bg-white/75 px-4 py-4 shadow-[0_12px_35px_-25px_rgba(24,78,58,.45)] backdrop-blur-md sm:px-6">
        <div>
          <h1 className="font-display text-3xl font-bold tracking-tight text-[#203A2C] sm:text-[2.15rem]">
            {greeting}! <span aria-hidden="true">👋</span>
          </h1>
          <p className="mt-1 text-sm text-[#65766B]">Que bom ter você por aqui, <strong className="text-[#314B3A]">{firstName}</strong>!</p>
        </div>
        <div className="hidden rounded-full border border-[#E1EAE1] bg-white/85 px-4 py-2 text-xs font-semibold text-[#5F7664] sm:block">
          {now.toLocaleDateString('pt-BR', { weekday: 'long', day: '2-digit', month: 'long', year: 'numeric' })}
        </div>
      </header>

      <section data-preview-part="hero" className="dashboard-hero relative z-10 isolate min-h-[190px] overflow-hidden rounded-[2rem] border border-[#E8D17A] bg-[radial-gradient(ellipse_at_78%_15%,rgba(255,255,255,.9),transparent_34%),linear-gradient(118deg,#FFE58C_0%,#FFF2BD_45%,#BDE9CE_100%)] px-6 py-7 shadow-[0_18px_38px_-22px_rgba(112,127,61,.55)] sm:min-h-[220px] sm:px-10">
        <div className="absolute -right-8 -top-16 h-64 w-64 rounded-full bg-white/40 blur-2xl" />
        <div className="absolute bottom-0 left-[38%] h-12 w-56 rounded-t-full bg-[#8DCB68]/35 blur-sm" />
        <div className="relative z-10 max-w-[62%] sm:max-w-[58%]">
          <h2 className="font-display text-[1.9rem] font-bold leading-[1.08] text-[#285B35] sm:text-[2.65rem]">
            Aprender também<br />é uma forma de cuidar!
          </h2>
          <div className="mt-3 h-1.5 w-40 -rotate-2 rounded-full bg-[#F39B35]" />
        </div>
        <img src="/assets/mascots/raposa_exploradora.png" alt="Raposa Exploradora do Saluve" className="absolute bottom-0 right-2 z-10 h-[132px] w-[132px] object-contain drop-shadow-md sm:right-[4%] sm:h-[210px] sm:w-[210px]" />
        <span className="absolute right-5 top-5 text-4xl text-[#3A9C5A] opacity-80" aria-hidden="true">♡</span>
      </section>

      <section data-preview-part="metrics" aria-label="Indicadores principais" className="dashboard-metrics relative z-10 grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        {metrics.map(item => {
          const Icon = item.icon;
          return (
            <button key={item.label} onClick={item.action} className={`dashboard-metric dashboard-metric--${item.tone} group relative flex min-h-[112px] items-center gap-3 overflow-hidden rounded-[1.45rem] border px-3 py-4 text-left shadow-[0_10px_22px_-14px_rgba(31,65,53,.45)] transition duration-300 hover:-translate-y-1 hover:shadow-[0_18px_28px_-15px_rgba(31,65,53,.38)] sm:min-h-[126px] sm:gap-4 sm:px-5`}>
              <span className={`dashboard-metric-icon relative z-10 flex h-12 w-12 shrink-0 items-center justify-center rounded-[1.15rem] border bg-white/80 shadow-[0_5px_12px_-7px_rgba(24,55,43,.55)] sm:h-14 sm:w-14 ${toneClasses[item.tone]}`}><Icon className="h-6 w-6 sm:h-7 sm:w-7" /></span>
              <span className="min-w-0 flex-1">
                <span className="block font-display text-2xl font-bold leading-none text-[#1E2D3E]">{item.value}</span>
                <span className="mt-1 block text-xs font-semibold leading-tight text-[#53636D]">{item.label}</span>
              </span>
              <span className="hidden h-7 w-7 shrink-0 items-center justify-center rounded-full border border-current text-current opacity-70 sm:flex"><ArrowRight className="h-4 w-4" /></span>
            </button>
          );
        })}
      </section>

      <section data-preview-part="overview" className="dashboard-overview relative z-10 grid gap-5 sm:gap-6">
        <div className="grid gap-4 xl:grid-cols-2">
          <section data-preview-part="panel" className="dashboard-panel dashboard-panel--schedule rounded-[1.35rem] border border-[#E0E8F1] bg-white p-4 shadow-[0_4px_16px_rgba(45,67,90,.045)] sm:p-5">
            <div className="flex items-center justify-between gap-2">
              <h2 className="flex items-center gap-2 font-display text-lg font-bold text-[#25384D]"><CalendarDays className="h-5 w-5 text-[#237DC2]" /> Agenda Semanal</h2>
              <button onClick={() => onNavigate('schedule')} className="text-[11px] font-bold text-[#2676C3] hover:underline">Ver agenda completa →</button>
            </div>
            {upcomingAppointments.length ? (
              <div className="mt-3 space-y-2">
                {upcomingAppointments.map((a, index) => (
                  <button key={a.id} onClick={() => onNavigate('schedule')} className="dashboard-appointment flex w-full items-center gap-2 rounded-xl border border-[#EDF1F6] bg-[#FCFDFE] p-2 text-left transition hover:border-[#CFE1F4] hover:bg-[#F7FBFF]">
                    <span className={`flex w-[54px] shrink-0 flex-col items-center rounded-lg px-1 py-1.5 text-[10px] font-bold leading-tight ${['bg-[#E8F3FF] text-[#287DC2]','bg-[#EAF7EE] text-[#29945C]','bg-[#F2ECFF] text-[#8A65CE]','bg-[#FFF1E6] text-[#D9772A]'][index % 4]}`}>
                      {new Date(a.date + 'T12:00:00').toLocaleDateString('pt-BR', { weekday: 'short' }).replace('.', '')}
                      <span className="text-xs">{a.date.slice(8,10)}/{a.date.slice(5,7)}</span>
                    </span>
                    <span className="h-2 w-2 shrink-0 rounded-full bg-[#39A9E8]" />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-xs font-bold text-[#314256]">{a.patientName || 'Atendimento'}</span>
                      <span className="block truncate text-[10px] text-[#778696]">{a.sessionType || 'Atendimento'}</span>
                    </span>
                    <span className="text-[11px] font-bold tabular-nums text-[#4A5C70]">{a.time}</span>
                  </button>
                ))}
              </div>
            ) : <p className="mt-4 rounded-xl bg-[#F7FAFC] p-4 text-xs text-[#7A8A98]">Nenhum atendimento futuro registrado.</p>}
          </section>

          <section data-preview-part="panel" className="dashboard-panel dashboard-panel--activity rounded-[1.35rem] border border-[#E5E2F0] bg-white p-4 shadow-[0_4px_16px_rgba(45,67,90,.045)] sm:p-5">
            <div className="flex items-center justify-between gap-2">
              <h2 className="flex items-center gap-2 font-display text-lg font-bold text-[#25384D]"><Star className="h-5 w-5 fill-[#FFB73C] text-[#F5A623]" /> Atividades Recentes</h2>
            </div>
            {recentFeed.length ? (
              <div className="mt-3 space-y-3">
                {recentFeed.map(item => {
                  const Icon = item.icon;
                  const tone = item.tone === 'purple' ? 'bg-[#F2EBFF] text-[#8B5CE0]' : item.tone === 'blue' ? 'bg-[#EAF4FF] text-[#2585D0]' : item.tone === 'orange' ? 'bg-[#FFF1E7] text-[#E97928]' : 'bg-[#EAF7EF] text-[#24965B]';
                  return (
                    <button key={item.id} onClick={() => onNavigate(item.target, item.patientId)} className="dashboard-activity-row flex w-full items-center gap-2.5 text-left">
                      <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${tone}`}><Icon className="h-4 w-4" /></span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-xs font-bold text-[#2C3D50]">{item.title}</span>
                        <span className="block truncate text-[10px] text-[#7B8796]">{item.subtitle}</span>
                      </span>
                    </button>
                  );
                })}
              </div>
            ) : <p className="mt-4 rounded-xl bg-[#FAF9FD] p-4 text-xs text-[#817D91]">Quando houver atividades registradas, elas aparecerão aqui.</p>}
            <button onClick={() => onNavigate('evolutions')} className="mt-3 text-[11px] font-bold text-[#2676C3] hover:underline">Ver todas as atividades →</button>
          </section>
        </div>

        <section data-preview-part="play" className="dashboard-play relative isolate overflow-hidden rounded-[1.35rem] border border-[#B9DCC6] bg-[#8ED8E8] p-4 shadow-[0_4px_16px_rgba(45,67,90,.08)] sm:p-5">
          <img src={saluveIslandMap} alt="" aria-hidden="true" className="absolute inset-0 h-full w-full object-contain object-center" />
          <div className="absolute inset-0 bg-gradient-to-b from-[#DFF5F3]/25 via-[#D5F0E0]/10 to-[#174D3C]/35" />
          <div className="relative z-10 flex items-start justify-between gap-2">
            <div>
              <h2 className="flex items-center gap-2 font-display text-2xl font-bold text-[#173C54]"><Gamepad2 className="h-6 w-6" /> Saluve Play</h2>
              <p className="text-xs font-medium text-[#28566B]">Brincar também desenvolve!</p>
            </div>
            <button onClick={() => onNavigate('saluve_play')} className="rounded-full bg-[#15975D] px-3 py-2 text-xs font-bold text-white shadow-[0_3px_0_#0B7546] transition hover:-translate-y-0.5">Acessar o jogo →</button>
          </div>
          <div className="relative z-10 mt-5 flex min-h-[175px] items-end justify-between gap-1 rounded-[1rem] border border-white/60 bg-white/15 backdrop-blur-[1px] px-2 pb-3 pt-5">
            <div className="absolute inset-x-0 bottom-0 h-10 rounded-b-[1rem] bg-[#3B8C58]/45" />
            {mascots.map(mascot => (
              <button key={mascot.file} onClick={() => onNavigate('saluve_play')} className="relative z-10 flex min-w-0 flex-1 flex-col items-center justify-end rounded-xl px-0.5 py-1 transition hover:-translate-y-1">
                <img src={`/assets/mascots/${mascot.file}`} alt={mascot.name} className="h-[74px] w-full object-contain drop-shadow-sm sm:h-[92px]" />
              </button>
            ))}
          </div>
          <div className="relative z-10 mt-3 rounded-lg border border-[#D5A35A] bg-[#F6D18A] px-3 py-2 text-center font-display text-xs font-bold text-[#513B20] shadow-sm">
            6 amigos, muitas missões e um mundo de descobertas!
          </div>
          <div className="relative z-10 mt-2 flex items-center justify-between gap-2 text-[10px] font-semibold text-[#22566A]">
            <span>{pets.length} companheiro(s) · {missionLogs.length} missões registradas</span>
            <button onClick={onOpenProtectedPlay} className="underline underline-offset-2">Modo protegido</button>
          </div>
        </section>
      </section>

      <section data-preview-part="analytics" className="dashboard-analytics relative z-10 grid gap-4 xl:grid-cols-[1.35fr_1fr]">
        <section data-preview-part="panel" className="dashboard-panel dashboard-panel--analytics rounded-[1.35rem] border border-[#DCE7F4] bg-white p-4 shadow-[0_4px_16px_rgba(45,67,90,.045)] sm:p-5">
          <div className="flex items-center justify-between gap-3">
            <h2 className="flex items-center gap-2 font-display text-lg font-bold text-[#25384D]"><TrendingUp className="h-5 w-5 text-[#287DC2]" /> Evolução dos registros</h2>
            <span className="rounded-full border border-[#E1E8F4] bg-[#F7F9FE] px-3 py-1 text-[10px] font-bold text-[#61728A]">Últimos 6 meses</span>
          </div>
          <div className="mt-3 h-[190px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartData} margin={{ top: 10, right: 12, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E9EEF5" vertical={false} />
                <XAxis dataKey="month" tick={{ fill: '#687B8C', fontSize: 10 }} axisLine={false} tickLine={false} />
                <YAxis allowDecimals={false} tick={{ fill: '#8795A2', fontSize: 10 }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ border: '1px solid #E0E8F0', borderRadius: 12, fontSize: 11 }} formatter={(value) => [value, 'Registros']} />
                <Line type="monotone" dataKey="total" name="Registros" stroke="#38A477" strokeWidth={3} dot={{ r: 4, fill: '#38A477', stroke: '#FFFFFF', strokeWidth: 2 }} activeDot={{ r: 6 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
          <p className="mt-1 text-[10px] text-[#8795A2]">Total de registros criados por mês, considerando os módulos clínicos e missões.</p>
        </section>

        <section data-preview-part="panel" className="dashboard-panel dashboard-panel--quick rounded-[1.35rem] border border-[#E6E1F0] bg-white p-4 shadow-[0_4px_16px_rgba(45,67,90,.045)] sm:p-5">
          <h2 className="font-display text-lg font-bold text-[#25384D]">Acesso Rápido</h2>
          <div className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-5 xl:grid-cols-3 2xl:grid-cols-5">
            {quickAccess.map(item => {
              const Icon = item.icon;
              return (
                <button key={item.label} onClick={item.action} className={`flex min-h-[104px] flex-col items-center justify-center gap-2 rounded-xl border px-2 py-3 text-center transition hover:-translate-y-0.5 hover:shadow-sm ${toneClasses[item.tone]}`}>
                  <Icon className="h-7 w-7" />
                  <span className="text-[10px] font-bold leading-tight text-[#34485A]">{item.label}</span>
                </button>
              );
            })}
          </div>
        </section>
      </section>

      <footer className="relative z-10 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-white/70 bg-white/55 px-4 py-3 text-[10px] text-[#71877A] backdrop-blur-sm">
        <span>Espaço Saluve · Aprender · Desenvolver · Cuidar</span>
        <button onClick={() => onNavigate('library')} className="inline-flex items-center gap-1.5 font-semibold text-[#67866D]"><BookOpen className="h-3.5 w-3.5" /> Biblioteca técnica</button>
      </footer>
    </main>
  );
}
