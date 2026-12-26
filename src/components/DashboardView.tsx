import {
  Activity,
  ArrowRight,
  BookOpen,
  CalendarDays,
  ClipboardList,
  FileCheck2,
  FileText,
  Gamepad2,
  Lock,
  Plus,
  Sparkles,
  Target,
  TrendingUp,
  Users,
  Wallet,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import saluveIslandMap from '../assets/images/saluve_island_map_1797863941336.jpg';
import type {
  AbaProgram,
  AbaSession,
  Anamnesis,
  Appointment,
  Evaluation,
  Evolution,
  FinancialEntry,
  Intervention,
  MissionLog,
  NavModule,
  Patient,
  SaluvePet,
  Screening,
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

const OFFICIAL_MASCOTS = [
  { name: 'Raposa Exploradora', short: 'Raposa', file: 'raposa_exploradora.png', ring: '#FF9848' },
  { name: 'Tartaruga Guardiã', short: 'Tartaruga', file: 'tartaruga_guardia.png', ring: '#21B8A8' },
  { name: 'Bem-te-vi da Ilha', short: 'Bem-te-vi', file: 'bem_te_vi.png', ring: '#FFD34E' },
  { name: 'Capivara Acolhedora', short: 'Capivara', file: 'capivara_acolhedora.png', ring: '#A8D94D' },
  { name: 'Ouriço Atento', short: 'Ouriço', file: 'ourico_atento.png', ring: '#9670E8' },
  { name: 'Coelho Saltitante', short: 'Coelho', file: 'coelho_saltitante.png', ring: '#55C5E8' },
];

function localDateKey(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function DashboardView({
  userName,
  specialty,
  patients,
  anamneses,
  evaluations,
  interventions,
  abaPrograms,
  abaSessions = [],
  pets = [],
  missionLogs,
  screenings,
  evolutions,
  appointments,
  financialEntries = [],
  onOpenProtectedPlay,
  onNavigate,
}: DashboardProps) {
  const fullName = userName.trim() || 'Profissional';
  const firstName = fullName.split(/\s+/)[0] || 'Profissional';
  const now = new Date();
  const greeting =
    now.getHours() < 12 ? 'Bom dia' : now.getHours() < 18 ? 'Boa tarde' : 'Boa noite';
  const todayStr = localDateKey(now);
  const weekEnd = new Date(now);
  weekEnd.setDate(now.getDate() + 6);
  const weekEndStr = localDateKey(weekEnd);

  const activePatients = patients.filter((p) => p.status === 'active').length;
  const completedAnamneses = anamneses.filter((a) => a.status === 'completed').length;
  const todayAppointments = appointments.filter(
    (a) => a.date === todayStr && a.status !== 'cancelled'
  );
  const activeEvaluations = evaluations.filter((e) => e.status === 'in_progress').length;
  const activeInterventions =
    interventions.filter((item) => item.status === 'active').length +
    abaPrograms.filter((item) => item.status === 'active').length;

  const abaTrials = abaSessions.reduce((sum, s) => sum + s.trialsTotal, 0);
  const abaIndependent = abaSessions.reduce((sum, s) => sum + s.independentCount, 0);
  const abaIndependence = abaTrials ? Math.round((abaIndependent / abaTrials) * 100) : 0;

  const receivedTotal = financialEntries
    .filter((e) => e.type === 'income' && e.status === 'paid')
    .reduce((sum, e) => sum + e.amount, 0);
  const receivedLabel = new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
    maximumFractionDigits: 0,
  }).format(receivedTotal);

  const upcomingAppointments = appointments
    .filter((a) => a.status !== 'cancelled' && a.date >= todayStr && a.date <= weekEndStr)
    .sort((a, b) => `${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`))
    .slice(0, 5);

  const recentPatients = [...patients]
    .sort(
      (a, b) =>
        (b.updatedAt?.toMillis?.() || b.createdAt?.toMillis?.() || 0) -
        (a.updatedAt?.toMillis?.() || a.createdAt?.toMillis?.() || 0)
    )
    .slice(0, 4);

  const chartSources = [
    ...anamneses,
    ...evaluations,
    ...interventions,
    ...abaPrograms,
    ...abaSessions,
    ...screenings,
    ...evolutions,
    ...missionLogs,
  ];
  const chartData = Array.from({ length: 6 }, (_, index) => {
    const monthDate = new Date(now.getFullYear(), now.getMonth() - 5 + index, 1);
    const monthKey = `${monthDate.getFullYear()}-${String(monthDate.getMonth() + 1).padStart(2, '0')}`;
    const total = chartSources.filter((item) => {
      const timestamp = item.createdAt?.toMillis?.();
      if (!timestamp) return false;
      const created = new Date(timestamp);
      return `${created.getFullYear()}-${String(created.getMonth() + 1).padStart(2, '0')}` === monthKey;
    }).length;
    return {
      month: monthDate.toLocaleDateString('pt-BR', { month: 'short' }).replace('.', ''),
      total,
    };
  });

  const recentFeed = [
    ...missionLogs.map((m) => ({
      id: `m_${m.id}`,
      ts: m.createdAt?.toMillis?.() || 0,
      kind: 'Saluve Play',
      title: m.missionTitle,
      subtitle: `${patients.find((p) => p.id === m.patientId)?.name || 'Paciente'} · ${m.correctCount}/${m.attempts} acertos`,
      target: 'saluve_play' as NavModule,
      patientId: m.patientId,
      icon: Gamepad2,
      iconBg: 'bg-[#FF9848] text-[#123F46]',
      rowHover: 'hover:bg-[#FFF3E7]',
    })),
    ...anamneses.map((a) => ({
      id: `a_${a.id}`,
      ts: a.updatedAt?.toMillis?.() || a.createdAt?.toMillis?.() || 0,
      kind: 'Anamnese',
      title: `Anamnese ${a.status === 'completed' ? 'concluída' : 'atualizada'}`,
      subtitle: patients.find((p) => p.id === a.patientId)?.name || 'Paciente',
      target: 'anamnesis' as NavModule,
      patientId: a.patientId,
      icon: ClipboardList,
      iconBg: 'bg-[#21B8A8] text-[#0D2E33]',
      rowHover: 'hover:bg-[#E7F9F5]',
    })),
    ...evaluations.map((e) => ({
      id: `e_${e.id}`,
      ts: e.updatedAt?.toMillis?.() || e.createdAt?.toMillis?.() || 0,
      kind: 'Avaliação',
      title: e.title,
      subtitle: `${patients.find((p) => p.id === e.patientId)?.name || 'Paciente'} · ${e.area}`,
      target: 'evaluations' as NavModule,
      patientId: e.patientId,
      icon: Activity,
      iconBg: 'bg-[#9670E8] text-white',
      rowHover: 'hover:bg-[#F3EEFF]',
    })),
    ...interventions.map((e) => ({
      id: `i_${e.id}`,
      ts: e.updatedAt?.toMillis?.() || e.createdAt?.toMillis?.() || 0,
      kind: 'Intervenção',
      title: e.title,
      subtitle: patients.find((p) => p.id === e.patientId)?.name || 'Paciente',
      target: 'interventions' as NavModule,
      patientId: e.patientId,
      icon: Target,
      iconBg: 'bg-[#A8D94D] text-[#123F46]',
      rowHover: 'hover:bg-[#F2FAE2]',
    })),
    ...evolutions.map((e) => ({
      id: `ev_${e.id}`,
      ts: e.updatedAt?.toMillis?.() || e.createdAt?.toMillis?.() || 0,
      kind: e.type === 'report' ? 'Parecer' : 'Evolução',
      title: e.title,
      subtitle: `${patients.find((p) => p.id === e.patientId)?.name || 'Paciente'} · ${e.date.split('-').reverse().join('/')}`,
      target: 'evolutions' as NavModule,
      patientId: e.patientId,
      icon: FileText,
      iconBg: 'bg-[#3978F6] text-white',
      rowHover: 'hover:bg-[#EDF3FF]',
    })),
  ]
    .sort((a, b) => b.ts - a.ts)
    .slice(0, 5);

  const metrics = [
    {
      label: 'Pacientes ativos',
      value: activePatients,
      detail: `${patients.length} cadastrados no espaço`,
      icon: Users,
      cardClass:
        'bg-gradient-to-br from-[#2863DA] via-[#3978F6] to-[#55C5E8] text-white shadow-[0_18px_36px_-18px_rgba(57,120,246,0.62)]',
      iconClass: 'bg-white text-[#255ED1]',
      subClass: 'text-white/88',
      orbClass: 'bg-white/20',
      action: () => onNavigate('patients'),
    },
    {
      label: 'Atendimentos de hoje',
      value: todayAppointments.length,
      detail: `${upcomingAppointments.length} nos próximos 7 dias`,
      icon: CalendarDays,
      cardClass:
        'bg-gradient-to-br from-[#E25144] via-[#FF6F61] to-[#FF9848] text-white shadow-[0_18px_36px_-18px_rgba(255,111,97,0.60)]',
      iconClass: 'bg-white text-[#D6483C]',
      subClass: 'text-white/90',
      orbClass: 'bg-[#FFD34E]/32',
      action: () => onNavigate('schedule'),
    },
    {
      label: 'Avaliações em andamento',
      value: activeEvaluations,
      detail: `${completedAnamneses} anamneses concluídas`,
      icon: ClipboardList,
      cardClass:
        'bg-gradient-to-br from-[#5B35B5] via-[#7E54DB] to-[#9670E8] text-white shadow-[0_18px_36px_-18px_rgba(150,112,232,0.58)]',
      iconClass: 'bg-white text-[#6641BC]',
      subClass: 'text-white/90',
      orbClass: 'bg-[#55C5E8]/28',
      action: () => onNavigate('evaluations'),
    },
    {
      label: 'Intervenções ativas',
      value: activeInterventions,
      detail: abaTrials ? `${abaIndependence}% independência ABA` : 'Metas e programas ABA',
      icon: Target,
      cardClass:
        'bg-gradient-to-br from-[#123F46] via-[#155B52] to-[#21B8A8] text-white shadow-[0_18px_36px_-18px_rgba(33,184,168,0.56)]',
      iconClass: 'bg-[#A8D94D] text-[#123F46]',
      subClass: 'text-[#D6F7F2]',
      orbClass: 'bg-[#A8D94D]/28',
      action: () => onNavigate('interventions'),
    },
  ];

  const quickAccess = [
    {
      label: 'Nova anamnese',
      desc: '16 etapas salvas',
      icon: ClipboardList,
      card: 'bg-gradient-to-br from-[#21B8A8] to-[#155B52] text-white shadow-[0_12px_24px_-14px_rgba(33,184,168,0.55)]',
      iconBg: 'bg-white/20 text-white',
      descColor: 'text-[#C8F6EE]',
      action: () => onNavigate('anamnesis'),
    },
    {
      label: 'Registrar evolução',
      desc: 'Diário de sessão',
      icon: TrendingUp,
      card: 'bg-gradient-to-br from-[#3978F6] to-[#2459C7] text-white shadow-[0_12px_24px_-14px_rgba(57,120,246,0.52)]',
      iconBg: 'bg-white/20 text-white',
      descColor: 'text-[#D4E4FF]',
      action: () => onNavigate('evolutions'),
    },
    {
      label: 'Agendar sessão',
      desc: 'Agenda semanal',
      icon: CalendarDays,
      card: 'bg-gradient-to-br from-[#FF6F61] to-[#FF9848] text-white shadow-[0_12px_24px_-14px_rgba(255,111,97,0.55)]',
      iconBg: 'bg-white/22 text-white',
      descColor: 'text-[#FFF0DD]',
      action: () => onNavigate('schedule'),
    },
    {
      label: 'Gerar parecer',
      desc: 'Documento em PDF',
      icon: FileCheck2,
      card: 'bg-gradient-to-br from-[#9670E8] to-[#6842BF] text-white shadow-[0_12px_24px_-14px_rgba(150,112,232,0.55)]',
      iconBg: 'bg-white/20 text-white',
      descColor: 'text-[#E8DDFF]',
      action: () => onNavigate('reports_generator'),
    },
    {
      label: 'Financeiro',
      desc: 'Receitas e despesas',
      icon: Wallet,
      card: 'bg-gradient-to-br from-[#A8D94D] to-[#74B327] text-[#123F46] shadow-[0_12px_24px_-14px_rgba(116,179,39,0.55)]',
      iconBg: 'bg-[#123F46]/12 text-[#123F46]',
      descColor: 'text-[#214B12]',
      action: () => onNavigate('finance'),
    },
    {
      label: 'Biblioteca',
      desc: 'Acervo técnico',
      icon: BookOpen,
      card: 'bg-gradient-to-br from-[#FFD34E] to-[#FF9848] text-[#123F46] shadow-[0_12px_24px_-14px_rgba(255,152,72,0.52)]',
      iconBg: 'bg-[#123F46]/12 text-[#123F46]',
      descColor: 'text-[#4F3600]',
      action: () => onNavigate('library'),
    },
  ];

  const scheduleDateTone = [
    'bg-[#3978F6] text-white',
    'bg-[#21B8A8] text-[#0D2E33]',
    'bg-[#FF6F61] text-white',
    'bg-[#9670E8] text-white',
    'bg-[#FFD34E] text-[#123F46]',
  ];

  const patientInitialColors = [
    'bg-[#3978F6] text-white',
    'bg-[#21B8A8] text-[#0D2E33]',
    'bg-[#FF6F61] text-white',
    'bg-[#9670E8] text-white',
  ];

  return (
    <main
      data-dashboard-release="saluve-dashboard-rebuild-2026-12-26"
      className="saluve-dashboard saluve-dashboard-rebuild relative isolate space-y-6 pb-8 text-[#183C40] sm:space-y-7"
    >
      {/* Cabeçalho com saudação personalizada, nome em destaque e data atual */}
      <header className="dashboard-welcome saluve-enter relative flex flex-col gap-4 rounded-3xl bg-white border border-[#CFE0DC] p-5 sm:p-6 shadow-[0_14px_32px_-20px_rgba(18,63,70,0.22)] sm:flex-row sm:items-center sm:justify-between overflow-hidden">
        <div
          className="pointer-events-none absolute -right-10 -top-12 h-36 w-36 rounded-full bg-[#55C5E8]/18 blur-xl"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute right-24 -bottom-12 h-28 w-28 rounded-full bg-[#FFD34E]/22 blur-xl"
          aria-hidden="true"
        />
        <div className="relative min-w-0">
          <p className="inline-flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs font-bold text-[#155B52] capitalize">
            <span>
              {now.toLocaleDateString('pt-BR', {
                weekday: 'long',
                day: '2-digit',
                month: 'long',
                year: 'numeric',
              })}
            </span>
            <span className="text-[#21B8A8]" aria-hidden="true">
              •
            </span>
            <span className="normal-case text-[#3978F6]">
              {specialty?.trim() || 'Psicopedagogia & Desenvolvimento Infantil'}
            </span>
          </p>
          <h1 className="mt-1 font-display text-[1.95rem] font-bold leading-tight tracking-tight text-[#123F46] sm:text-[2.4rem]">
            {greeting},{' '}
            <span className="bg-gradient-to-r from-[#155B52] via-[#21B8A8] to-[#3978F6] bg-clip-text text-transparent">
              {firstName}
            </span>
            !
          </h1>
          <p className="mt-1 text-sm font-medium text-[#3A585B]">
            Acompanhe sua rotina clínica, os avanços de cada paciente e o mundo lúdico Saluve Play.
          </p>
        </div>

        <div className="relative flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => onNavigate('patients')}
            className="saluve-btn-tactile min-h-[44px] inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#123F46] to-[#21B8A8] px-4 py-2 text-xs font-bold text-white whitespace-nowrap cursor-pointer"
          >
            <Plus className="h-4 w-4 text-[#FFD34E]" />
            Novo paciente
          </button>
          <button
            type="button"
            onClick={() => onNavigate('anamnesis')}
            className="saluve-btn-tactile min-h-[44px] inline-flex items-center gap-2 rounded-xl bg-[#FFD34E] hover:bg-[#ffdc6a] px-4 py-2 text-xs font-bold text-[#123F46] whitespace-nowrap cursor-pointer"
          >
            <ClipboardList className="h-4 w-4" />
            Nova anamnese
          </button>
        </div>
      </header>

      {/* Banner principal vibrante com a Raposa Exploradora */}
      <section
        data-preview-part="hero"
        className="dashboard-hero saluve-enter relative isolate overflow-hidden rounded-[2rem] bg-gradient-to-br from-[#123F46] via-[#155B52] to-[#3978F6] text-white shadow-[0_26px_54px_-22px_rgba(18,63,70,0.52)]"
      >
        {/* Formas orgânicas e círculos gráficos vibrantes */}
        <div
          className="pointer-events-none absolute -right-16 -top-20 h-80 w-80 rounded-full bg-[#21B8A8]/45 blur-2xl"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute -bottom-24 left-[32%] h-72 w-72 rounded-full bg-[#FF9848]/32 blur-3xl"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute left-10 -top-10 h-32 w-32 rounded-full border-4 border-[#FFD34E]/45"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute right-[36%] top-8 h-6 w-6 rounded-full bg-[#FFD34E]"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute left-[46%] bottom-8 h-5 w-5 rounded-full bg-[#A8D94D]"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute right-8 bottom-8 h-24 w-24 rounded-full border-2 border-[#55C5E8]/55 hidden sm:block"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute inset-0 saluve-dots opacity-30"
          aria-hidden="true"
        />

        <div className="relative grid grid-cols-1 items-center gap-6 px-6 py-8 sm:grid-cols-[minmax(0,1.25fr)_minmax(230px,0.75fr)] sm:px-10 sm:py-9">
          <div className="min-w-0 max-w-xl">
            <p className="inline-flex items-center gap-2 text-xs font-bold tracking-wide text-[#FFD34E]">
              <Sparkles className="h-4 w-4 shrink-0" />
              <span>Plataforma Saluve · Psicopedagogia, ABA &amp; Saluve Play</span>
            </p>
            <h2
              className="mt-3 font-display text-[2rem] font-bold leading-[1.06] tracking-tight text-white sm:text-[2.75rem]"
              style={{ textWrap: 'balance' }}
            >
              Aprender também é uma forma de cuidar!
            </h2>
            <p className="mt-3 max-w-md text-sm font-medium leading-relaxed text-[#E3F5F7]">
              Registre evoluções, acompanhe metas clínicas e conecte cada atendimento à ilha lúdica com segurança e leveza.
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => onNavigate('saluve_play')}
                className="saluve-btn-tactile min-h-[46px] inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#FF6F61] to-[#FF9848] px-5 py-2.5 text-sm font-bold text-white shadow-[0_12px_26px_-10px_rgba(255,111,97,0.7)] whitespace-nowrap cursor-pointer"
              >
                Explorar Saluve Play
                <ArrowRight className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate('patients')}
                className="saluve-btn-tactile min-h-[46px] inline-flex items-center gap-2 rounded-xl bg-[#FFD34E] hover:bg-[#ffdc6a] px-5 py-2.5 text-sm font-bold text-[#123F46] whitespace-nowrap cursor-pointer"
              >
                Ver prontuários
              </button>
            </div>
          </div>

          <div className="flex items-center justify-center sm:justify-end">
            <div className="relative flex h-48 w-48 items-center justify-center rounded-full bg-gradient-to-br from-[#FFD34E]/95 via-[#55C5E8]/85 to-[#21B8A8]/90 p-2 shadow-[0_20px_44px_-14px_rgba(0,0,0,0.45)] sm:h-56 sm:w-56">
              <div className="flex h-full w-full items-center justify-center rounded-full bg-white/95 p-3">
                <img
                  src="/assets/mascots/raposa_exploradora.png"
                  alt="Raposa Exploradora do Saluve"
                  referrerPolicy="no-referrer"
                  className="relative z-10 h-40 w-40 object-contain drop-shadow-[0_14px_18px_rgba(18,63,70,0.28)] sm:h-48 sm:w-48 animate-gentle-float"
                />
              </div>
              <span
                className="pointer-events-none absolute -right-1 top-5 h-7 w-7 rounded-full bg-[#FF6F61] border-3 border-white shadow-md"
                aria-hidden="true"
              />
              <span
                className="pointer-events-none absolute -left-2 bottom-7 h-5 w-5 rounded-full bg-[#A8D94D] border-2 border-white shadow-md"
                aria-hidden="true"
              />
            </div>
          </div>
        </div>
      </section>

      {/* 4 Indicadores principais — cada um com cor própria vibrante */}
      <section
        data-preview-part="metrics"
        aria-label="Resumo do consultório"
        className="dashboard-metrics grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
      >
        {metrics.map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.label}
              type="button"
              onClick={item.action}
              className={`dashboard-metric group relative overflow-hidden flex min-h-[152px] flex-col justify-between rounded-[1.5rem] p-5 text-left transition-all duration-200 hover:-translate-y-1 cursor-pointer ${item.cardClass}`}
            >
              <span
                className={`pointer-events-none absolute -right-8 -bottom-8 h-32 w-32 rounded-full ${item.orbClass} transition-transform duration-300 group-hover:scale-110`}
                aria-hidden="true"
              />
              <span
                className="pointer-events-none absolute right-6 top-6 h-12 w-12 rounded-full border-2 border-white/25"
                aria-hidden="true"
              />

              <div className="relative flex items-center justify-between gap-2">
                <span
                  className={`dashboard-metric-icon grid h-12 w-12 place-items-center rounded-2xl shadow-md ${item.iconClass}`}
                >
                  <Icon className="h-6 w-6" />
                </span>
                <span className="grid h-8 w-8 place-items-center rounded-xl bg-white/20 text-white transition-transform group-hover:translate-x-0.5">
                  <ArrowRight className="h-4 w-4" />
                </span>
              </div>

              <div className="relative mt-4">
                <span className="block font-display text-4xl font-bold leading-none tabular-nums text-white drop-shadow-xs">
                  {item.value}
                </span>
                <span className="mt-1.5 block text-sm font-bold text-white">
                  {item.label}
                </span>
                <span className={`mt-0.5 block text-xs font-medium truncate ${item.subClass}`}>
                  {item.detail}
                </span>
              </div>
            </button>
          );
        })}
      </section>

      {/* Linha principal: Agenda semanal, Atividade recente e Saluve Play (6 mascotes) */}
      <section
        data-preview-part="overview"
        aria-label="Agenda, atividades e Saluve Play"
        className="grid grid-cols-1 items-stretch gap-5 md:grid-cols-2 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(345px,1.22fr)]"
      >
        {/* Agenda semanal — Identidade Laranja/Coral */}
        <section
          data-preview-part="panel"
          className="dashboard-panel flex min-w-0 flex-col overflow-hidden rounded-[1.6rem] bg-white border-2 border-[#FFCFAB] shadow-[0_16px_34px_-22px_rgba(255,111,97,0.34)]"
        >
          <div className="bg-gradient-to-r from-[#FF6F61] to-[#FF9848] px-5 py-4 text-white flex items-center justify-between gap-2">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#FFF2CE]">
                Rotina da semana
              </p>
              <h2 className="mt-0.5 font-display text-xl font-bold text-white">
                Próximos atendimentos
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('schedule')}
              className="shrink-0 rounded-xl bg-white px-3 py-1.5 text-xs font-bold text-[#C94437] hover:bg-[#FFF5EE] transition-colors whitespace-nowrap cursor-pointer shadow-xs"
            >
              Ver agenda
            </button>
          </div>

          <div className="p-4 flex-1 space-y-2 bg-gradient-to-b from-[#FFF9F4] to-white">
            {upcomingAppointments.length > 0 ? (
              upcomingAppointments.map((a, index) => (
                <button
                  key={a.id}
                  type="button"
                  onClick={() => onNavigate('schedule')}
                  className="flex w-full min-w-0 items-center gap-3 rounded-2xl bg-white border border-[#F3DDD0] px-3 py-2.5 text-left transition-all hover:-translate-y-0.5 hover:border-[#FF9848] hover:shadow-sm cursor-pointer"
                >
                  <span
                    className={`flex h-11 w-11 shrink-0 flex-col items-center justify-center rounded-xl shadow-xs ${scheduleDateTone[index % scheduleDateTone.length]}`}
                  >
                    <span className="text-[10px] font-bold uppercase leading-none">
                      {new Date(`${a.date}T12:00:00`)
                        .toLocaleDateString('pt-BR', { weekday: 'short' })
                        .replace('.', '')}
                    </span>
                    <span className="mt-0.5 text-base font-bold leading-none tabular-nums">
                      {a.date.slice(8, 10)}
                    </span>
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-bold text-[#123F46]">
                      {a.patientName || 'Atendimento'}
                    </span>
                    <span className="block truncate text-xs font-medium text-[#5A7679]">
                      {a.sessionType || 'Sessão clínica'}
                    </span>
                  </span>
                  <span className="shrink-0 rounded-lg bg-[#FFF1E5] px-2 py-1 font-mono text-xs font-bold tabular-nums text-[#B84A15]">
                    {a.time}
                  </span>
                </button>
              ))
            ) : (
              <div className="flex h-full min-h-[190px] flex-col items-center justify-center rounded-2xl border-2 border-dashed border-[#FFBF91] bg-[#FFF5EC] px-4 py-6 text-center">
                <span className="grid h-12 w-12 place-items-center rounded-2xl bg-[#FF9848] text-[#123F46] shadow-sm">
                  <CalendarDays className="h-6 w-6" />
                </span>
                <p className="mt-3 text-sm font-bold text-[#123F46]">
                  Nenhum atendimento nos próximos 7 dias
                </p>
                <p className="mt-1 text-xs text-[#6B4A37]">
                  Organize sua semana adicionando uma nova sessão.
                </p>
                <button
                  type="button"
                  onClick={() => onNavigate('schedule')}
                  className="saluve-btn-tactile mt-3.5 rounded-xl bg-[#FF6F61] px-4 py-2 text-xs font-bold text-white cursor-pointer"
                >
                  Agendar atendimento
                </button>
              </div>
            )}
          </div>
        </section>

        {/* Atividades recentes — Identidade Violeta */}
        <section
          data-preview-part="panel"
          className="dashboard-panel flex min-w-0 flex-col overflow-hidden rounded-[1.6rem] bg-white border-2 border-[#D2C2F7] shadow-[0_16px_34px_-22px_rgba(150,112,232,0.34)]"
        >
          <div className="bg-gradient-to-r from-[#5B35B5] to-[#9670E8] px-5 py-4 text-white flex items-center justify-between gap-2">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#E6DCFF]">
                Acompanhamento
              </p>
              <h2 className="mt-0.5 font-display text-xl font-bold text-white">
                Atividades recentes
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('evolutions')}
              className="shrink-0 rounded-xl bg-white px-3 py-1.5 text-xs font-bold text-[#5B35B5] hover:bg-[#F5F1FF] transition-colors whitespace-nowrap cursor-pointer shadow-xs"
            >
              Ver todas
            </button>
          </div>

          <div className="p-4 flex-1 space-y-1.5 bg-gradient-to-b from-[#F8F5FF] to-white">
            {recentFeed.length > 0 ? (
              recentFeed.map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onNavigate(item.target, item.patientId)}
                    className={`flex w-full min-w-0 items-center gap-3 rounded-2xl px-2.5 py-2.5 text-left transition-colors cursor-pointer ${item.rowHover}`}
                  >
                    <span
                      className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl shadow-xs ${item.iconBg}`}
                    >
                      <Icon className="h-5 w-5" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-bold text-[#123F46]">
                        {item.title}
                      </span>
                      <span className="block truncate text-xs font-medium text-[#5A7679]">
                        {item.kind} · {item.subtitle}
                      </span>
                    </span>
                    <ArrowRight className="h-4 w-4 shrink-0 text-[#9670E8]" />
                  </button>
                );
              })
            ) : (
              <div className="flex h-full min-h-[190px] flex-col items-center justify-center rounded-2xl border-2 border-dashed border-[#CBB5F5] bg-[#F4EEFF] px-4 py-6 text-center">
                <span className="grid h-12 w-12 place-items-center rounded-2xl bg-[#9670E8] text-white shadow-sm">
                  <Activity className="h-6 w-6" />
                </span>
                <p className="mt-3 text-sm font-bold text-[#3B2175]">
                  Tudo tranquilo por aqui
                </p>
                <p className="mt-1 text-xs text-[#59448C]">
                  Anamneses, avaliações, evoluções e missões do Play aparecerão aqui.
                </p>
              </div>
            )}
          </div>
        </section>

        {/* Painel Saluve Play com destaque vibrante e os 6 mascotes oficiais */}
        <section
          data-preview-part="play"
          className="dashboard-play relative isolate flex min-h-[360px] min-w-0 flex-col justify-between overflow-hidden rounded-[1.8rem] bg-gradient-to-br from-[#FF6F61] via-[#FF9848] to-[#FFD34E] text-[#123F46] shadow-[0_22px_48px_-20px_rgba(255,111,97,0.58)] md:col-span-2 xl:col-span-1"
        >
          <img
            src={saluveIslandMap}
            alt="Ilha de descobertas Saluve Play"
            referrerPolicy="no-referrer"
            className="absolute inset-0 h-full w-full object-cover object-center opacity-32 mix-blend-multiply"
          />
          <div
            className="absolute inset-0 bg-gradient-to-b from-[#FF6F61]/80 via-[#FF9848]/58 to-[#123F46]/82"
            aria-hidden="true"
          />
          <div
            className="pointer-events-none absolute -right-10 -top-10 h-36 w-36 rounded-full bg-[#FFD34E]/55 blur-xl"
            aria-hidden="true"
          />

          <div className="relative z-10 flex items-start justify-between gap-3 p-5 pb-3">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#FFF3BF]">
                Mundo de descobertas
              </p>
              <h2 className="mt-0.5 font-display text-2xl font-bold tracking-tight text-white drop-shadow-xs">
                Saluve Play
              </h2>
              <p className="mt-1 text-xs font-semibold text-white/92">
                6 mascotes oficiais · {pets.length} companheiro(s) · {missionLogs.length} missões
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('saluve_play')}
              className="saluve-btn-tactile shrink-0 min-h-[40px] inline-flex items-center gap-1.5 rounded-xl bg-[#123F46] hover:bg-[#0C2D33] px-3.5 py-2 text-xs font-bold text-[#FFD34E] whitespace-nowrap cursor-pointer"
            >
              Abrir Play
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="relative z-10 mx-4 grid grid-cols-3 gap-2.5 rounded-2xl bg-white/92 p-3 shadow-lg sm:grid-cols-6 xl:grid-cols-3">
            {OFFICIAL_MASCOTS.map((mascot) => (
              <button
                key={mascot.file}
                type="button"
                onClick={() => onNavigate('saluve_play')}
                title={mascot.name}
                className="group flex min-w-0 flex-col items-center rounded-xl bg-[#F3F6F4] hover:bg-white p-1.5 transition-all hover:-translate-y-1 hover:shadow-md cursor-pointer"
                style={{ borderBottom: `3px solid ${mascot.ring}` }}
              >
                <img
                  src={`/assets/mascots/${mascot.file}`}
                  alt={mascot.name}
                  referrerPolicy="no-referrer"
                  className="h-14 w-14 object-contain drop-shadow-[0_6px_8px_rgba(18,63,70,0.22)] transition-transform duration-200 group-hover:scale-108"
                />
                <span className="mt-1 truncate max-w-full text-[11px] font-bold text-[#123F46]">
                  {mascot.short}
                </span>
              </button>
            ))}
          </div>

          <div className="relative z-10 m-4 mt-3 flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-[#123F46]/90 border border-white/20 px-4 py-3 backdrop-blur-xs">
            <span className="text-xs font-semibold text-white">
              Ambiente lúdico seguro para a criança.
            </span>
            <button
              type="button"
              onClick={onOpenProtectedPlay}
              className="saluve-btn-tactile inline-flex items-center gap-1.5 rounded-xl bg-[#FFD34E] hover:bg-[#ffdc6a] px-3.5 py-2 text-xs font-bold text-[#123F46] whitespace-nowrap cursor-pointer"
            >
              <Lock className="h-3.5 w-3.5" />
              Modo protegido
            </button>
          </div>
        </section>
      </section>

      {/* Evolução / Indicadores (Gráfico + Panorama dos Pacientes) & Acessos Rápidos Coloridos */}
      <section className="grid grid-cols-1 items-stretch gap-5 xl:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <section
          data-preview-part="panel"
          className="dashboard-panel flex min-w-0 flex-col overflow-hidden rounded-[1.6rem] bg-white border-2 border-[#A7DDD7] shadow-[0_16px_34px_-22px_rgba(18,63,70,0.28)]"
        >
          <div className="bg-gradient-to-r from-[#123F46] via-[#155B52] to-[#21B8A8] px-5 py-4 text-white flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#B6F5EA]">
                Evolução e indicadores
              </p>
              <h2 className="mt-0.5 font-display text-xl font-bold text-white">
                Registros clínicos nos últimos 6 meses
              </h2>
            </div>
            <div className="flex flex-wrap items-center gap-3 text-xs font-bold tabular-nums text-white/95">
              <span>{patients.length} pacientes</span>
              <span className="text-[#FFD34E]" aria-hidden="true">•</span>
              <span>{completedAnamneses} anamneses</span>
              <span className="text-[#FFD34E]" aria-hidden="true">•</span>
              <span className="rounded-lg bg-[#FFD34E] px-2.5 py-1 text-[#123F46]">
                {receivedLabel} recebidos
              </span>
            </div>
          </div>

          <div className="p-5 sm:p-6 flex-1 flex flex-col">
            <div className="h-[220px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData} margin={{ top: 10, right: 12, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="saluveVividArea" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#21B8A8" stopOpacity={0.42} />
                      <stop offset="55%" stopColor="#55C5E8" stopOpacity={0.18} />
                      <stop offset="95%" stopColor="#3978F6" stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#DCE8E6" vertical={false} />
                  <XAxis
                    dataKey="month"
                    tick={{ fill: '#123F46', fontSize: 12, fontWeight: 600 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    allowDecimals={false}
                    tick={{ fill: '#5A7679', fontSize: 11, fontWeight: 600 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#123F46',
                      border: '2px solid #21B8A8',
                      borderRadius: 14,
                      fontSize: 12,
                      color: '#FFFFFF',
                      fontWeight: 600,
                      boxShadow: '0 14px 30px -12px rgba(18,63,70,0.45)',
                    }}
                    itemStyle={{ color: '#FFD34E' }}
                    labelStyle={{ color: '#FFFFFF', marginBottom: 4 }}
                    formatter={(value) => [value, 'Registros']}
                  />
                  <Area
                    type="monotone"
                    dataKey="total"
                    name="Registros"
                    stroke="#21B8A8"
                    strokeWidth={3.5}
                    fill="url(#saluveVividArea)"
                    dot={{ r: 5, fill: '#FFD34E', stroke: '#123F46', strokeWidth: 2.5 }}
                    activeDot={{ r: 7, fill: '#FF6F61', stroke: '#FFFFFF', strokeWidth: 2.5 }}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>

            {recentPatients.length > 0 && (
              <div className="mt-5 pt-4 border-t border-[#DAE8E5]">
                <div className="flex items-center justify-between gap-2 mb-3">
                  <p className="text-xs font-bold uppercase tracking-wide text-[#123F46]">
                    Panorama dos pacientes
                  </p>
                  <button
                    type="button"
                    onClick={() => onNavigate('patients')}
                    className="text-xs font-bold text-[#3978F6] hover:underline cursor-pointer"
                  >
                    Abrir todos →
                  </button>
                </div>
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  {recentPatients.map((pat, idx) => (
                    <button
                      key={pat.id}
                      type="button"
                      onClick={() => onNavigate('patients', pat.id)}
                      className="flex items-center gap-3 rounded-2xl bg-[#F3F6F4] border border-[#D4DFDC] px-3 py-2.5 text-left transition-all hover:-translate-y-0.5 hover:bg-white hover:border-[#3978F6] hover:shadow-sm cursor-pointer"
                    >
                      <span
                        className={`grid h-9 w-9 shrink-0 place-items-center rounded-xl font-display text-xs font-bold shadow-xs ${patientInitialColors[idx % patientInitialColors.length]}`}
                      >
                        {pat.name.slice(0, 2).toUpperCase()}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-xs font-bold text-[#123F46]">
                          {pat.name}
                        </span>
                        <span className="block truncate text-[11px] font-medium text-[#5A7679]">
                          {pat.status === 'active'
                            ? 'Em acompanhamento'
                            : pat.status === 'paused'
                              ? 'Em pausa'
                              : 'Alta'}
                          {pat.schoolStage ? ` · ${pat.schoolStage}` : ''}
                        </span>
                      </span>
                      <ArrowRight className="h-4 w-4 shrink-0 text-[#3978F6]" />
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </section>

        {/* Acessos rápidos — cada atalho com cor vibrante distinta */}
        <section
          data-preview-part="panel"
          className="dashboard-panel flex min-w-0 flex-col rounded-[1.6rem] bg-white border-2 border-[#D2DFDC] p-5 sm:p-6 shadow-[0_16px_34px_-22px_rgba(18,63,70,0.26)]"
        >
          <div className="pb-4 border-b border-[#E3ECE9]">
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#3978F6]">
              Atalhos do consultório
            </p>
            <h2 className="mt-0.5 font-display text-xl font-bold text-[#123F46]">
              Acesso rápido
            </h2>
            <p className="mt-1 text-xs font-medium text-[#5A7679]">
              Acesso direto com um clique às rotinas mais usadas no atendimento diário.
            </p>
          </div>

          <div className="mt-4 grid flex-1 grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-2">
            {quickAccess.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.label}
                  type="button"
                  onClick={item.action}
                  className={`group flex min-h-[104px] flex-col justify-between rounded-2xl p-4 text-left transition-all duration-200 hover:-translate-y-1 cursor-pointer ${item.card}`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className={`grid h-9 w-9 place-items-center rounded-xl ${item.iconBg}`}>
                      <Icon className="h-5 w-5" />
                    </span>
                    <ArrowRight className="h-4 w-4 opacity-80 transition-transform group-hover:translate-x-0.5" />
                  </div>
                  <div className="mt-3">
                    <span className="block text-sm font-bold leading-snug">
                      {item.label}
                    </span>
                    <span className={`block text-[11px] font-medium mt-0.5 ${item.descColor}`}>
                      {item.desc}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      </section>

      <footer className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-[#123F46] px-5 py-3.5 text-xs font-medium text-[#CBE7E8]">
        <span>Saluve · Psicopedagogia clínica, ABA &amp; desenvolvimento infantil</span>
        <button
          type="button"
          onClick={() => onNavigate('library')}
          className="inline-flex items-center gap-1.5 font-bold text-[#FFD34E] hover:underline cursor-pointer"
        >
          <BookOpen className="h-3.5 w-3.5" />
          Biblioteca técnica
        </button>
      </footer>
    </main>
  );
}
