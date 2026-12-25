/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  Bell,
  BookOpen,
  Calendar,
  CheckCircle2,
  ChevronDown,
  ClipboardList,
  Compass,
  Download,
  FileCheck2,
  FileText,
  Home,
  Layers,
  Lock,
  LogOut,
  Menu,
  Settings,
  ShieldCheck,
  Sparkles,
  Target,
  TrendingUp,
  Users,
  Volume2,
  VolumeX,
  Wallet,
  Wind,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { AuthProvider, useAuth } from './context/AuthContext';
import { AuthGate } from './components/AuthGate';
import { ErrorBoundary } from './components/ErrorBoundary';
import { SaluveLogo } from './components/SaluveLogo';
import { DashboardView } from './components/DashboardView';
import { DemoPreview } from './components/DemoPreview';
import { PatientsView } from './components/PatientsView';
import { AnamnesisView } from './components/AnamnesisView';
import { SaluvePlayView } from './components/SaluvePlayView';
import { ScreeningsView } from './components/ScreeningsView';
import { AdminPanel } from './components/AdminPanel';
import { SettingsView } from './components/SettingsView';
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
import { foxAudio } from './lib/foxAudio';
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
  group: 'main' | 'clinical' | 'play' | 'ops' | 'admin';
}

const NAV_ITEMS: NavItemDef[] = [
  { id: 'dashboard', label: 'Início', icon: Home, group: 'main' },
  { id: 'patients', label: 'Pacientes', icon: Users, group: 'main' },
  { id: 'anamnesis', label: 'Anamnese', icon: ClipboardList, group: 'clinical' },
  { id: 'evaluations', label: 'Avaliação psicopedagógica', shortLabel: 'Avaliação', icon: Layers, group: 'clinical' },
  { id: 'interventions', label: 'Intervenção', icon: Target, group: 'clinical' },
  { id: 'aba', label: 'Módulo ABA', shortLabel: 'ABA', icon: TrendingUp, group: 'clinical' },
  { id: 'saluve_play', label: 'Saluve Play', shortLabel: 'Play', icon: Compass, group: 'play' },
  { id: 'screenings', label: 'Rastreamento', icon: Activity, group: 'clinical' },
  { id: 'evolutions', label: 'Evolução e relatórios', shortLabel: 'Evoluções', icon: FileText, group: 'ops' },
  { id: 'reports_generator', label: 'Pareceres', icon: FileCheck2, group: 'ops' },
  { id: 'schedule', label: 'Agenda', icon: Calendar, group: 'ops' },
  { id: 'finance', label: 'Financeiro', icon: Wallet, group: 'ops' },
  { id: 'library', label: 'Biblioteca', icon: BookOpen, group: 'ops' },
  { id: 'settings', label: 'Configurações', icon: Settings, group: 'admin' },
];

const ADMIN_ITEM: NavItemDef = {
  id: 'admin',
  label: 'Administração',
  icon: ShieldCheck,
  group: 'admin',
};

const GROUP_META: { key: NavItemDef['group']; label: string }[] = [
  { key: 'main', label: 'Principal' },
  { key: 'clinical', label: 'Clínica & ABA' },
  { key: 'play', label: 'Ambiente Lúdico' },
  { key: 'ops', label: 'Rotina & Documentos' },
  { key: 'admin', label: 'Conta & Sistema' },
];

