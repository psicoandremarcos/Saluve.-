import { useMemo } from 'react';
import {
  Activity,
  ArrowUpRight,
  BookOpen,
  Calendar,
  ChevronRight,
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
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { getSpeciesLabel } from '../lib/missionsCatalog';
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
  abaSessions: AbaSession[];
  pets: SaluvePet[];
  missionLogs: MissionLog[];
  screenings: Screening[];
  evolutions: Evolution[];
  appointments: Appointment[];
  financialEntries: FinancialEntry[];
  libraryItems: LibraryItem[];
  onOpenProtectedPlay: () => void;
  onNavigate: (module: NavModule, patientId?: string) => void;
}

const SPECIES_ART: Record<SaluvePet['species'], string> = {
  fox: '/assets/mascots/raposa_exploradora.png',
  rabbit: '/assets/mascots/coelho_saltitante.png',
  turtle: '/assets/mascots/tartaruga_guardia.png',
  bird: '/assets/mascots/bem_te_vi.png',
  capybara: '/assets/mascots/capivara_acolhedora.png',
  hedgehog: '/assets/mascots/ourico_atento.png',
};

function getGreeting(): string {
  const h = new Date().getHours();
  if (h < 12) return 'Bom dia';
  if (h < 18) return 'Boa tarde';
  return 'Boa noite';
}

