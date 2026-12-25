/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */
import { useCallback, useEffect, useState } from 'react';
import {
  Activity,
  BookOpen,
  Calendar,
  ClipboardList,
  Compass,
  Download,
  FileCheck2,
  FileText,
  Home,
  Layers,
  LogOut,
  Menu,
  ShieldCheck,
  Sparkles,
  Target,
  TrendingUp,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { AuthProvider, useAuth } from './context/AuthContext';
import { AuthGate } from './components/AuthGate';
import { ErrorBoundary } from './components/ErrorBoundary';
import { SaluveLogo } from './components/SaluveLogo';
import { DashboardView } from './components/DashboardView';
import { PatientsView } from './components/PatientsView';
import { AnamnesisView } from './components/AnamnesisView';
import { SaluvePlayView } from './components/SaluvePlayView';
import { ScreeningsView } from './components/ScreeningsView';
import { AdminPanel } from './components/AdminPanel';
import { ReportGeneratorView } from './components/ReportGeneratorView';
import {
  AbaView,
  EvaluationsView,
  InterventionsView,
} from './components/ClinicalModules';
import {
  EvolutionsView,
  FinanceView,
  LibraryView,
  ScheduleView,
} from './components/OperationsModules';
import { listScopedCollection } from './lib/firestoreService';
import { downloadJsonBackup } from './lib/backupExport';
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
  PetFeedLog,
  SaluvePet,
  Screening,
} from './types/saluve';

interface NavItemDef {
  id: NavModule;
  label: string;
  shortLabel?: string;
  icon: React.ComponentType<{ className?: string }>;
  color: string;
  softBg: string;
  activeBg: string;
  group: 'main' | 'clinical' | 'play' | 'ops' | 'admin';
}

const NAV_ITEMS: NavItemDef[] = [
  { id: 'dashboard', label: 'Início', icon: Home, color: '#0B74B8', softBg: 'bg-[#E6F3FC]', activeBg: 'bg-[#0B74B8]', group: 'main' },
  { id: 'patients', label: 'Pacientes', icon: Users, color: '#0B74B8', softBg: 'bg-[#E6F3FC]', activeBg: 'bg-[#0B74B8]', group: 'main' },
  { id: 'anamnesis', label: 'Anamnese', icon: ClipboardList, color: '#1F8A5B', softBg: 'bg-[#E6F6EE]', activeBg: 'bg-[#1F8A5B]', group: 'clinical' },
  { id: 'evaluations', label: 'Avaliação', icon: Layers, color: '#C98500', softBg: 'bg-[#FFF5D6]', activeBg: 'bg-[#D99400]', group: 'clinical' },
  { id: 'interventions', label: 'Intervenção', icon: Target, color: '#1F8A5B', softBg: 'bg-[#E6F6EE]', activeBg: 'bg-[#1F8A5B]', group: 'clinical' },
  { id: 'aba', label: 'Módulo ABA', shortLabel: 'ABA', icon: TrendingUp, color: '#0B74B8', softBg: 'bg-[#E6F3FC]', activeBg: 'bg-[#0B74B8]', group: 'clinical' },
  { id: 'screenings', label: 'Rastreamento', icon: Activity, color: '#DC6819', softBg: 'bg-[#FFF0E4]', activeBg: 'bg-[#DC6819]', group: 'clinical' },
  { id: 'saluve_play', label: 'Saluve Play', shortLabel: 'Play', icon: Compass, color: '#DC6819', softBg: 'bg-[#FFF0E4]', activeBg: 'bg-gradient-to-r from-[#DC6819] to-[#F48B3B]', group: 'play' },
  { id: 'evolutions', label: 'Evoluções', icon: FileText, color: '#0E7A9D', softBg: 'bg-[#E4F4F9]', activeBg: 'bg-[#0E7A9D]', group: 'ops' },
  { id: 'reports_generator', label: 'Pareceres', icon: FileCheck2, color: '#0E7A9D', softBg: 'bg-[#E4F4F9]', activeBg: 'bg-[#0E7A9D]', group: 'ops' },
  { id: 'schedule', label: 'Agenda', icon: Calendar, color: '#0B74B8', softBg: 'bg-[#E6F3FC]', activeBg: 'bg-[#0B74B8]', group: 'ops' },
  { id: 'finance', label: 'Financeiro', icon: Wallet, color: '#1F8A5B', softBg: 'bg-[#E6F6EE]', activeBg: 'bg-[#1F8A5B]', group: 'ops' },
  { id: 'library', label: 'Biblioteca', icon: BookOpen, color: '#C98500', softBg: 'bg-[#FFF5D6]', activeBg: 'bg-[#D99400]', group: 'ops' },
];