function SaluveWorkspace() {
  const { firebaseUser, profile, isAdmin, isApproved, signOut } = useAuth();
  const [activeModule, setActiveModule] = useState<NavModule>('dashboard');
  const [focusedPatientId, setFocusedPatientId] = useState<string | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [globalCalmMode, setGlobalCalmMode] = useState<boolean>(() => {
    try {
      return window.localStorage.getItem('saluve:calm_mode') === 'true';
    } catch {
      return false;
    }
  });
  const [soundEnabled, setSoundEnabled] = useState<boolean>(() => {
    try {
      return window.localStorage.getItem('saluve:sound_enabled') !== 'false';
    } catch {
      return true;
    }
  });
  const [childLockActive, setChildLockActive] = useState(false);
  const [unlockModalOpen, setUnlockModalOpen] = useState(false);
  const [unlockChallenge, setUnlockChallenge] = useState<{ a: number; b: number }>({ a: 4, b: 3 });
  const [unlockAnswer, setUnlockAnswer] = useState('');
  const [unlockError, setUnlockError] = useState(false);
  const notifRef = useRef<HTMLDivElement | null>(null);
  const profileRef = useRef<HTMLDivElement | null>(null);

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

  useEffect(() => {
    try {
      window.localStorage.setItem('saluve:calm_mode', String(globalCalmMode));
    } catch {
      // ignore storage errors
    }
    foxAudio.configure({ calmMode: globalCalmMode });
  }, [globalCalmMode]);

  useEffect(() => {
    try {
      window.localStorage.setItem('saluve:sound_enabled', String(soundEnabled));
    } catch {
      // ignore storage errors
    }
    foxAudio.configure({ enabled: soundEnabled });
  }, [soundEnabled]);

  useEffect(() => {
    const handleOutsideClick = (event: MouseEvent) => {
      if (notifRef.current && !notifRef.current.contains(event.target as Node)) {
        setNotificationsOpen(false);
      }
      if (profileRef.current && !profileRef.current.contains(event.target as Node)) {
        setProfileMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  const handleNavigate = (module: NavModule, patientId?: string) => {
    setActiveModule(module);
    if (module !== 'saluve_play') {
      setChildLockActive(false);
    }
    if (patientId !== undefined) setFocusedPatientId(patientId);
    setMobileMenuOpen(false);
    setNotificationsOpen(false);
    setProfileMenuOpen(false);
  };

  const handleEnableChildLock = () => {
    setActiveModule('saluve_play');
    setChildLockActive(true);
    setMobileMenuOpen(false);
    setNotificationsOpen(false);
    setProfileMenuOpen(false);
  };

  const handleRequestAdultUnlock = () => {
    const a = 3 + Math.floor(Math.random() * 6);
    const b = 2 + Math.floor(Math.random() * 6);
    setUnlockChallenge({ a, b });
    setUnlockAnswer('');
    setUnlockError(false);
    setUnlockModalOpen(true);
  };

  const handleConfirmAdultUnlock = (e: React.FormEvent) => {
    e.preventDefault();
    if (Number(unlockAnswer.trim()) === unlockChallenge.a + unlockChallenge.b) {
      setChildLockActive(false);
      setUnlockModalOpen(false);
      setUnlockError(false);
    } else {
      setUnlockError(true);
    }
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

  const focusedPatient = focusedPatientId
    ? patients.find((p) => p.id === focusedPatientId) || null
    : null;

  const clinicalAlerts = useMemo(() => {
    const todayStr = new Date().toISOString().slice(0, 10);
    const items: {
      id: string;
      title: string;
      subtitle: string;
      module: NavModule;
      patientId?: string;
      tone: 'blue' | 'yellow' | 'orange';
    }[] = [];

    appointments
      .filter((a) => a.status !== 'cancelled' && a.date === todayStr)
      .sort((a, b) => a.time.localeCompare(b.time))
      .slice(0, 3)
      .forEach((apt) => {
        items.push({
          id: `apt_${apt.id}`,
          title: `Atendimento hoje · ${apt.time}`,
          subtitle: `${apt.patientName} (${apt.sessionType})`,
          module: 'schedule',
          tone: 'blue',
        });
      });

    evaluations
      .filter((e) => e.status === 'in_progress')
      .slice(0, 3)
      .forEach((ev) => {
        const patName = patients.find((p) => p.id === ev.patientId)?.name || 'Paciente';
        items.push({
          id: `eval_${ev.id}`,
          title: `Avaliação em andamento`,
          subtitle: `${patName} · ${ev.title}`,
          module: 'evaluations',
          patientId: ev.patientId,
          tone: 'yellow',
        });
      });

    evolutions
      .filter((e) => e.type === 'report' && e.status !== 'finalized')
      .slice(0, 3)
      .forEach((rep) => {
        const patName = patients.find((p) => p.id === rep.patientId)?.name || 'Paciente';
        items.push({
          id: `rep_${rep.id}`,
          title: `Parecer pendente`,
          subtitle: `${patName} · ${rep.title}`,
          module: 'reports_generator',
          patientId: rep.patientId,
          tone: 'orange',
        });
      });

    return items;
  }, [appointments, evaluations, evolutions, patients]);

  const SidebarContent = (
    <div className="h-full flex flex-col bg-[#FCFEFC] text-[#203B32] border-r border-[#E2EBE2] shadow-[4px_0_24px_-16px_rgba(49,91,53,0.12)]">
      {/* Brand Header */}
      <div className="px-4 h-16 bg-gradient-to-r from-[#F0F7EF] to-[#FCFEFC] border-b border-[#E5EDE2] flex items-center justify-between gap-2 shrink-0">
        <button
          type="button"
          onClick={() => handleNavigate('dashboard')}
          className="flex items-center gap-3 focus:outline-none group cursor-pointer"
          aria-label="Ir para o início Saluve"
        >
          <span className="w-10 h-10 rounded-2xl bg-white p-1.5 flex items-center justify-center border border-[#DCE8F2] shadow-sm transition-transform group-hover:scale-[1.03]">
            <SaluveLogo size="sm" />
          </span>
          <span className="text-left">
            <span className="block font-display text-[1.1rem] font-bold tracking-tight text-[#152836] leading-none">
              Saluve
            </span>
            <span className="block text-[10px] font-medium text-[#718272] mt-1 leading-none">
              Psicopedagogia &amp; Play
            </span>
          </span>
        </button>
        <button
          type="button"
          onClick={() => setMobileMenuOpen(false)}
          className="lg:hidden min-h-[44px] min-w-[44px] rounded-xl bg-white hover:bg-[#EDF5FC] border border-[#DCE8F2] text-[#506575] inline-flex items-center justify-center cursor-pointer"
          aria-label="Fechar menu"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Grouped Navigation */}
      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5" aria-label="Menu principal">
        {GROUP_META.map((grp) => {
          const items = allNavItems.filter((i) => i.group === grp.key);
          if (items.length === 0) return null;
          return (
            <div key={grp.key} className="space-y-0.5">
              <p className="px-3 text-[10px] font-bold uppercase tracking-[0.12em] text-[#718272] pb-1">
                {grp.label}
              </p>
              {items.map((item) => {
                const Icon = item.icon;
                const active = activeModule === item.id;
                const isPlayItem = item.id === 'saluve_play';
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleNavigate(item.id)}
                    className={`relative w-full min-h-[38px] flex items-center gap-2.5 px-3 py-2 rounded-xl text-[13px] font-medium transition-colors text-left whitespace-nowrap cursor-pointer ${
                      active
                        ? isPlayItem
                          ? 'bg-[#EA580C] text-white font-semibold shadow-[0_3px_0_rgba(21,40,54,0.14)] -translate-y-[1px]'
                          : 'bg-[#2F8050] text-white font-semibold shadow-[0_3px_0_rgba(32,59,50,0.12)] -translate-y-[1px]'
                        : isPlayItem
                          ? 'bg-[#FFF2E7] text-[#B45309] hover:bg-[#FFE8D5] border border-[#F3D2B7]'
                          : 'text-[#405A48] hover:bg-[#EFF6ED] hover:text-[#203B32]'
                    }`}
                  >
                    {active && !isPlayItem && (
                      <span
                        className="absolute left-0 top-2 bottom-2 w-0.5 rounded-r bg-[#38BDF8]"
                        aria-hidden="true"
                      />
                    )}
                    <Icon
                      className={`w-4 h-4 shrink-0 ${
                        active
                          ? 'text-white'
                          : isPlayItem
                            ? 'text-[#DC6819]'
                            : 'text-[#43845A]'
                      }`}
                    />
                    <span className="truncate flex-1">{item.label}</span>
                    {isPlayItem && !active && (
                      <Sparkles className="w-3.5 h-3.5 text-[#FDBA74] shrink-0" />
                    )}
                  </button>
                );
              })}
            </div>
          );
        })}
      </nav>

      {/* Profile Footer */}
      <div className="p-3.5 m-3 mt-1 rounded-2xl bg-[#F2F7EF] border border-[#E1EADF] space-y-2.5">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#0B74B8] to-[#1F8A5B] text-white font-display font-bold text-xs flex items-center justify-center shrink-0 shadow-sm">
            {initials || 'PR'}
          </div>
          <div className="min-w-0">
            <p className="text-xs font-bold text-[#152836] truncate">{displayName}</p>
            <p className="text-[11px] text-[#506575] truncate">
              {isAdmin ? 'Administrador' : 'Profissional'}
            </p>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-1.5">
          <button
            type="button"
            onClick={handleExportFullBackup}
            className="min-h-[36px] flex items-center justify-center gap-1.5 py-1.5 px-2 rounded-xl bg-white border border-[#DCE8F2] hover:bg-[#EAF5FD] text-[11px] font-semibold text-[#152836] transition-colors cursor-pointer"
            title="Exportar backup JSON"
          >
            <Download className="w-3.5 h-3.5 text-[#0B74B8]" />
            Backup
          </button>
          <button
            type="button"
            onClick={signOut}
            className="min-h-[36px] flex items-center justify-center gap-1.5 py-1.5 px-2 rounded-xl bg-white border border-[#DCE8F2] hover:bg-red-50 text-[11px] font-semibold text-[#506575] hover:text-red-700 hover:border-red-200 transition-colors cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            Sair
          </button>
        </div>
      </div>
    </div>
  );

  const isPlayEnvironment = activeModule === 'saluve_play';
  const isChildProtected = isPlayEnvironment && childLockActive;

  return (
    <div
      className={`saluve-redesign min-h-screen relative flex text-[#152836] ${
        isPlayEnvironment ? 'saluve-play-bg' : activeModule === 'dashboard' ? 'saluve-bg dashboard-shell' : 'saluve-bg'
      } ${globalCalmMode ? 'mascot-calm-mode' : ''}`}
    >
      {/* Desktop Sidebar (hidden when Child Lock is active) */}
      {!isChildProtected && (
        <aside className="hidden lg:block w-[248px] shrink-0 sticky top-0 h-screen no-print z-20">
          {SidebarContent}
        </aside>
      )}

      {/* Mobile Drawer */}
      <AnimatePresence>
        {mobileMenuOpen && !isChildProtected && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.18 }}
              onClick={() => setMobileMenuOpen(false)}
              className="fixed inset-0 bg-[#0F172A]/50 backdrop-blur-xs z-40 lg:hidden no-print"
            />
            <motion.aside
              initial={{ x: -290 }}
              animate={{ x: 0 }}
              exit={{ x: -290 }}
              transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
              className="fixed inset-y-0 left-0 w-[272px] z-50 lg:hidden no-print"
            >
              {SidebarContent}
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      {/* Main Content */}
      <div className="relative z-10 flex-1 min-w-0 flex flex-col">
        {isChildProtected ? (
          <header className="sticky top-0 z-30 h-14 px-4 sm:px-6 bg-white/95 backdrop-blur-xl border-b border-[#F3D8BE] flex items-center justify-between gap-3 no-print">
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="w-8 h-8 rounded-xl bg-[#EA580C] text-white flex items-center justify-center shrink-0">
                <Compass className="w-4 h-4" />
              </span>
              <span className="font-display font-bold text-base text-[#0F172A] whitespace-nowrap truncate">
                Saluve Play · Ambiente Infantil
              </span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setSoundEnabled((s) => !s)}
                aria-label={soundEnabled ? 'Silenciar sons' : 'Ativar sons'}
                className="min-h-[44px] min-w-[44px] rounded-xl border border-[#E2E8F0] bg-white hover:bg-[#F8FAFC] text-[#475569] inline-flex items-center justify-center cursor-pointer"
              >
                {soundEnabled ? <Volume2 className="w-4 h-4 text-[#158055]" /> : <VolumeX className="w-4 h-4" />}
              </button>
              <button
                type="button"
                onClick={handleRequestAdultUnlock}
                className="min-h-[44px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#F8FAFC] hover:bg-[#F1F5F9] border border-[#CBD5E1] text-xs font-semibold text-[#0F172A] whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Lock className="w-3.5 h-3.5 text-[#0B74B8]" />
                <span>Área do profissional</span>
              </button>
            </div>
          </header>
        ) : (
          <header className="sticky top-0 z-30 h-16 px-4 sm:px-6 lg:px-8 bg-[#FCFEFC]/95 backdrop-blur-xl border-b border-[#E2EBE2] flex items-center justify-between gap-3 no-print">
            {/* Left: Menu + Crisp Breadcrumb + Focused Patient */}
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                className="lg:hidden min-h-[44px] min-w-[44px] rounded-xl bg-[#EAF4FC] text-[#0B74B8] border border-[#CFE4F5] inline-flex items-center justify-center cursor-pointer"
                aria-label="Abrir menu completo"
              >
                <Menu className="w-4 h-4" />
              </button>
              {activeModule !== 'dashboard' && (
                <nav aria-label="Localização atual" className="flex items-center gap-2 min-w-0 text-sm">
                  <button
                    type="button"
                    onClick={() => handleNavigate('dashboard')}
                    className="font-heading font-semibold text-[#718272] hover:text-[#2F8050] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Saluve
                  </button>
                  <span className="text-[#C5D5C3]" aria-hidden="true">/</span>
                  <span className="font-heading font-bold text-[#203B32] truncate">
                    {activeNavDef.label}
                  </span>
                </nav>
              )}
              {focusedPatient && activeModule !== 'dashboard' && (
                <div className="hidden md:inline-flex items-center gap-1.5 pl-2.5 pr-1.5 py-1 rounded-lg bg-[#EAF5FD] border border-[#DCE8F2] text-xs font-medium text-[#152836]">
                  <span className="text-[#6B8294]">Paciente:</span>
                  <span className="max-w-[140px] truncate font-semibold">{focusedPatient.name}</span>
                  <button
                    type="button"
                    onClick={() => setFocusedPatientId(null)}
                    aria-label="Limpar seleção de paciente"
                    className="p-0.5 rounded text-[#6B8294] hover:text-[#0B74B8] hover:bg-white cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
            </div>

            {/* Right: Audio Quick Toggle (Play), Notifications, Profile, Saluve Play Switch */}
            <div className="flex items-center gap-2 shrink-0">
              {isPlayEnvironment && (
                <button
                  type="button"
                  onClick={() => setSoundEnabled((s) => !s)}
                  aria-label={soundEnabled ? 'Silenciar sons do Saluve Play' : 'Ativar sons do Saluve Play'}
                  className="min-h-[40px] min-w-[40px] rounded-xl border border-[#DCE8F2] bg-white hover:bg-[#EAF5FD] text-[#506575] inline-flex items-center justify-center transition-colors cursor-pointer"
                  title={soundEnabled ? 'Som ativo' : 'Som silenciado'}
                >
                  {soundEnabled ? (
                    <Volume2 className="w-4 h-4 text-[#158055]" />
                  ) : (
                    <VolumeX className="w-4 h-4 text-[#64748B]" />
                  )}
                </button>
              )}

              {/* Notifications Popover */}
              <div ref={notifRef} className="relative">
                <button
                  type="button"
                  onClick={() => {
                    setNotificationsOpen((v) => !v);
                    setProfileMenuOpen(false);
                  }}
                  aria-label="Lembretes clínicos"
                  aria-expanded={notificationsOpen}
                  className="relative min-h-[40px] min-w-[40px] rounded-xl border border-[#DCE8F2] bg-white hover:bg-[#EAF5FD] text-[#506575] inline-flex items-center justify-center transition-colors cursor-pointer"
                >
                  <Bell className="w-4 h-4" />
                  {clinicalAlerts.length > 0 && (
                    <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-[#EA580C] text-white text-[10px] font-bold tabular-nums flex items-center justify-center ring-2 ring-white">
                      {clinicalAlerts.length}
                    </span>
                  )}
                </button>

                {notificationsOpen && (
                  <div className="absolute right-0 mt-2 w-80 max-w-[calc(100vw-1.5rem)] rounded-2xl bg-white border border-[#E2E8F0] shadow-xl p-3 z-50 animate-soft-pop">
                    <div className="flex items-center justify-between px-1 pb-2 border-b border-[#F1F5F9]">
                      <span className="font-heading text-xs font-bold uppercase tracking-wider text-[#0F172A]">
                        Lembretes clínicos
                      </span>
                      <span className="text-[11px] font-semibold text-[#64748B] tabular-nums">
                        {clinicalAlerts.length} item(ns)
                      </span>
                    </div>
                    {clinicalAlerts.length === 0 ? (
                      <div className="py-6 text-center space-y-1.5">
                        <CheckCircle2 className="w-6 h-6 text-[#158055] mx-auto" />
                        <p className="text-xs font-semibold text-[#0F172A]">Tudo em dia hoje</p>
                        <p className="text-[11px] text-[#64748B]">
                          Sem atendimentos ou pendências para agora.
                        </p>
                      </div>
                    ) : (
                      <div className="mt-2 space-y-1.5 max-h-72 overflow-y-auto">
                        {clinicalAlerts.map((al) => (
                          <button
                            key={al.id}
                            type="button"
                            onClick={() => handleNavigate(al.module, al.patientId)}
                            className="w-full p-2.5 rounded-xl bg-[#F8FAFC] hover:bg-[#EFF6FF] border border-[#E2E8F0] text-left transition-colors cursor-pointer"
                          >
                            <p
                              className={`text-[11px] font-bold ${
                                al.tone === 'blue'
                                  ? 'text-[#0B74B8]'
                                  : al.tone === 'yellow'
                                    ? 'text-[#B45309]'
                                    : 'text-[#C95B12]'
                              }`}
                            >
                              {al.title}
                            </p>
                            <p className="text-xs font-semibold text-[#0F172A] truncate mt-0.5">
                              {al.subtitle}
                            </p>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Profile & Settings Menu */}
              <div ref={profileRef} className="relative">
                <button
                  type="button"
                  onClick={() => {
                    setProfileMenuOpen((v) => !v);
                    setNotificationsOpen(false);
                  }}
                  aria-label="Perfil e configurações"
                  aria-expanded={profileMenuOpen}
                  className="min-h-[40px] pl-1.5 pr-2.5 py-1 rounded-xl border border-[#E2E8F0] bg-white hover:bg-[#F8FAFC] inline-flex items-center gap-2 transition-colors cursor-pointer"
                >
                  <span className="w-7 h-7 rounded-lg bg-[#0B74B8] text-white font-heading font-bold text-[11px] flex items-center justify-center shrink-0">
                    {initials || 'PR'}
                  </span>
                  <span className="hidden md:inline text-xs font-semibold text-[#0F172A] max-w-[110px] truncate">
                    {displayName.split(' ')[0]}
                  </span>
                  <ChevronDown className="w-3.5 h-3.5 text-[#64748B]" />
                </button>

                {profileMenuOpen && (
                  <div className="absolute right-0 mt-2 w-64 rounded-2xl bg-white border border-[#E2E8F0] shadow-xl p-3 z-50 animate-soft-pop space-y-2">
                    <div className="px-1 pb-2 border-b border-[#F1F5F9]">
                      <p className="text-xs font-bold text-[#0F172A] truncate">{displayName}</p>
                      <p className="text-[11px] text-[#64748B] truncate">
                        {profile?.specialty || (isAdmin ? 'Administrador principal' : 'Profissional Saluve')}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleNavigate('settings')}
                      className="w-full px-3 py-2 rounded-xl bg-[#F8FAFC] hover:bg-[#EFF6FF] border border-[#E2E8F0] text-xs font-semibold text-[#0F172A] flex items-center gap-2 cursor-pointer transition-colors"
                    >
                      <Settings className="w-3.5 h-3.5 text-[#0B74B8]" />
                      Configurações e perfil
                    </button>

                    <button
                      type="button"
                      onClick={() => setGlobalCalmMode((c) => !c)}
                      className={`w-full px-3 py-2 rounded-xl border text-xs font-semibold flex items-center justify-between cursor-pointer transition-colors ${
                        globalCalmMode
                          ? 'bg-[#ECFDF5] border-[#A7F3D0] text-[#158055]'
                          : 'bg-[#F8FAFC] border-[#E2E8F0] text-[#334155]'
                      }`}
                    >
                      <span className="inline-flex items-center gap-2">
                        <Wind className="w-3.5 h-3.5" />
                        Modo calmo (sensorial)
                      </span>
                      <span className="text-[10px] font-bold">
                        {globalCalmMode ? 'Ativo' : 'Padrão'}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        handleExportFullBackup();
                        setProfileMenuOpen(false);
                      }}
                      className="w-full px-3 py-2 rounded-xl bg-[#F8FAFC] hover:bg-[#EFF6FF] border border-[#E2E8F0] text-xs font-semibold text-[#0F172A] flex items-center gap-2 cursor-pointer transition-colors"
                    >
                      <Download className="w-3.5 h-3.5 text-[#0B74B8]" />
                      Exportar backup JSON
                    </button>

                    {isAdmin && (
                      <button
                        type="button"
                        onClick={() => handleNavigate('admin')}
                        className="w-full px-3 py-2 rounded-xl bg-[#F8FAFC] hover:bg-[#EFF6FF] border border-[#E2E8F0] text-xs font-semibold text-[#0F172A] flex items-center gap-2 cursor-pointer transition-colors"
                      >
                        <ShieldCheck className="w-3.5 h-3.5 text-[#1E3A5F]" />
                        Painel administrativo
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={signOut}
                      className="w-full px-3 py-2 rounded-xl bg-white hover:bg-red-50 border border-[#E2E8F0] hover:border-red-200 text-xs font-semibold text-[#475569] hover:text-red-700 flex items-center gap-2 cursor-pointer transition-colors"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      Sair da conta
                    </button>
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={() => handleNavigate('saluve_play')}
                className={`saluve-btn-tactile min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-white text-xs font-bold whitespace-nowrap cursor-pointer ${
                  activeModule === 'saluve_play'
                    ? 'bg-[#C2410C]'
                    : 'bg-[#EA580C] hover:bg-[#DC4E09]'
                }`}
              >
                <Compass className="w-3.5 h-3.5" />
                <span>Saluve Play</span>
              </button>
            </div>
          </header>
        )}

        <main
          className={`flex-1 w-full max-w-[1460px] mx-auto px-4 py-5 sm:px-6 sm:py-6 lg:px-7 lg:py-6 ${
            isChildProtected ? 'pb-8' : 'pb-nav-safe'
          }`}
        >
          {dataError && (
            <div className="mb-5 px-4 py-3 rounded-xl bg-red-50 border border-red-200 text-sm text-red-700 flex items-center justify-between gap-3">
              <span>{dataError}</span>
              <button onClick={refreshAll} className="text-xs font-bold underline shrink-0">
                Tentar novamente
              </button>
            </div>
          )}

          {loadingData ? (
            <div className="space-y-5">
              <div className="bg-white border border-[#E2E8F0] rounded-2xl p-6 flex items-center gap-4">
                <div className="relative w-12 h-12 flex items-center justify-center shrink-0">
                  <div className="saluve-loader-ring absolute inset-0 rounded-full border-2 border-[#CBD5E1] border-t-[#0B74B8]" />
                  <SaluveLogo size="sm" />
                </div>
                <div className="space-y-1">
                  <p className="font-heading text-sm font-bold text-[#0F172A]">
                    Sincronizando sua rotina clínica…
                  </p>
                  <p className="text-xs text-[#64748B]">
                    Carregando prontuários, agendas e conquistas do Saluve Play.
                  </p>
                </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 animate-pulse">
                <div className="h-36 rounded-2xl bg-white border border-[#E2E8F0] md:col-span-2" />
                <div className="h-36 rounded-2xl bg-white border border-[#E2E8F0]" />
                <div className="h-64 rounded-2xl bg-white border border-[#E2E8F0] md:col-span-3" />
              </div>
            </div>
          ) : (
            <AnimatePresence mode="wait">
              <motion.div
                key={activeModule}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
              >
                {activeModule === 'dashboard' && (
                  <DashboardView
                    userName={displayName}
                    specialty={profile?.specialty}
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
                    libraryItems={libraryItems}
                    onOpenProtectedPlay={handleEnableChildLock}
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
                    isChildLocked={isChildProtected}
                    onToggleChildLock={() =>
                      isChildProtected ? handleRequestAdultUnlock() : handleEnableChildLock()
                    }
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
                {activeModule === 'settings' && (
                  <SettingsView
                    calmMode={globalCalmMode}
                    onToggleCalmMode={() => setGlobalCalmMode((c) => !c)}
                    soundEnabled={soundEnabled}
                    onToggleSound={() => setSoundEnabled((s) => !s)}
                    patientsCount={patients.length}
                    evolutionsCount={evolutions.length}
                    sessionsCount={abaSessions.length}
                    onExportBackup={handleExportFullBackup}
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
      {!isChildProtected && (
        <nav
          aria-label="Navegação rápida"
          className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-white/95 backdrop-blur-xl border-t border-[#E2E8F0] px-2 pt-1 pb-safe no-print"
        >
          <div className="grid grid-cols-5 items-end max-w-md mx-auto">
            {[
              { id: 'dashboard' as NavModule, label: 'Início', icon: Home },
              { id: 'patients' as NavModule, label: 'Pacientes', icon: Users },
              { id: 'saluve_play' as NavModule, label: 'Play', icon: Compass, center: true },
              { id: 'schedule' as NavModule, label: 'Agenda', icon: Calendar },
            ].map((slot) => {
              const Icon = slot.icon;
              const active = activeModule === slot.id;
              if (slot.center) {
                return (
                  <button
                    key={slot.id}
                    onClick={() => handleNavigate(slot.id)}
                    className="flex flex-col items-center justify-end min-h-[44px] -mt-2 focus:outline-none"
                  >
                    <span
                      className={`w-10 h-10 rounded-xl flex items-center justify-center text-white border-2 border-white shadow-md transition-transform ${
                        active ? 'scale-105 bg-[#C2410C]' : 'bg-[#EA580C]'
                      }`}
                    >
                      <Icon className="w-4.5 h-4.5" />
                    </span>
                    <span className="text-[10px] font-bold text-[#EA580C] mt-0.5 leading-none">
                      {slot.label}
                    </span>
                  </button>
                );
              }
              return (
                <button
                  key={slot.id}
                  onClick={() => handleNavigate(slot.id)}
                  className="flex flex-col items-center justify-center min-h-[44px] py-0.5 rounded-xl focus:outline-none"
                >
                  <span
                    className={`p-1 rounded-xl transition-colors ${
                      active ? 'bg-[#EFF6FF] text-[#0B74B8]' : 'text-[#64748B]'
                    }`}
                  >
                    <Icon className="w-4.5 h-4.5" />
                  </span>
                  <span
                    className={`text-[10px] font-semibold mt-0.5 leading-none ${
                      active ? 'text-[#0F172A]' : 'text-[#64748B]'
                    }`}
                  >
                    {slot.label}
                  </span>
                </button>
              );
            })}
            <button
              onClick={() => setMobileMenuOpen(true)}
              className="flex flex-col items-center justify-center min-h-[44px] py-0.5 rounded-xl focus:outline-none"
            >
              <span className="p-1 rounded-xl text-[#64748B]">
                <Menu className="w-4.5 h-4.5" />
              </span>
              <span className="text-[10px] font-semibold mt-0.5 leading-none text-[#64748B]">Mais</span>
            </button>
          </div>
        </nav>
      )}

      {/* Adult Confirmation Gate to Leave Protected Child Mode */}
      {unlockModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-[#0F172A]/55 backdrop-blur-xs flex items-center justify-center p-4 no-print"
          role="dialog"
          aria-modal="true"
          aria-labelledby="adult-gate-title"
        >
          <form
            onSubmit={handleConfirmAdultUnlock}
            className="bg-white border border-[#E2E8F0] rounded-2xl p-6 max-w-sm w-full space-y-4 shadow-2xl animate-soft-pop"
          >
            <div className="flex items-center gap-3">
              <span className="w-10 h-10 rounded-xl bg-[#EFF6FF] text-[#0B74B8] flex items-center justify-center shrink-0">
                <Lock className="w-5 h-5" />
              </span>
              <div>
                <h2 id="adult-gate-title" className="font-heading text-base font-bold text-[#0F172A]">
                  Área do profissional
                </h2>
                <p className="text-xs text-[#64748B]">
                  Confirme para sair do Modo Criança e retornar ao painel clínico.
                </p>
              </div>
            </div>
            <label className="block space-y-1.5">
              <span className="text-xs font-semibold text-[#0F172A]">
                Quanto é {unlockChallenge.a} + {unlockChallenge.b}?
              </span>
              <input
                type="number"
                inputMode="numeric"
                autoFocus
                required
                value={unlockAnswer}
                onChange={(e) => {
                  setUnlockAnswer(e.target.value);
                  setUnlockError(false);
                }}
                placeholder="Digite o resultado"
                className="saluve-input w-full px-3.5 py-2.5 text-sm"
              />
            </label>
            {unlockError && (
              <p className="text-xs font-semibold text-[#C95B12]">
                Resposta incorreta. Tente novamente.
              </p>
            )}
            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setUnlockModalOpen(false)}
                className="min-h-[44px] px-4 py-2 rounded-xl border border-[#CBD5E1] text-xs font-semibold text-[#475569] hover:text-[#0F172A] cursor-pointer"
              >
                Continuar jogando
              </button>
              <button
                type="submit"
                className="min-h-[44px] px-4 py-2 rounded-xl bg-[#0F172A] hover:bg-[#1E293B] text-white text-xs font-semibold cursor-pointer"
              >
                Acessar painel
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

export default function App() {
  const isolatedPreview =
    new URLSearchParams(window.location.search).get('preview') === 'isolated';

  if (isolatedPreview) {
    return (
      <ErrorBoundary>
        <DemoPreview />
      </ErrorBoundary>
    );
  }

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
