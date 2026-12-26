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
    <main data-dashboard-release="saluve-dashboard-rebuild-2026-12-26" className="saluve-dashboard saluve-dashboard-rebuild relative isolate space-y-6 overflow-visible px-0 pb-10 text-[#244536] sm:space-y-7">
      <header className="dashboard-welcome flex flex-wrap items-end justify-between gap-4 rounded-[24px] border border-white bg-white/80 px-5 py-4 shadow-sm">
        <div><p className="mb-1 flex items-center gap-2 text-xs font-bold uppercase tracking-[.16em] text-[#739078]"><Sparkles className="h-4 w-4 text-[#D99A35]"/> Seu espaço de cuidado</p><h1 className="font-display text-[1.8rem] font-extrabold leading-tight tracking-[-.045em] text-[#244B36] sm:text-3xl">{greeting}, {firstName}!</h1><p className="mt-1 text-sm text-[#748477]">Um novo dia para acolher, acompanhar e desenvolver.</p></div>
        <div className="hidden items-center gap-3 rounded-2xl border border-[#E5EBDD] bg-white/85 px-4 py-3 shadow-sm sm:flex"><span className="grid h-10 w-10 place-items-center rounded-xl bg-[#F4F7E9] text-[#6D9654]"><CalendarDays className="h-5 w-5"/></span><span><span className="block text-[10px] font-bold uppercase tracking-wider text-[#8B9B88]">Hoje</span><span className="block text-xs font-bold capitalize text-[#42634A]">{now.toLocaleDateString('pt-BR', { weekday: 'long', day: '2-digit', month: 'long' })}</span></span></div>
      </header>

      <section data-preview-part="hero" className="dashboard-hero relative isolate grid min-h-[250px] overflow-hidden rounded-[30px] border border-[#E8D68A] bg-[#F5E6A8] shadow-[0_18px_45px_-28px_rgba(91,112,56,.45)] sm:min-h-[285px] sm:grid-cols-[1.1fr_.9fr]">
        <div className="relative z-20 flex max-w-[68%] flex-col items-start justify-center px-5 py-6 sm:max-w-[540px] sm:px-10 sm:py-9"><span className="mb-4 inline-flex items-center gap-2 rounded-full border border-[#D7DFA0] bg-white/65 px-3 py-1.5 text-[10px] font-extrabold uppercase tracking-[.13em] text-[#567B43]"><span className="h-2 w-2 rounded-full bg-[#7DAE55]"/> Aprender · Desenvolver · Cuidar</span><h2 className="max-w-[540px] font-display text-[2rem] font-extrabold leading-[1.04] tracking-[-.045em] text-[#315D39] sm:text-[2.8rem]">Aprender também é uma forma de cuidar!</h2><p className="mt-3 max-w-[390px] text-sm leading-relaxed text-[#61764B]">Com o Saluve, cada conquista é um passo importante.</p><button onClick={() => onNavigate('patients')} className="mt-5 inline-flex items-center gap-2 rounded-full bg-[#397B4C] px-5 py-3 text-xs font-extrabold text-white shadow-[0_5px_0_#285E3A,0_12px_20px_-12px_rgba(31,83,47,.7)] transition hover:-translate-y-0.5">Acompanhar pacientes <ArrowRight className="h-4 w-4"/></button></div>
        <div className="pointer-events-none absolute inset-y-0 right-0 z-0 w-[62%] overflow-hidden sm:w-[54%]"><div className="absolute -right-12 top-[-28%] h-[360px] w-[360px] rounded-full border-[34px] border-white/20"/><div className="absolute bottom-[-42%] right-[8%] h-[330px] w-[460px] rounded-[50%] bg-[#A9CE76]/50"/><div className="absolute bottom-[-48%] right-[-10%] h-[270px] w-[390px] rounded-[50%] bg-[#83B88B]/45"/><img src="/assets/mascots/raposa_exploradora.png" alt="Raposa Exploradora do Saluve" className="absolute bottom-0 right-[4%] z-10 h-[205px] w-[205px] object-contain drop-shadow-[0_18px_16px_rgba(70,83,42,.25)] sm:right-[9%] sm:h-[270px] sm:w-[270px]"/><span className="absolute right-[12%] top-[17%] text-3xl text-white/90">✦</span><span className="absolute right-[54%] top-[34%] text-xl text-[#86A85A]">✧</span></div>
        <div className="pointer-events-none absolute inset-0 opacity-30" style={{backgroundImage:'radial-gradient(#8DA75C 1px,transparent 1px)',backgroundSize:'19px 19px',maskImage:'linear-gradient(90deg,transparent,black)'}}/>
      </section>

      <section data-preview-part="metrics" aria-label="Resumo da clínica" className="dashboard-metrics grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
        {metrics.map((item,index) => { const Icon=item.icon; const themes=['from-[#E0F1FF] to-[#C7E5F8] border-[#C4E2F5] text-[#287EB2]','from-[#E2F5E6] to-[#C9EACF] border-[#C9E7CE] text-[#398653]','from-[#F0E8FF] to-[#DFD1F7] border-[#DFD2F4] text-[#805BB6]','from-[#FFF0D9] to-[#F9DDB7] border-[#F3D9B4] text-[#B8782F]']; return <button key={item.label} onClick={item.action} className={'dashboard-metric dashboard-metric--'+item.tone+' group relative flex min-h-[126px] flex-col justify-between overflow-hidden rounded-[23px] border bg-gradient-to-br '+themes[index]+' p-4 text-left shadow-[0_12px_25px_-20px_rgba(42,74,52,.5)] transition duration-200 hover:-translate-y-1 hover:shadow-lg sm:min-h-[145px] sm:p-5'}><span className="flex items-center justify-between"><span className="dashboard-metric-icon grid h-10 w-10 place-items-center rounded-[14px] bg-white/75 shadow-sm"><Icon className="h-5 w-5"/></span><ArrowRight className="h-4 w-4 opacity-50 transition group-hover:translate-x-1"/></span><span><span className="block font-display text-[2rem] font-extrabold leading-none text-[#29483A]">{item.value}</span><span className="mt-1.5 block max-w-[150px] text-[11px] font-bold leading-tight text-[#536C5B]">{item.label}</span></span></button>; })}
      </section>

      <section data-preview-part="overview" aria-label="Rotina e Saluve Play" className="grid grid-cols-1 items-stretch gap-4 md:grid-cols-2 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(330px,1.2fr)]">
        <section data-preview-part="panel" className="dashboard-panel dashboard-panel--schedule min-w-0 overflow-hidden rounded-[25px] border border-[#E2EBDD] bg-white shadow-[0_14px_34px_-27px_rgba(44,78,51,.45)]">
          <div className="flex items-center justify-between gap-2 border-b border-[#EDF1E9] px-4 py-4"><div><p className="text-[10px] font-extrabold uppercase tracking-[.15em] text-[#91A18D]">Organização da rotina</p><h2 className="mt-1 flex items-center gap-2 font-display text-lg font-extrabold text-[#31533C]"><CalendarDays className="h-5 w-5 text-[#6B9A69]"/> Agenda semanal</h2></div><button onClick={() => onNavigate('schedule')} className="shrink-0 rounded-full bg-[#F0F6EA] px-3 py-2 text-[10px] font-extrabold text-[#527B4C] transition hover:bg-[#E3F0D9]">Ver agenda <ArrowRight className="ml-1 inline h-3 w-3"/></button></div>
          <div className="space-y-2 p-3">{upcomingAppointments.length ? upcomingAppointments.map((a,index) => <button key={a.id} onClick={() => onNavigate('schedule')} className="group flex w-full min-w-0 items-center gap-2 rounded-[15px] border border-[#EEF1E9] bg-[#FBFCF8] p-2.5 text-left transition hover:border-[#C8DEC2] hover:bg-[#F4F9EF]"><span className={'flex h-[48px] w-[48px] shrink-0 flex-col items-center justify-center rounded-[13px] '+['bg-[#E2F0FA] text-[#3D82AD]','bg-[#E5F2E4] text-[#4D8A58]','bg-[#F0E9FA] text-[#886BB2]','bg-[#FFF0DD] text-[#B77B38]'][index%4]}><span className="text-[9px] font-extrabold uppercase">{new Date(a.date+'T12:00:00').toLocaleDateString('pt-BR',{weekday:'short'}).replace('.','')}</span><span className="text-lg font-extrabold leading-none">{a.date.slice(8,10)}</span></span><span className="min-w-0 flex-1"><span className="block truncate text-xs font-extrabold text-[#3A5542]">{a.patientName || 'Atendimento'}</span><span className="mt-1 block truncate text-[10px] text-[#849184]">{a.sessionType || 'Atendimento'}</span></span><span className="shrink-0 text-right"><span className="block text-xs font-extrabold tabular-nums text-[#55765A]">{a.time}</span></span></button>) : <div className="rounded-2xl bg-[#F7F9F4] px-3 py-7 text-center"><CalendarDays className="mx-auto h-7 w-7 text-[#A6B79C]"/><p className="mt-2 text-xs font-semibold text-[#7E8E7B]">Nenhum atendimento futuro registrado.</p></div>}</div>
        </section>

        <section data-preview-part="panel" className="dashboard-panel dashboard-panel--activity min-w-0 rounded-[25px] border border-[#E8E4F0] bg-white p-4 shadow-[0_14px_34px_-27px_rgba(44,78,51,.4)]"><div className="flex items-center justify-between gap-2"><div><p className="text-[10px] font-extrabold uppercase tracking-[.15em] text-[#9A91AA]">Movimento da clínica</p><h2 className="mt-1 flex items-center gap-2 font-display text-lg font-extrabold text-[#4B4560]"><Star className="h-5 w-5 fill-[#EAB75C] text-[#D99B3F]"/> Atividades recentes</h2></div><button onClick={() => onNavigate('evolutions')} className="shrink-0 text-[10px] font-extrabold text-[#8171A4]">Ver todas →</button></div>
          <div className="mt-3 space-y-1">{recentFeed.length ? recentFeed.map(item => {const Icon=item.icon;const tone=item.tone==='purple'?'bg-[#F0EAF9] text-[#8669B5]':item.tone==='blue'?'bg-[#E6F1FA] text-[#548BB5]':item.tone==='orange'?'bg-[#FFF0DD] text-[#C1843F]':'bg-[#E7F3E5] text-[#5B9661]';return <button key={item.id} onClick={() => onNavigate(item.target,item.patientId)} className="flex w-full min-w-0 items-center gap-2 rounded-xl px-1.5 py-3 text-left transition hover:bg-[#F8F8F4]"><span className={'grid h-9 w-9 shrink-0 place-items-center rounded-[12px] '+tone}><Icon className="h-4 w-4"/></span><span className="min-w-0 flex-1"><span className="block truncate text-[11px] font-extrabold text-[#4B5D4D]">{item.title}</span><span className="mt-1 block truncate text-[10px] text-[#939D91]">{item.subtitle}</span></span><ArrowRight className="h-3 w-3 shrink-0 text-[#B4BDB0]"/></button>}) : <p className="rounded-xl bg-[#F8F9F5] p-5 text-center text-xs text-[#8C9888]">Os registros recentes aparecerão aqui.</p>}</div>
        </section>

        <section data-preview-part="play" className="dashboard-play relative isolate min-h-[360px] min-w-0 overflow-hidden rounded-[27px] border border-[#B7DCC0] bg-[#A9DDBD] shadow-[0_16px_36px_-22px_rgba(37,91,59,.5)] md:col-span-2 xl:col-span-1">
          <img src={saluveIslandMap} alt="" aria-hidden="true" className="absolute inset-0 h-full w-full object-cover object-center"/><div className="absolute inset-0 bg-gradient-to-b from-[#E7F5D8]/85 via-[#D6EFCB]/30 to-[#245E49]/65"/>
          <div className="relative z-10 flex items-start justify-between gap-3 p-5"><div><span className="inline-flex rounded-full border border-white/60 bg-white/65 px-2.5 py-1 text-[9px] font-extrabold uppercase tracking-[.14em] text-[#3C7650]">Mundo de descobertas</span><h2 className="mt-2 font-display text-2xl font-extrabold tracking-tight text-[#28553B]">Saluve Play</h2><p className="mt-1 text-xs font-semibold text-[#416B4D]">Brincar também desenvolve!</p></div><button onClick={() => onNavigate('saluve_play')} className="shrink-0 rounded-full bg-[#347E4E] px-3 py-2.5 text-[10px] font-extrabold text-white shadow-[0_4px_0_#235D3A] transition hover:-translate-y-0.5">Acessar o jogo <ArrowRight className="ml-1 inline h-3 w-3"/></button></div>
          <div className="relative z-10 mx-4 mt-3 flex min-h-[150px] items-end justify-around rounded-[22px] border border-white/60 bg-white/30 px-2 pb-2 pt-3 backdrop-blur-[3px]">{mascots.map(mascot => <button key={mascot.file} onClick={() => onNavigate('saluve_play')} title={mascot.name} className="flex min-w-0 flex-1 items-end justify-center rounded-xl transition duration-200 hover:-translate-y-2"><img src={'/assets/mascots/'+mascot.file} alt={mascot.name} className="h-[96px] w-full object-contain drop-shadow-[0_8px_5px_rgba(37,73,48,.2)]"/></button>)}</div>
          <div className="relative z-10 mx-4 mb-4 mt-3 flex items-center justify-between gap-2 rounded-2xl border border-white/50 bg-[#FFF7D9]/90 px-4 py-3"><span><span className="block text-[10px] font-extrabold text-[#5D653C]">6 amigos, 10 missões</span><span className="mt-0.5 block text-[9px] font-semibold text-[#8A875C]">Um mundo de descobertas · {missionLogs.length} missões registradas</span></span><button onClick={onOpenProtectedPlay} className="rounded-full bg-white/75 px-3 py-2 text-[9px] font-extrabold text-[#57784D] shadow-sm">Modo protegido</button></div>
        </section>
      </section>

      <section className="grid items-start gap-4 xl:grid-cols-[minmax(0,1.65fr)_minmax(300px,1fr)]">
        <section data-preview-part="panel" className="dashboard-panel dashboard-panel--analytics min-w-0 rounded-[25px] border border-[#DCEADF] bg-white p-5 shadow-[0_14px_34px_-27px_rgba(44,78,51,.4)]"><div className="flex flex-wrap items-center justify-between gap-2"><div><p className="text-[10px] font-extrabold uppercase tracking-[.15em] text-[#8FA18E]">Acompanhamento</p><h2 className="mt-1 flex items-center gap-2 font-display text-lg font-extrabold text-[#355841]"><TrendingUp className="h-5 w-5 text-[#65A477]"/> Panorama dos registros</h2></div><span className="rounded-full bg-[#EEF6E9] px-3 py-1.5 text-[9px] font-extrabold text-[#68845F]">Últimos 6 meses</span></div>
          <div className="mt-3 h-[190px] w-full"><ResponsiveContainer width="100%" height="100%"><LineChart data={chartData} margin={{top:10,right:12,left:-20,bottom:0}}><CartesianGrid strokeDasharray="3 3" stroke="#E9EFE5" vertical={false}/><XAxis dataKey="month" tick={{fill:'#829180',fontSize:10}} axisLine={false} tickLine={false}/><YAxis allowDecimals={false} tick={{fill:'#9AA697',fontSize:10}} axisLine={false} tickLine={false}/><Tooltip contentStyle={{border:'1px solid #E0EBDD',borderRadius:14,fontSize:11}} formatter={(value) => [value,'Registros']}/><Line type="monotone" dataKey="total" name="Registros" stroke="#65A477" strokeWidth={3} dot={{r:4,fill:'#65A477',stroke:'#FFFFFF',strokeWidth:2}} activeDot={{r:6}}/></LineChart></ResponsiveContainer></div><p className="text-[10px] text-[#98A493]">Volume real de registros nos módulos clínicos e no Saluve Play.</p>
        </section>
        <section data-preview-part="panel" className="dashboard-panel dashboard-panel--quick rounded-[25px] border border-[#E9E5D8] bg-[#FFFEFA] p-5 shadow-[0_14px_34px_-27px_rgba(44,78,51,.4)]"><div className="flex flex-wrap items-center justify-between gap-2"><div><p className="text-[10px] font-extrabold uppercase tracking-[.15em] text-[#A49A7F]">Atalhos do dia a dia</p><h2 className="mt-1 font-display text-lg font-extrabold text-[#5A563E]">Acesso rápido</h2></div><span className="text-[10px] font-semibold text-[#A49D87]">Módulos do Saluve</span></div>
          <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-3 xl:grid-cols-2">{quickAccess.map(item => {const Icon=item.icon;return <button key={item.label} onClick={item.action} className={'group flex min-h-[88px] min-w-0 items-center gap-2 rounded-[18px] border px-3 py-3 text-left transition hover:-translate-y-1 hover:shadow-md '+toneClasses[item.tone]}><span className="grid h-9 w-9 shrink-0 place-items-center rounded-[12px] bg-white/75"><Icon className="h-4 w-4"/></span><span className="text-[10px] font-extrabold leading-tight text-[#4A5D4D]">{item.label}</span></button>})}</div>
        </section>
      </section>
      <footer className="flex flex-wrap items-center justify-between gap-2 px-2 py-2 text-[10px] text-[#92A08F]"><span>Espaço Saluve · Aprender · Desenvolver · Cuidar</span><button onClick={() => onNavigate('library')} className="inline-flex items-center gap-1.5 font-bold text-[#6D916C]"><BookOpen className="h-3.5 w-3.5"/> Biblioteca técnica</button></footer>
    </main>
  );
}