const ADMIN_ITEM: NavItemDef = {
  id: 'admin',
  label: 'Administração',
  icon: ShieldCheck,
  color: '#1D5187',
  softBg: 'bg-[#E7EEF7]',
  activeBg: 'bg-[#1D5187]',
  group: 'admin',
};

const GROUP_META: { key: NavItemDef['group']; label: string }[] = [
  { key: 'main', label: 'Espaço Principal' },
  { key: 'play', label: 'Ambiente Lúdico' },
  { key: 'clinical', label: 'Desenvolvimento' },
  { key: 'ops', label: 'Gestão & Acervo' },
  { key: 'admin', label: 'Sistema' },
];

function SaluveWorkspace() {
  const { firebaseUser, profile, isAdmin, isApproved, signOut } = useAuth();
  const [activeModule, setActiveModule] = useState<NavModule>('dashboard');
  const [focusedPatientId, setFocusedPatientId] = useState<string | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [patients, setPatients] = useState<Patient[]>([]);
  const [anamneses, setAnamneses] = useState<Anamnesis[]>([]);
  const [evaluations, setEvaluations] = useState<Evaluation[]>([]);
  const [interventions, setInterventions] = useState<Intervention[]>([]);
  const [abaPrograms, setAbaPrograms] = useState<AbaProgram[]>([]);
  const [abaSessions, setAbaSessions] = useState<AbaSession[]>([]);
  const [pets, setPets] = useState<SaluvePet[]>([]);
  const [petFeeds, setPetFeeds] = useState<PetFeedLog[]>([]);
  const [missionLogs, setMissionLogs] = useState<MissionLog[]>([]);
  const [screenings, setScreenings] = useState<Screening[]>([]);
  const [evolutions, setEvolutions] = useState<Evolution[]>([]);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [financialEntries, setFinancialEntries] = useState<FinancialEntry[]>([]);
  const [libraryItems, setLibraryItems] = useState<LibraryItem[]>([]);
  const [loadingData, setLoadingData] = useState(true);
  const [dataError, setDataError] = useState<string | null>(null);

  const uid = firebaseUser?.uid || '';

  const refreshAll = useCallback(async () => {
    if (!uid || !isApproved) return;
    setDataError(null);
    try {
      const [
        pats,
        anams,
        evals,
        ints,
        abas,
        abaSess,
        petDocs,
        pFeeds,
        mLogs,
        scrs,
        evos,
        apts,
        fins,
        libs,
      ] = await Promise.all([
        listScopedCollection<Omit<Patient, 'id'>>('patients', uid, isAdmin),
        listScopedCollection<Omit<Anamnesis, 'id'>>('anamneses', uid, isAdmin),
        listScopedCollection<Omit<Evaluation, 'id'>>('evaluations', uid, isAdmin),
        listScopedCollection<Omit<Intervention, 'id'>>('interventions', uid, isAdmin),
        listScopedCollection<Omit<AbaProgram, 'id'>>('aba_programs', uid, isAdmin),
        listScopedCollection<Omit<AbaSession, 'id'>>('aba_sessions', uid, isAdmin),
        listScopedCollection<Omit<SaluvePet, 'patientId'>>('pets', uid, isAdmin),
        listScopedCollection<Omit<PetFeedLog, 'id'>>('pet_feeds', uid, isAdmin),
        listScopedCollection<Omit<MissionLog, 'id'>>('mission_logs', uid, isAdmin),
        listScopedCollection<Omit<Screening, 'id'>>('screenings', uid, isAdmin),
        listScopedCollection<Omit<Evolution, 'id'>>('evolutions', uid, isAdmin),
        listScopedCollection<Omit<Appointment, 'id'>>('appointments', uid, isAdmin),
        listScopedCollection<Omit<FinancialEntry, 'id'>>('financial_entries', uid, isAdmin),
        listScopedCollection<Omit<LibraryItem, 'id'>>('library_items', uid, isAdmin),
      ]);

      setPatients(pats);
      setAnamneses(anams);
      setEvaluations(evals);
      setInterventions(ints);
      setAbaPrograms(abas);
      setAbaSessions(abaSess);
      setPets(petDocs.map((d) => ({ ...d, patientId: d.id })));
      setPetFeeds(pFeeds);
      setMissionLogs(mLogs);
      setScreenings(scrs);
      setEvolutions(evos);
      setAppointments(apts);
      setFinancialEntries(fins);
      setLibraryItems(libs);
    } catch {
      setDataError(
        'Não foi possível sincronizar alguns registros com o banco de dados. Tente atualizar.'
      );
    } finally {
      setLoadingData(false);
    }
  }, [uid, isAdmin, isApproved]);

  useEffect(() => {
    refreshAll();
  }, [refreshAll]);

  const handleNavigate = (module: NavModule, patientId?: string) => {
    setActiveModule(module);
    if (patientId !== undefined) setFocusedPatientId(patientId);
    setMobileMenuOpen(false);
  };

  const handleExportFullBackup = () => {
    downloadJsonBackup(`saluve_backup_${new Date().toISOString().slice(0, 10)}`, {
      exportedAt: new Date().toISOString(),
      scope: isAdmin ? 'global_admin' : 'professional_isolated',
      ownerEmail: firebaseUser?.email || '',
      lgpdNotice: 'Cópia de segurança exportada em conformidade com boas práticas LGPD.',
      patients,
      anamneses,
      evaluations,
      interventions,
      abaPrograms,
      abaSessions,
      pets,
      petFeeds,
      missionLogs,
      screenings,
      evolutions,
      appointments,
      financialEntries,
      libraryItems,
    });
  };

  const allNavItems = isAdmin ? [...NAV_ITEMS, ADMIN_ITEM] : NAV_ITEMS;
  const activeNavDef = allNavItems.find((n) => n.id === activeModule) || allNavItems[0];
  const displayName = profile?.displayName || firebaseUser?.displayName || 'Profissional';
  const initials = displayName
    .split(' ')
    .slice(0, 2)
    .map((s) => s[0])
    .join('')
    .toUpperCase();

  const SidebarContent = (
    <div className="workspace-sidebar h-full flex flex-col bg-white/88 backdrop-blur-xl border-r border-[#D4E4F0] shadow-[4px_0_24px_-16px_rgba(11,116,184,0.22)]">
      {/* Brand Crest */}
      <div className="workspace-brand relative px-5 pt-5 pb-4 bg-gradient-to-b from-[#EAF5FD] via-[#F7FBFE] to-transparent border-b border-[#DFECF5] flex items-center justify-center">
        <button
          onClick={() => handleNavigate('dashboard')}
          className="focus:outline-none transition-transform hover:scale-[1.03]"
          aria-label="Ir para o início Saluve"
        >
          <SaluveLogo size="md" />
        </button>
        <button
          onClick={() => setMobileMenuOpen(false)}
          className="lg:hidden absolute right-3 top-3 p-2 rounded-xl bg-white/90 text-[#506575] border border-[#DCE8F2]"
          aria-label="Fechar menu"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Grouped Navigation */}
      <nav className="flex-1 overflow-y-auto px-3 py-3 space-y-4">
        {GROUP_META.map((grp) => {
          const items = allNavItems.filter((i) => i.group === grp.key);
          if (items.length === 0) return null;
          return (
            <div key={grp.key} className="workspace-nav-group space-y-1">
              <p className="px-3 text-[10px] font-bold uppercase tracking-[0.12em] text-[#6B8294]">
                {grp.label}
              </p>
              {items.map((item) => {
                const Icon = item.icon;
                const active = activeModule === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => handleNavigate(item.id)}
                    className={`workspace-nav-item w-full flex items-center gap-2.5 px-2.5 py-2 rounded-2xl text-[13.5px] font-semibold transition-all text-left whitespace-nowrap ${
                      active
                        ? `${item.activeBg} text-white shadow-[0_3px_0_rgba(21,40,54,0.14)] -translate-y-[1px]`
                        : 'text-[#31485A] hover:bg-[#EDF5FC] hover:text-[#152836]'
                    }`}
                  >
                    <span
                      className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 transition-colors ${
                        active ? 'bg-white/22 text-white' : `${item.softBg}`
                      }`}
                      style={!active ? { color: item.color } : undefined}
                    >
                      <Icon className="w-4 h-4" />
                    </span>
                    <span className="truncate flex-1">{item.label}</span>
                    {item.id === 'saluve_play' && !active && (
                      <Sparkles className="w-3.5 h-3.5 text-[#DC6819] shrink-0 mr-1" />
                    )}
                  </button>
                );
              })}
            </div>
          );
        })}
      </nav>

      {/* Profile Footer */}
      <div className="workspace-profile p-3.5 m-3 mt-1 rounded-2xl bg-[#F2F7FC] border border-[#DCE8F2] space-y-2.5">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#0B74B8] to-[#1F8A5B] text-white font-display font-bold text-xs flex items-center justify-center shrink-0 shadow-sm">
            {initials || 'PR'}
          </div>
          <div className="min-w-0">
            <p className="text-xs font-bold text-[#152836] truncate">{displayName}</p>
            <p className="text-[11px] text-[#506575] truncate">
              {isAdmin ? 'Admin principal' : 'Profissional'}
            </p>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-1.5">
          <button
            onClick={handleExportFullBackup}
            className="flex items-center justify-center gap-1.5 py-2 px-2 rounded-xl bg-white border border-[#DCE8F2] text-[11px] font-semibold text-[#152836] hover:bg-[#EAF5FD] transition-colors"
            title="Exportar backup JSON"
          >
            <Download className="w-3.5 h-3.5 text-[#0B74B8]" />
            Backup
          </button>
          <button
            onClick={signOut}
            className="flex items-center justify-center gap-1.5 py-2 px-2 rounded-xl bg-white border border-[#DCE8F2] text-[11px] font-semibold text-[#506575] hover:text-red-700 hover:border-red-200 transition-colors"
          >
            <LogOut className="w-3.5 h-3.5" />
            Sair
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="workspace-shell min-h-screen flex saluve-bg text-[#152836]">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-[256px] shrink-0 sticky top-0 h-screen no-print z-20">
        {SidebarContent}
      </aside>

      {/* Mobile Drawer */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.18 }}
              onClick={() => setMobileMenuOpen(false)}
              className="fixed inset-0 bg-[#152836]/45 backdrop-blur-xs z-40 lg:hidden no-print"
            />
            <motion.aside
              initial={{ x: -290 }}
              animate={{ x: 0 }}
              exit={{ x: -290 }}
              transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
              className="workspace-mobile-drawer fixed inset-y-0 left-0 w-[276px] z-50 lg:hidden no-print"
            >
              {SidebarContent}
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Compact Responsive Top Bar */}
        <header className="workspace-topbar sticky top-0 z-30 h-15 px-4 sm:px-7 bg-white/75 backdrop-blur-xl border-b border-[#DCE8F2]/80 flex items-center justify-between gap-3 no-print">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 rounded-xl bg-[#EAF4FC] text-[#0B74B8] border border-[#CFE4F5]"
              aria-label="Abrir menu completo"
            >
              <Menu className="w-4 h-4" />
            </button>
            <div className="flex items-center gap-2.5 min-w-0">
              <span
                className={`hidden sm:flex w-7 h-7 rounded-lg items-center justify-center shrink-0 ${activeNavDef.softBg}`}
                style={{ color: activeNavDef.color }}
              >
                <activeNavDef.icon className="w-3.5 h-3.5" />
              </span>
              <span className="font-display font-bold text-base text-[#152836] truncate">
                {activeNavDef.label}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={() => handleNavigate('patients')}
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#EAF5FD] text-[#0B74B8] border border-[#CEE5F6] text-xs font-semibold hover:bg-[#DDF0FC] transition-colors whitespace-nowrap"
            >
              <Users className="w-3.5 h-3.5" />
              {patients.length} paciente(s)
            </button>
            <button
              onClick={() => handleNavigate('saluve_play')}
              className="saluve-btn-tactile inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-gradient-to-r from-[#DC6819] to-[#F48B3B] text-white text-xs font-bold whitespace-nowrap"
            >
              <Compass className="w-3.5 h-3.5" />
              Saluve Play
            </button>
          </div>
        </header>

        <main className={`workspace-main flex-1 w-full max-w-[1480px] mx-auto p-3.5 sm:p-6 lg:p-8 pb-nav-safe ${activeModule === 'saluve_play' ? 'workspace-main--play' : ''}`}>
          {dataError && (
            <div className="mb-4 px-4 py-3 rounded-2xl bg-red-50 border border-red-200 text-sm text-red-700 flex items-center justify-between gap-3">
              <span>{dataError}</span>
              <button onClick={refreshAll} className="text-xs font-bold underline shrink-0">
                Tentar novamente
              </button>
            </div>
          )}

          {loadingData ? (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 animate-pulse">
              <div className="h-36 rounded-3xl bg-white/80 border border-[#DCE8F2] md:col-span-2" />
              <div className="h-36 rounded-3xl bg-[#FFF3E6] border border-[#F3D8BE]" />
              <div className="h-64 rounded-3xl bg-white/80 border border-[#DCE8F2] md:col-span-3" />
            </div>
          ) : (
            <AnimatePresence mode="wait">
              <motion.div
                key={activeModule}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              >
                {activeModule === 'dashboard' && (
                  <DashboardView
                    userName={displayName}
                    patients={patients}
                    anamneses={anamneses}
                    evaluations={evaluations}
                    interventions={interventions}
                    abaPrograms={abaPrograms}
                    abaSessions={abaSessions}
                    pets={pets}
                    missionLogs={missionLogs}
                    screenings={screenings}
                    evolutions={evolutions}
                    appointments={appointments}
                    onNavigate={handleNavigate}
                  />
                )}
                {activeModule === 'patients' && (
                  <PatientsView
                    ownerUid={uid}
                    patients={patients}
                    anamneses={anamneses}
                    evaluations={evaluations}
                    interventions={interventions}
                    abaPrograms={abaPrograms}
                    abaSessions={abaSessions}
                    pets={pets}
                    missionLogs={missionLogs}
                    screenings={screenings}
                    evolutions={evolutions}
                    appointments={appointments}
                    financialEntries={financialEntries}
                    selectedPatientId={focusedPatientId}
                    onSelectPatient={setFocusedPatientId}
                    onNavigateModule={(mod, patId) => handleNavigate(mod, patId)}
                    onRefresh={refreshAll}
                  />
                )}
                {activeModule === 'anamnesis' && (
                  <AnamnesisView
                    ownerUid={uid}
                    patients={patients}
                    anamneses={anamneses}
                    initialPatientId={focusedPatientId}
                    onRefresh={refreshAll}
                  />
                )}
                {activeModule === 'evaluations' && (
                  <EvaluationsView
                    ownerUid={uid}
                    patients={patients}
                    evaluations={evaluations}
                    initialPatientId={focusedPatientId}
                    onRefresh={refreshAll}
                  />
                )}
                {activeModule === 'interventions' && (
                  <InterventionsView
                    ownerUid={uid}
                    patients={patients}
                    interventions={interventions}
                    initialPatientId={focusedPatientId}
                    onOpenPlay={(patId) => handleNavigate('saluve_play', patId)}
                    onRefresh={refreshAll}
                  />
                )}
                {activeModule === 'aba' && (
                  <AbaView
                    ownerUid={uid}
                    patients={patients}
                    programs={abaPrograms}
                    sessions={abaSessions}
                    initialPatientId={focusedPatientId}
                    onRefresh={refreshAll}
                  />
                )}
                {activeModule === 'saluve_play' && (
                  <SaluvePlayView
                    ownerUid={uid}
                    patients={patients}
                    interventions={interventions}
                    pets={pets}
                    missionLogs={missionLogs}
                    petFeeds={petFeeds}
                    initialPatientId={focusedPatientId}
                    onRefresh={refreshAll}
                  />
                )}
                {activeModule === 'screenings' && (
                  <ScreeningsView
                    ownerUid={uid}
                    patients={patients}
                    screenings={screenings}
                    initialPatientId={focusedPatientId}
                    onRefresh={refreshAll}
                  />
                )}
                {activeModule === 'evolutions' && (
                  <EvolutionsView
                    ownerUid={uid}
                    patients={patients}
                    evolutions={evolutions}
                    initialPatientId={focusedPatientId}
                    onOpenReportGenerator={(patId) => handleNavigate('reports_generator', patId)}
                    onRefresh={refreshAll}
                  />
                )}
                {activeModule === 'reports_generator' && (
                  <ReportGeneratorView
                    ownerUid={uid}
                    professionalName={displayName}
                    professionalSpecialty={profile?.specialty}
                    patients={patients}
                    anamneses={anamneses}
                    evaluations={evaluations}
                    interventions={interventions}
                    abaPrograms={abaPrograms}
                    abaSessions={abaSessions}
                    missionLogs={missionLogs}
                    screenings={screenings}
                    evolutions={evolutions}
                    initialPatientId={focusedPatientId}
                    onRefresh={refreshAll}
                  />
                )}
                {activeModule === 'schedule' && (
                  <ScheduleView
                    ownerUid={uid}
                    patients={patients}
                    appointments={appointments}
                    onRefresh={refreshAll}
                  />
                )}
                {activeModule === 'finance' && (
                  <FinanceView
                    ownerUid={uid}
                    patients={patients}
                    entries={financialEntries}
                    onRefresh={refreshAll}
                  />
                )}
                {activeModule === 'library' && (
                  <LibraryView
                    ownerUid={uid}
                    items={libraryItems}
                    onRefresh={refreshAll}
                  />
                )}
                {activeModule === 'admin' && (
                  <AdminPanel
                    globalPatients={patients}
                    onExportBackup={handleExportFullBackup}
                    onOpenPatient={(patId) => handleNavigate('patients', patId)}
                  />
                )}
              </motion.div>
            </AnimatePresence>
          )}
        </main>
      </div>

      {/* Mobile Bottom Dock Navigation */}
      <nav
        aria-label="Navegação rápida"
        className="workspace-mobile-dock lg:hidden fixed bottom-0 inset-x-0 z-30 bg-white/92 backdrop-blur-xl border-t border-[#D4E4F0] shadow-[0_-6px_24px_-12px_rgba(11,116,184,0.2)] px-2 pt-1.5 pb-safe no-print"
      >
        <div className="grid grid-cols-5 items-end max-w-md mx-auto">
          {[
            { id: 'dashboard' as NavModule, label: 'Início', icon: Home, color: '#0B74B8' },
            { id: 'patients' as NavModule, label: 'Pacientes', icon: Users, color: '#0B74B8' },
            { id: 'saluve_play' as NavModule, label: 'Play', icon: Compass, color: '#DC6819', center: true },
            { id: 'schedule' as NavModule, label: 'Agenda', icon: Calendar, color: '#1F8A5B' },
          ].map((slot) => {
            const Icon = slot.icon;
            const active = activeModule === slot.id;
            if (slot.center) {
              return (
                <button
                  key={slot.id}
                  onClick={() => handleNavigate(slot.id)}
                  className="workspace-mobile-dock-play flex flex-col items-center justify-end -mt-5 focus:outline-none"
                >
                  <span
                    className={`w-12 h-12 rounded-2xl flex items-center justify-center text-white border-[3px] border-white shadow-[0_6px_16px_-4px_rgba(220,104,25,0.55)] transition-transform ${
                      active ? 'scale-105 bg-gradient-to-br from-[#C4550E] to-[#F5923E]' : 'bg-gradient-to-br from-[#DC6819] to-[#F5923E]'
                    }`}
                  >
                    <Icon className="w-5 h-5" />
                  </span>
                  <span className="text-[10px] font-bold text-[#DC6819] mt-0.5">{slot.label}</span>
                </button>
              );
            }
            return (
              <button
                key={slot.id}
                onClick={() => handleNavigate(slot.id)}
                className="flex flex-col items-center justify-center py-1 rounded-xl focus:outline-none"
              >
                <span
                  className={`p-1.5 rounded-xl transition-colors ${
                    active ? 'bg-[#E6F3FC]' : 'text-[#607587]'
                  }`}
                  style={active ? { color: slot.color } : undefined}
                >
                  <Icon className="w-5 h-5" />
                </span>
                <span
                  className={`text-[10px] font-semibold mt-0.5 ${
                    active ? 'text-[#152836]' : 'text-[#607587]'
                  }`}
                >
                  {slot.label}
                </span>
              </button>
            );
          })}
          <button
            onClick={() => setMobileMenuOpen(true)}
            className="flex flex-col items-center justify-center py-1 rounded-xl focus:outline-none"
          >
            <span className="p-1.5 rounded-xl text-[#607587]">
              <Menu className="w-5 h-5" />
            </span>
            <span className="text-[10px] font-semibold mt-0.5 text-[#607587]">Mais</span>
          </button>
        </div>
      </nav>
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <AuthGate>
          <SaluveWorkspace />
        </AuthGate>
      </AuthProvider>
    </ErrorBoundary>
  );
}