export function DashboardView({
  userName,
  specialty,
  patients,
  anamneses,
  evaluations,
  interventions,
  abaPrograms,
  abaSessions,
  pets,
  missionLogs,
  screenings,
  evolutions,
  appointments,
  financialEntries,
  libraryItems,
  onOpenProtectedPlay,
  onNavigate,
}: DashboardProps) {
  const firstName = userName.split(' ')[0] || 'Profissional';
  const todayStr = new Date().toISOString().slice(0, 10);
  const todayDisplay = new Date().toLocaleDateString('pt-BR', {
    weekday: 'long',
    day: '2-digit',
    month: 'long',
  });

  const activePatients = patients.filter((p) => p.status === 'active').length;
  const activeInterventions = interventions.filter((i) => i.status === 'active').length;
  const upcomingAppointments = [...appointments]
    .filter((a) => a.status !== 'cancelled' && a.date >= todayStr)
    .sort((a, b) => `${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`));
  const todayCount = upcomingAppointments.filter((a) => a.date === todayStr).length;

  const monthlyIncomePaid = financialEntries
    .filter((f) => f.type === 'income' && f.status === 'paid')
    .reduce((sum, f) => sum + f.amount, 0);

  const avgAbaIndep = useMemo(() => {
    const valid = abaSessions.filter((s) => s.trialsTotal > 0);
    if (valid.length === 0) return null;
    const totalTrials = valid.reduce((s, x) => s + x.trialsTotal, 0);
    const totalIndep = valid.reduce((s, x) => s + x.independentCount, 0);
    return totalTrials > 0 ? Math.round((totalIndep / totalTrials) * 100) : null;
  }, [abaSessions]);

  const clinicalActivityData = useMemo(
    () => [
      { modulo: 'Anamneses', registros: anamneses.length },
      { modulo: 'Avaliações', registros: evaluations.length },
      { modulo: 'Metas', registros: interventions.length },
      { modulo: 'Sessões ABA', registros: abaSessions.length },
      { modulo: 'Rastreios', registros: screenings.length },
      { modulo: 'Evoluções', registros: evolutions.length },
      { modulo: 'Missões Play', registros: missionLogs.length },
    ],
    [
      anamneses.length,
      evaluations.length,
      interventions.length,
      abaSessions.length,
      screenings.length,
      evolutions.length,
      missionLogs.length,
    ]
  );

  const featuredPet = pets[0] || null;
  const featuredPetPatient = featuredPet
    ? patients.find((p) => p.id === featuredPet.patientId)
    : null;
  const featuredArt = featuredPet
    ? SPECIES_ART[featuredPet.species]
    : '/assets/mascots/raposa_exploradora.png';

  const recentPatients = [...patients]
    .sort((a, b) => (b.updatedAt?.toMillis() || 0) - (a.updatedAt?.toMillis() || 0))
    .slice(0, 5);

  return (
    <div className="space-y-6 animate-soft-pop">
      {/* Executive Atelier Top Split */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-8 bg-white border border-[#E2E8F0] rounded-2xl p-6 sm:p-7 flex flex-col justify-between gap-6 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
            <div className="space-y-1.5">
              <p className="text-[11px] font-bold uppercase tracking-[0.08em] text-[#0B74B8] capitalize">
                {todayDisplay}
                {specialty ? ` · ${specialty}` : ''}
              </p>
              <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#0F172A] tracking-tight">
                {getGreeting()}, {firstName}
              </h1>
              <p className="text-sm text-[#475569] leading-relaxed max-w-xl">
                {patients.length === 0
                  ? 'Cadastre seu primeiro paciente para iniciar a anamnese estruturada, planos de intervenção e a ilha Saluve Play.'
                  : `Você acompanha ${activePatients} paciente(s) ativo(s), ${activeInterventions} meta(s) de intervenção e ${todayCount} atendimento(s) previsto(s) para hoje.`}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                onClick={() => onNavigate('patients')}
                className="saluve-btn-tactile inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#0F172A] hover:bg-[#1E293B] text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
              >
                <Plus className="w-4 h-4" />
                {patients.length === 0 ? 'Novo paciente' : 'Abrir pacientes'}
              </button>
              <button
                onClick={() => onNavigate('schedule')}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-[#CBD5E1] bg-white hover:bg-[#F8FAFC] text-[#0F172A] text-xs font-semibold cursor-pointer whitespace-nowrap"
              >
                <Calendar className="w-4 h-4 text-[#0B74B8]" />
                Agenda
              </button>
            </div>
          </div>

          {/* Clean hairline clinical strip */}
          <div className="grid grid-cols-2 sm:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-[#E2E8F0] border-t border-[#E2E8F0] pt-4 tabular-nums">
            <button
              onClick={() => onNavigate('patients')}
              className="text-left pr-3 pb-2 sm:pb-0 group cursor-pointer"
            >
              <p className="text-[11px] font-medium text-[#64748B] group-hover:text-[#0B74B8]">
                Pacientes ativos
              </p>
              <p className="font-mono text-2xl font-bold text-[#0F172A] mt-0.5">{activePatients}</p>
            </button>
            <button
              onClick={() => onNavigate('anamnesis')}
              className="text-left sm:px-4 pb-2 sm:pb-0 group cursor-pointer"
            >
              <p className="text-[11px] font-medium text-[#64748B] group-hover:text-[#158055]">
                Anamneses (16 et.)
              </p>
              <p className="font-mono text-2xl font-bold text-[#0F172A] mt-0.5">
                {anamneses.length}
              </p>
            </button>
            <button
              onClick={() => onNavigate('aba')}
              className="text-left sm:px-4 pt-2 sm:pt-0 group cursor-pointer"
            >
              <p className="text-[11px] font-medium text-[#64748B] group-hover:text-[#0B74B8]">
                Independência ABA
              </p>
              <p className="font-mono text-2xl font-bold text-[#158055] mt-0.5">
                {avgAbaIndep !== null ? `${avgAbaIndep}%` : `${abaPrograms.length} prog.`}
              </p>
            </button>
            <button
              onClick={() => onNavigate('finance')}
              className="text-left sm:pl-4 pt-2 sm:pt-0 group cursor-pointer"
            >
              <p className="text-[11px] font-medium text-[#64748B] group-hover:text-[#158055]">
                Recebido
              </p>
              <p className="font-mono text-xl font-bold text-[#0F172A] mt-0.5 truncate">
                {monthlyIncomePaid.toLocaleString('pt-BR', {
                  style: 'currency',
                  currency: 'BRL',
                  maximumFractionDigits: 0,
                })}
              </p>
            </button>
          </div>
        </div>

        {/* Dedicated Saluve Play Companion Card */}
        <div className="lg:col-span-4 rounded-2xl bg-[#FFF8EB] border border-[#FDE2B8] p-6 flex flex-col justify-between gap-4 shadow-[0_1px_2px_rgba(180,83,9,0.05)]">
          <div className="flex items-start justify-between gap-3">
            <div className="space-y-1 min-w-0">
              <p className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#C2410C]">
                <Sparkles className="w-3.5 h-3.5" />
                Saluve Play
              </p>
              <h2 className="font-display text-xl font-bold text-[#0F172A] leading-snug">
                {featuredPet ? featuredPet.name : 'Ilha dos Mascotes'}
              </h2>
              <p className="text-xs text-[#78350F] leading-relaxed">
                {featuredPet
                  ? `${getSpeciesLabel(featuredPet.species)} · ${
                      featuredPetPatient?.name || 'Paciente'
                    } · ${featuredPet.missionsCompleted} missão(ões)`
                  : 'Seis mascotes animados com jogos educativos integrados ao plano clínico.'}
              </p>
            </div>
            <img
              src={featuredArt}
              alt={featuredPet?.name || 'Mascote do Saluve Play'}
              className="w-20 h-20 object-contain shrink-0 drop-shadow-sm"
            />
          </div>

          <div className="space-y-2 pt-1">
            <button
              onClick={() => onNavigate('saluve_play', featuredPet?.patientId)}
              className="saluve-play-btn w-full min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#EA580C] hover:bg-[#DC4E09] text-white text-xs font-bold cursor-pointer"
            >
              <Compass className="w-4 h-4" />
              Entrar no Saluve Play
            </button>
            <button
              onClick={onOpenProtectedPlay}
              className="w-full min-h-[40px] inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-white/90 hover:bg-white border border-[#FCD39D] text-[#9A3412] text-xs font-semibold cursor-pointer transition-colors"
            >
              <Lock className="w-3.5 h-3.5" />
              Abrir em modo criança protegido
            </button>
          </div>
        </div>
      </section>

      {/* Main Analytics + Schedule Grid */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left 8 Columns: Clinical Volume Chart + Active Patients */}
        <div className="lg:col-span-8 space-y-6">
          <div className="bg-white border border-[#E2E8F0] rounded-2xl p-6 space-y-4 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#F1F5F9] pb-3.5">
              <div>
                <h2 className="font-heading text-base font-bold text-[#0F172A]">
                  Panorama dos prontuários e atividades
                </h2>
                <p className="text-xs text-[#64748B] mt-0.5">
                  Distribuição real de registros salvos entre clínica, ABA e missões infantis.
                </p>
              </div>
              <span className="font-mono text-xs font-semibold text-[#0B74B8] tabular-nums">
                {patients.length} paciente(s) total
              </span>
            </div>

            <div className="h-[230px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={clinicalActivityData} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" vertical={false} />
                  <XAxis
                    dataKey="modulo"
                    tick={{ fill: '#64748B', fontSize: 11, fontWeight: 500 }}
                    axisLine={{ stroke: '#E2E8F0' }}
                    tickLine={false}
                  />
                  <YAxis
                    allowDecimals={false}
                    tick={{ fill: '#64748B', fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    cursor={{ fill: '#F8FAFC' }}
                    contentStyle={{
                      borderRadius: 12,
                      border: '1px solid #E2E8F0',
                      boxShadow: '0 8px 20px -10px rgba(15,23,42,0.16)',
                      fontSize: 12,
                    }}
                  />
                  <Bar
                    dataKey="registros"
                    name="Registros"
                    fill="#0B74B8"
                    radius={[6, 6, 0, 0]}
                    maxBarSize={42}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Patient Quick Directory Table */}
          <div className="bg-white border border-[#E2E8F0] rounded-2xl overflow-hidden shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
            <div className="px-6 py-4 border-b border-[#E2E8F0] flex items-center justify-between gap-3">
              <div>
                <h2 className="font-heading text-base font-bold text-[#0F172A]">
                  Pacientes acompanhados recentemente
                </h2>
                <p className="text-xs text-[#64748B] mt-0.5">
                  Acesso direto ao prontuário ou à ilha Saluve Play de cada criança.
                </p>
              </div>
              <button
                onClick={() => onNavigate('patients')}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#0B74B8] hover:underline cursor-pointer shrink-0"
              >
                Ver carteira
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {recentPatients.length === 0 ? (
              <div className="p-8 text-center space-y-2">
                <Users className="w-7 h-7 text-[#94A3B8] mx-auto" />
                <p className="text-sm font-semibold text-[#0F172A]">Nenhum paciente cadastrado</p>
                <p className="text-xs text-[#64748B]">
                  Clique em “Novo paciente” para iniciar seu primeiro prontuário clínico.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-[#F1F5F9]">
                {recentPatients.map((pat) => {
                  const patPet = pets.find((pt) => pt.patientId === pat.id);
                  const patAnam = anamneses.find((a) => a.patientId === pat.id);
                  return (
                    <div
                      key={pat.id}
                      className="px-6 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-[#F8FAFC] transition-colors"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-9 h-9 rounded-xl bg-[#EFF6FF] text-[#0B74B8] font-heading font-bold text-xs flex items-center justify-center shrink-0">
                          {pat.name.slice(0, 2).toUpperCase()}
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-[#0F172A] truncate">
                            {pat.name}
                          </p>
                          <p className="text-xs text-[#64748B] truncate">
                            {pat.school || 'Escola não informada'} · Anamnese:{' '}
                            {patAnam ? `${patAnam.completedStagesCount}/16 etapas` : 'pendente'}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        {patPet && (
                          <button
                            onClick={() => onNavigate('saluve_play', pat.id)}
                            className="px-2.5 py-1.5 rounded-lg bg-[#FFF7ED] hover:bg-[#FFEDD5] text-[#C2410C] text-xs font-semibold cursor-pointer transition-colors"
                          >
                            Play ({patPet.name})
                          </button>
                        )}
                        <button
                          onClick={() => onNavigate('patients', pat.id)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-[#E2E8F0] bg-white hover:bg-[#F1F5F9] text-xs font-semibold text-[#0F172A] cursor-pointer transition-colors"
                        >
                          Prontuário
                          <ArrowUpRight className="w-3.5 h-3.5 text-[#64748B]" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Right 4 Columns: Upcoming Agenda + Module Shortcuts */}
        <div className="lg:col-span-4 space-y-6">
          <div className="bg-white border border-[#E2E8F0] rounded-2xl overflow-hidden shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
            <div className="px-5 py-4 border-b border-[#E2E8F0] flex items-center justify-between">
              <h2 className="font-heading text-sm font-bold text-[#0F172A]">
                Próximos atendimentos
              </h2>
              <button
                onClick={() => onNavigate('schedule')}
                className="text-xs font-semibold text-[#0B74B8] hover:underline cursor-pointer"
              >
                Abrir agenda
              </button>
            </div>
            {upcomingAppointments.length === 0 ? (
              <div className="p-6 text-center text-xs text-[#64748B]">
                Nenhuma sessão agendada a partir de hoje.
              </div>
            ) : (
              <div className="divide-y divide-[#F1F5F9]">
                {upcomingAppointments.slice(0, 5).map((apt) => (
                  <div
                    key={apt.id}
                    className="px-5 py-3 flex items-center justify-between gap-3 hover:bg-[#F8FAFC]"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-[#0F172A] truncate">{apt.patientName}</p>
                      <p className="text-[11px] text-[#64748B] truncate mt-0.5">{apt.sessionType}</p>
                    </div>
                    <div className="text-right shrink-0 font-mono tabular-nums">
                      <p className="text-xs font-bold text-[#0B74B8]">{apt.time}</p>
                      <p className="text-[10px] text-[#64748B]">
                        {apt.date.split('-').reverse().slice(0, 2).join('/')}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="bg-white border border-[#E2E8F0] rounded-2xl p-5 space-y-3 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
            <div className="flex items-center justify-between">
              <h2 className="font-heading text-sm font-bold text-[#0F172A]">Módulos clínicos</h2>
              <span className="text-[11px] text-[#64748B] font-mono">
                {libraryItems.length} itens acervo
              </span>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {[
                { id: 'anamnesis' as NavModule, label: 'Anamnese', count: anamneses.length, icon: ClipboardList, tone: 'text-[#158055]' },
                { id: 'evaluations' as NavModule, label: 'Avaliações', count: evaluations.length, icon: Layers, tone: 'text-[#B45309]' },
                { id: 'interventions' as NavModule, label: 'Intervenções', count: interventions.length, icon: Target, tone: 'text-[#158055]' },
                { id: 'aba' as NavModule, label: 'Módulo ABA', count: abaPrograms.length, icon: TrendingUp, tone: 'text-[#0B74B8]' },
                { id: 'screenings' as NavModule, label: 'DSM-5-TR', count: screenings.length, icon: Activity, tone: 'text-[#C95B12]' },
                { id: 'evolutions' as NavModule, label: 'Evoluções', count: evolutions.length, icon: FileText, tone: 'text-[#0E7490]' },
                { id: 'reports_generator' as NavModule, label: 'Pareceres', count: evolutions.filter((e) => e.type === 'report').length, icon: FileCheck2, tone: 'text-[#0E7490]' },
                { id: 'library' as NavModule, label: 'Biblioteca', count: libraryItems.length, icon: BookOpen, tone: 'text-[#B45309]' },
                { id: 'finance' as NavModule, label: 'Financeiro', count: financialEntries.length, icon: Wallet, tone: 'text-[#158055]' },
              ].map((m) => {
                const Icon = m.icon;
                return (
                  <button
                    key={m.id}
                    onClick={() => onNavigate(m.id)}
                    className="p-2.5 rounded-xl border border-[#E2E8F0] hover:border-[#CBD5E1] hover:bg-[#F8FAFC] text-left transition-colors cursor-pointer flex items-center justify-between gap-2"
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      <Icon className={`w-3.5 h-3.5 shrink-0 ${m.tone}`} />
                      <span className="text-xs font-semibold text-[#0F172A] truncate">
                        {m.label}
                      </span>
                    </span>
                    <span className="font-mono text-[11px] font-semibold text-[#64748B] tabular-nums">
                      {m.count}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
