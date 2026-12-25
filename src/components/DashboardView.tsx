import {
  Activity,
  ArrowUpRight,
  BookOpen,
  Calendar,
  ClipboardList,
  Compass,
  FileCheck2,
  FileText,
  Layers,
  Lock,
  Plus,
  Sparkles,
  Target,
  TrendingUp,
  Users,
  Wallet,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { SaluveLogo } from './SaluveLogo';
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
  LibraryItem,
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
  libraryItems?: LibraryItem[];
  onOpenProtectedPlay: () => void;
  onNavigate: (module: NavModule, patientId?: string) => void;
}

const AVATAR_TONES = [
  'from-[#0B74B8] to-[#34A8E8]',
  'from-[#1F8A5B] to-[#3CC281]',
  'from-[#DC6819] to-[#F79A4A]',
  'from-[#D99400] to-[#F7C636]',
];

export function DashboardView({
  userName,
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
  const firstName = userName.split(' ')[0] || 'Profissional';
  const hour = new Date().getHours();
  const greeting =
    hour < 12 ? 'Bom dia' : hour < 18 ? 'Boa tarde' : 'Boa noite';

  const activePatients = patients.filter((p) => p.status === 'active').length;
  const completedAnamneses = anamneses.filter((a) => a.status === 'completed').length;
  const abaTrials = abaSessions.reduce((sum, session) => sum + session.trialsTotal, 0);
  const abaIndependent = abaSessions.reduce((sum, session) => sum + session.independentCount, 0);
  const abaIndependence = abaTrials > 0 ? Math.round((abaIndependent / abaTrials) * 100) : 0;
  const receivedTotal = financialEntries
    .filter((entry) => entry.type === 'income' && entry.status === 'paid')
    .reduce((sum, entry) => sum + entry.amount, 0);
  const receivedLabel = new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
    maximumFractionDigits: 0,
  }).format(receivedTotal);

  const todayStr = new Date().toISOString().slice(0, 10);
  const upcomingAppointments = appointments
    .filter((a) => a.status !== 'cancelled' && a.date >= todayStr)
    .sort((a, b) => `${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`))
    .slice(0, 5);

  const chartData = [
    { name: 'Anamnese', total: anamneses.length, color: '#1F8A5B' },
    { name: 'Avaliação', total: evaluations.length, color: '#E5A500' },
    { name: 'Intervenção', total: interventions.length, color: '#37B46E' },
    { name: 'ABA', total: abaPrograms.length + abaSessions.length, color: '#0B74B8' },
    { name: 'Rastreio', total: screenings.length, color: '#DC6819' },
    { name: 'Missões', total: missionLogs.length, color: '#FF8C3B' },
  ];

  const recentFeed = [
    ...missionLogs.map((m) => ({
      id: `m_${m.id}`,
      ts: m.createdAt?.toMillis() || 0,
      kind: 'Saluve Play',
      color: '#DC6819',
      bg: 'bg-[#FFF0E4]',
      icon: Compass,
      title: m.missionTitle,
      subtitle: `${patients.find((p) => p.id === m.patientId)?.name || 'Paciente'} · ${m.correctCount}/${m.attempts} acertos`,
      target: 'saluve_play' as NavModule,
      patientId: m.patientId,
    })),
    ...evaluations.map((e) => ({
      id: `e_${e.id}`,
      ts: e.updatedAt?.toMillis() || e.createdAt?.toMillis() || 0,
      kind: 'Avaliação',
      color: '#C98500',
      bg: 'bg-[#FFF5D6]',
      icon: Layers,
      title: e.title,
      subtitle: `${patients.find((p) => p.id === e.patientId)?.name || 'Paciente'} · ${e.area}`,
      target: 'evaluations' as NavModule,
      patientId: e.patientId,
    })),
    ...evolutions.map((ev) => ({
      id: `ev_${ev.id}`,
      ts: ev.updatedAt?.toMillis() || ev.createdAt?.toMillis() || 0,
      kind: ev.type === 'report' ? 'Parecer' : 'Evolução',
      color: '#0E7A9D',
      bg: 'bg-[#E4F4F9]',
      icon: FileText,
      title: ev.title,
      subtitle: `${patients.find((p) => p.id === ev.patientId)?.name || 'Paciente'} · ${ev.date.split('-').reverse().join('/')}`,
      target: 'evolutions' as NavModule,
      patientId: ev.patientId,
    })),
  ]
    .sort((a, b) => b.ts - a.ts)
    .slice(0, 5);

  return (
    <div className="space-y-5">
      {/* Compact Joyful Greeting Ribbon (NOT a giant white card) */}
      <section className="flex flex-col md:flex-row md:items-center justify-between gap-4 px-1">
        <div className="flex items-center gap-3.5 min-w-0">
          <div className="hidden sm:block shrink-0">
            <SaluveLogo size="sm" />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-semibold text-[#0B74B8] capitalize">
              {new Date().toLocaleDateString('pt-BR', {
                weekday: 'long',
                day: '2-digit',
                month: 'long',
              })}
            </p>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#152836] leading-tight truncate">
              {greeting}, {firstName}!
            </h1>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            onClick={() => onNavigate('patients')}
            className="saluve-btn-tactile inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#0B74B8] text-white text-xs font-bold whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            Novo paciente
          </button>
          <button
            onClick={() => onNavigate('anamnesis')}
            className="saluve-btn-tactile inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#1F8A5B] text-white text-xs font-bold whitespace-nowrap"
          >
            <ClipboardList className="w-3.5 h-3.5" />
            Anamnese
          </button>
          <button
            onClick={() => onNavigate('reports_generator')}
            className="saluve-btn-tactile inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#E5A500] text-[#152836] text-xs font-bold whitespace-nowrap"
          >
            <FileCheck2 className="w-3.5 h-3.5" />
            Parecer
          </button>
        </div>
      </section>

      {/* Bento Hero Row: Color KPI Tiles + Highlighted Island World */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        {/* 2x2 Expressive Color Indicator Grid */}
        <div className="lg:col-span-6 grid grid-cols-2 gap-3.5">
          <button
            onClick={() => onNavigate('patients')}
            className="group relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#0B74B8] to-[#27A0E3] p-5 text-left text-white shadow-[0_5px_0_rgba(11,116,184,0.22),0_14px_28px_-14px_rgba(11,116,184,0.45)] transition-transform hover:-translate-y-0.5"
          >
            <div className="pointer-events-none absolute -right-5 -bottom-6 w-24 h-24 rounded-full bg-white/15" />
            <div className="flex items-center justify-between">
              <span className="w-10 h-10 rounded-2xl bg-white/22 flex items-center justify-center">
                <Users className="w-5 h-5" />
              </span>
              <ArrowUpRight className="w-4 h-4 opacity-75 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
            </div>
            <p className="font-display text-3xl sm:text-4xl font-bold tabular-nums mt-4">
              {activePatients}
            </p>
            <p className="text-xs font-semibold text-white/90 mt-0.5">Pacientes ativos</p>
            <p className="text-[11px] text-white/75 tabular-nums">{patients.length} no total</p>
          </button>

          <button
            onClick={() => onNavigate('interventions')}
            className="group relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#198253] to-[#39B878] p-5 text-left text-white shadow-[0_5px_0_rgba(25,130,83,0.22),0_14px_28px_-14px_rgba(25,130,83,0.45)] transition-transform hover:-translate-y-0.5"
          >
            <div className="pointer-events-none absolute -right-5 -bottom-6 w-24 h-24 rounded-full bg-white/15" />
            <div className="flex items-center justify-between">
              <span className="w-10 h-10 rounded-2xl bg-white/22 flex items-center justify-center">
                <ClipboardList className="w-5 h-5" />
              </span>
              <ArrowUpRight className="w-4 h-4 opacity-75 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
            </div>
            <p className="font-display text-3xl sm:text-4xl font-bold tabular-nums mt-4">
              {anamneses.length}
            </p>
            <p className="text-xs font-semibold text-white/90 mt-0.5">Anamneses (16 etapas)</p>
            <p className="text-[11px] text-white/80 tabular-nums">
              {completedAnamneses} concluída(s)
            </p>
          </button>

          <button
            onClick={() => onNavigate('evaluations')}
            className="group relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#F6BD21] to-[#E5A500] p-5 text-left text-[#152836] shadow-[0_5px_0_rgba(201,133,0,0.26),0_14px_28px_-14px_rgba(229,165,0,0.45)] transition-transform hover:-translate-y-0.5"
          >
            <div className="pointer-events-none absolute -right-5 -bottom-6 w-24 h-24 rounded-full bg-white/30" />
            <div className="flex items-center justify-between">
              <span className="w-10 h-10 rounded-2xl bg-white/40 flex items-center justify-center">
                <TrendingUp className="w-5 h-5" />
              </span>
              <ArrowUpRight className="w-4 h-4 opacity-70 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
            </div>
            <p className="font-display text-3xl sm:text-4xl font-bold tabular-nums mt-4">
              {abaIndependence}%
            </p>
            <p className="text-xs font-bold mt-0.5">Independência ABA</p>
            <p className="text-[11px] text-[#152836]/75 tabular-nums">
              {abaIndependent}/{abaTrials} tentativas independentes
            </p>
          </button>

          <button
            onClick={() => onNavigate('reports_generator')}
            className="group relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#DC6819] to-[#F5923E] p-5 text-left text-white shadow-[0_5px_0_rgba(196,85,14,0.24),0_14px_28px_-14px_rgba(220,104,25,0.45)] transition-transform hover:-translate-y-0.5"
          >
            <div className="pointer-events-none absolute -right-5 -bottom-6 w-24 h-24 rounded-full bg-white/18" />
            <div className="flex items-center justify-between">
              <span className="w-10 h-10 rounded-2xl bg-white/22 flex items-center justify-center">
                <Wallet className="w-5 h-5" />
              </span>
              <ArrowUpRight className="w-4 h-4 opacity-75 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
            </div>
            <p className="font-display text-3xl sm:text-4xl font-bold tabular-nums mt-4">
              {receivedLabel}
            </p>
            <p className="text-xs font-semibold text-white/95 mt-0.5">Recebido</p>
            <p className="text-[11px] text-white/80 tabular-nums">
              Entradas pagas no financeiro
            </p>
          </button>
        </div>

        {/* Highlighted Saluve Play Island Portal */}
        <button
          onClick={() => onNavigate('saluve_play')}
          className="lg:col-span-6 group relative rounded-[1.85rem] overflow-hidden border-2 border-white text-left min-h-[250px] flex flex-col justify-between p-6 sm:p-7 shadow-[0_6px_0_rgba(11,116,184,0.12),0_20px_38px_-18px_rgba(11,116,184,0.4)]"
        >
          <img
            src={saluveIslandMap}
            alt="Ilha interativa Saluve Play"
            referrerPolicy="no-referrer"
            className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#0D334E]/90 via-[#0D334E]/30 to-transparent" />

          <div className="relative flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-white/92 text-[#DC6819] text-xs font-bold shadow-sm">
              <Sparkles className="w-3.5 h-3.5" />
              Ilha Interativa
            </span>
            <span className="px-3 py-1 rounded-xl bg-[#0D334E]/65 backdrop-blur-sm text-white text-xs font-semibold tabular-nums">
              {pets.length} companheiro(s) · {missionLogs.length} missões
            </span>
          </div>

          <div className="relative mt-auto pt-12">
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-white flex items-center gap-2 drop-shadow-sm">
              Explorar o Saluve Play
              <ArrowUpRight className="w-6 h-6 transition-transform group-hover:translate-x-1 group-hover:-translate-y-1" />
            </h2>
            <p className="text-sm text-white/90 mt-1 max-w-md">
              10 missões interativas conectadas ao plano de intervenção, companheiro virtual e
              recompensas alimentares persistentes.
            </p>
          </div>
        </button>
        <button
          type="button"
          onClick={onOpenProtectedPlay}
          className="lg:col-span-6 inline-flex items-center justify-center gap-2 rounded-2xl border border-[#F2D8B9] bg-[#FFF8EB] px-4 py-3 text-xs font-bold text-[#9A4D18] hover:bg-[#FFF1D9] transition-colors"
        >
          <Lock className="w-4 h-4" />
          Abrir em modo criança protegido
        </button>
      </div>

      {/* Expressive Module Launch Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 xl:grid-cols-8 gap-2.5">
        {[
          { id: 'patients' as NavModule, label: 'Pacientes', icon: Users, bg: 'bg-[#EAF5FD]', color: '#0B74B8' },
          { id: 'anamnesis' as NavModule, label: 'Anamnese', icon: ClipboardList, bg: 'bg-[#E6F6EE]', color: '#1F8A5B' },
          { id: 'evaluations' as NavModule, label: 'Avaliação', icon: Layers, bg: 'bg-[#FFF5D6]', color: '#C98500' },
          { id: 'interventions' as NavModule, label: 'Intervenção', icon: Target, bg: 'bg-[#E6F6EE]', color: '#1F8A5B' },
          { id: 'aba' as NavModule, label: 'Módulo ABA', icon: TrendingUp, bg: 'bg-[#EAF5FD]', color: '#0B74B8' },
          { id: 'screenings' as NavModule, label: 'Rastreio', icon: Activity, bg: 'bg-[#FFF0E4]', color: '#DC6819' },
          { id: 'finance' as NavModule, label: 'Financeiro', icon: Wallet, bg: 'bg-[#E6F6EE]', color: '#1F8A5B' },
          { id: 'library' as NavModule, label: 'Biblioteca', icon: BookOpen, bg: 'bg-[#FFF5D6]', color: '#C98500' },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              onClick={() => onNavigate(item.id)}
              className="saluve-card saluve-card-interactive rounded-2xl px-3 py-3.5 flex flex-col items-center justify-center gap-2 text-center"
            >
              <span
                className={`w-10 h-10 rounded-xl flex items-center justify-center ${item.bg}`}
                style={{ color: item.color }}
              >
                <Icon className="w-5 h-5" />
              </span>
              <span className="font-display text-xs font-bold text-[#152836] leading-tight">
                {item.label}
              </span>
            </button>
          );
        })}
      </div>

      {/* Main Asymmetric Analytical & Care Row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        {/* Interactive Chart */}
        <div className="lg:col-span-7 saluve-card rounded-3xl p-5 sm:p-6 flex flex-col">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <div>
              <h3 className="font-display text-lg font-bold text-[#152836]">
                Panorama do ecossistema
              </h3>
              <p className="text-xs text-[#506575]">
                Distribuição real de registros clínicos, sessões ABA e missões da ilha.
              </p>
            </div>
            <span className="px-3 py-1 rounded-xl bg-[#EAF5FD] text-[#0B74B8] text-xs font-bold tabular-nums">
              {anamneses.length + evaluations.length + interventions.length + abaPrograms.length + abaSessions.length + screenings.length + missionLogs.length} registros
            </span>
          </div>
          <div className="h-[230px] w-full flex-1">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={chartData}
                layout="vertical"
                margin={{ top: 4, right: 12, left: 0, bottom: 4 }}
                barCategoryGap={8}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#E2ECF4" horizontal={false} />
                <XAxis type="number" allowDecimals={false} hide />
                <YAxis
                  type="category"
                  dataKey="name"
                  width={82}
                  tick={{ fill: '#506575', fontSize: 10, fontWeight: 600 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  cursor={{ fill: '#EFF6FC', radius: 10 }}
                  contentStyle={{
                    borderRadius: 14,
                    border: '1.5px solid #D4E4F0',
                    fontSize: 12,
                    fontWeight: 600,
                  }}
                />
                <Bar dataKey="total" radius={[0, 9, 9, 0]} maxBarSize={20}>
                  {chartData.map((entry, idx) => (
                    <Cell key={idx} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Visual Schedule Timeline */}
        <div className="lg:col-span-5 saluve-card rounded-3xl p-5 sm:p-6 flex flex-col">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2.5">
              <span className="w-9 h-9 rounded-xl bg-[#EAF5FD] text-[#0B74B8] flex items-center justify-center">
                <Calendar className="w-4 h-4" />
              </span>
              <h3 className="font-display text-lg font-bold text-[#152836]">Agenda próxima</h3>
            </div>
            <button
              onClick={() => onNavigate('schedule')}
              className="text-xs font-bold text-[#0B74B8] hover:underline"
            >
              Ver agenda
            </button>
          </div>

          {upcomingAppointments.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center text-center py-8 rounded-2xl bg-[#F2F8FD] border border-dashed border-[#C7E0F3]">
              <Calendar className="w-7 h-7 text-[#0B74B8]/60 mb-2" />
              <p className="text-sm font-medium text-[#506575]">Nenhum atendimento próximo.</p>
              <button
                onClick={() => onNavigate('schedule')}
                className="mt-3 px-4 py-1.5 rounded-xl bg-[#0B74B8] text-white text-xs font-bold"
              >
                Agendar sessão
              </button>
            </div>
          ) : (
            <div className="space-y-2.5">
              {upcomingAppointments.map((apt) => {
                const [, m, d] = apt.date.split('-');
                return (
                  <div
                    key={apt.id}
                    className="flex items-center gap-3 p-3 rounded-2xl bg-[#F5F9FD] border border-[#DFECF6]"
                  >
                    <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-[#0B74B8] to-[#2AA2E6] text-white flex flex-col items-center justify-center shrink-0 tabular-nums">
                      <span className="font-display text-base font-bold leading-none">{d}</span>
                      <span className="text-[10px] font-semibold opacity-90">/{m}</span>
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-bold text-[#152836] truncate">{apt.patientName}</p>
                      <p className="text-xs text-[#506575] truncate">
                        {apt.sessionType} · {apt.durationMin} min
                      </p>
                    </div>
                    <span className="px-2.5 py-1 rounded-lg bg-white border border-[#DCE8F2] text-xs font-bold text-[#0B74B8] tabular-nums shrink-0">
                      {apt.time}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Bottom Row: Patients Spotlight + Activity Stream */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-6 saluve-card rounded-3xl p-5 sm:p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2.5">
              <span className="w-9 h-9 rounded-xl bg-[#E6F6EE] text-[#1F8A5B] flex items-center justify-center">
                <Users className="w-4 h-4" />
              </span>
              <h3 className="font-display text-lg font-bold text-[#152836]">
                Acompanhamento de pacientes
              </h3>
            </div>
            <button
              onClick={() => onNavigate('patients')}
              className="text-xs font-bold text-[#1F8A5B] hover:underline"
            >
              Ver todos
            </button>
          </div>

          {patients.length === 0 ? (
            <div className="py-8 text-center rounded-2xl bg-[#F0FAF5] border border-dashed border-[#BEE5D0]">
              <p className="text-sm font-medium text-[#506575]">
                Cadastre seu primeiro paciente para iniciar os prontuários.
              </p>
              <button
                onClick={() => onNavigate('patients')}
                className="mt-3 px-4 py-2 rounded-xl bg-[#1F8A5B] text-white text-xs font-bold"
              >
                Cadastrar paciente
              </button>
            </div>
          ) : (
            <div className="space-y-2.5">
              {patients.slice(0, 5).map((p, idx) => {
                const pInts = interventions.filter((i) => i.patientId === p.id);
                const avgPct =
                  pInts.length > 0
                    ? Math.round(pInts.reduce((s, i) => s + i.progress, 0) / pInts.length)
                    : 0;
                const pHasPet = pets.some((pt) => pt.patientId === p.id);
                const tone = AVATAR_TONES[idx % AVATAR_TONES.length];
                return (
                  <button
                    key={p.id}
                    onClick={() => onNavigate('patients', p.id)}
                    className="w-full p-3 rounded-2xl bg-[#F6FAFD] border border-[#E1ECF5] hover:border-[#0B74B8]/40 hover:bg-[#EEF6FC] transition-all flex items-center gap-3 text-left"
                  >
                    <div
                      className={`w-10 h-10 rounded-xl bg-gradient-to-br ${tone} text-white font-display font-bold text-sm flex items-center justify-center shrink-0`}
                    >
                      {p.name.slice(0, 2).toUpperCase()}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-bold text-[#152836] truncate">{p.name}</p>
                      <p className="text-xs text-[#506575] truncate">
                        {p.schoolStage || 'Etapa não informada'}
                        {pHasPet ? ' · Saluve Play ativo' : ''}
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      {pInts.length > 0 ? (
                        <div className="flex items-center gap-2">
                          <div className="w-14 h-2 rounded-full bg-[#DCE8F2] overflow-hidden hidden sm:block">
                            <div
                              className="h-full rounded-full bg-[#1F8A5B]"
                              style={{ width: `${avgPct}%` }}
                            />
                          </div>
                          <span className="text-xs font-bold text-[#1F8A5B] tabular-nums">
                            {avgPct}%
                          </span>
                        </div>
                      ) : (
                        <span className="text-xs font-bold text-[#0B74B8]">Abrir</span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <div className="lg:col-span-6 saluve-card rounded-3xl p-5 sm:p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2.5">
              <span className="w-9 h-9 rounded-xl bg-[#FFF0E4] text-[#DC6819] flex items-center justify-center">
                <Sparkles className="w-4 h-4" />
              </span>
              <h3 className="font-display text-lg font-bold text-[#152836]">
                Atividades, avaliações e evoluções
              </h3>
            </div>
          </div>

          {recentFeed.length === 0 ? (
            <div className="py-8 text-center rounded-2xl bg-[#FFF7EF] border border-dashed border-[#F3D3B6]">
              <Compass className="w-7 h-7 text-[#DC6819]/60 mx-auto mb-2" />
              <p className="text-sm font-medium text-[#506575]">
                Missões do Saluve Play, avaliações e evoluções aparecerão aqui automaticamente.
              </p>
            </div>
          ) : (
            <div className="space-y-2.5">
              {recentFeed.map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.id}
                    onClick={() => onNavigate(item.target, item.patientId)}
                    className="w-full p-3 rounded-2xl bg-[#FBFDFE] border border-[#E1ECF5] hover:border-[#DC6819]/35 transition-colors flex items-center gap-3 text-left"
                  >
                    <span
                      className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${item.bg}`}
                      style={{ color: item.color }}
                    >
                      <Icon className="w-4 h-4" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-bold" style={{ color: item.color }}>
                        {item.kind}
                      </p>
                      <p className="text-sm font-bold text-[#152836] truncate">{item.title}</p>
                      <p className="text-xs text-[#506575] truncate">{item.subtitle}</p>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
