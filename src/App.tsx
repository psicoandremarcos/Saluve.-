import WhatsAppPanel from './components/WhatsAppPanel';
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
  FileCheck2, FolderOpen,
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
  X, MessageCircle } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { AuthProvider, useAuth } from './context/AuthContext';
import { AuthGate } from './components/AuthGate';
import AtendimentoSessionBar, { type AtendimentoSession } from './components/AtendimentoSession';
import { ErrorBoundary } from './components/ErrorBoundary';
import { SaluveLogo } from './components/SaluveLogo';
import { DashboardView } from './components/DashboardView';
import { PatientsView } from './components/PatientsView';
import { AnamnesisView } from './components/AnamnesisView';
import { SaluvePlayView } from './components/SaluvePlayView';
import { ScreeningsView } from './components/ScreeningsView';
import { AdminPanel } from './components/AdminPanel';
import { BillingAccessGate, BillingPortal } from './components/BillingPortal';
import { SettingsView } from './components/SettingsView';
import ReportGeneratorView from './components/ReportGeneratorView';
import DocumentosView from './components/DocumentosView';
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
import {
  getAtendimentoFeatureState,
  isAtendimentoFeatureEnabled,
  resolvePatientSelection,
} from './lib/atendimentoFeature';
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
  icon: React.ComponentType<{ className?: string; style?: React.CSSProperties }>;
  group: 'main' | 'clinical' | 'play' | 'ops' | 'admin';
  accent: string;
  activeBg: string;
  activeText?: string;
}

const NAV_ITEMS: NavItemDef[] = [
  { id: 'dashboard', label: 'Início', icon: Home, group: 'main', accent: '#21B8A8', activeBg: 'bg-[#21B8A8] text-[#0D2E33]' },
  { id: 'patients', label: 'Pacientes', icon: Users, group: 'main', accent: '#3978F6', activeBg: 'bg-[#3978F6] text-white' },
  { id: 'anamnesis', label: 'Anamnese', icon: ClipboardList, group: 'clinical', accent: '#21B8A8', activeBg: 'bg-[#21B8A8] text-[#0D2E33]' },
  { id: 'evaluations', label: 'Avaliação psicopedagógica', shortLabel: 'Avaliação', icon: Layers, group: 'clinical', accent: '#9670E8', activeBg: 'bg-[#9670E8] text-white' },
  { id: 'interventions', label: 'Intervenção', icon: Target, group: 'clinical', accent: '#A8D94D', activeBg: 'bg-[#A8D94D] text-[#123F46]' },
  { id: 'aba', label: 'Módulo ABA', shortLabel: 'ABA', icon: TrendingUp, group: 'clinical', accent: '#55C5E8', activeBg: 'bg-[#55C5E8] text-[#123F46]' },
  { id: 'saluve_play', label: 'Saluve Play', shortLabel: 'Play', icon: Compass, group: 'play', accent: '#FF9848', activeBg: 'bg-gradient-to-r from-[#FF6F61] to-[#FF9848] text-white' },
  { id: 'screenings', label: 'Rastreamento', icon: Activity, group: 'clinical', accent: '#FF6F61', activeBg: 'bg-[#FF6F61] text-white' },
  { id: 'evolutions', label: 'Evolução e relatórios', shortLabel: 'Evoluções', icon: FileText, group: 'ops', accent: '#55C5E8', activeBg: 'bg-[#55C5E8] text-[#123F46]' },
  { id: 'reports_generator', label: 'Pareceres', icon: FileCheck2, group: 'ops', accent: '#3978F6', activeBg: 'bg-[#3978F6] text-white' },
  { id: 'documents', label: 'Documentos clínicos', shortLabel: 'Documentos', icon: FolderOpen, group: 'ops', accent: '#21B8A8', activeBg: 'bg-[#21B8A8] text-[#0D2E33]' },
  { id: 'schedule', label: 'Agenda', icon: Calendar, group: 'ops', accent: '#FF9848', activeBg: 'bg-[#FF9848] text-[#123F46]' },
  { id: 'finance', label: 'Financeiro', icon: Wallet, group: 'ops', accent: '#A8D94D', activeBg: 'bg-[#A8D94D] text-[#123F46]' },
  { id: 'whatsapp', label: 'WhatsApp', icon: MessageCircle, group: 'ops', accent: '#21B8A8', activeBg: 'bg-[#21B8A8] text-[#0D2E33]' }, { id: 'library', label: 'Biblioteca', icon: BookOpen, group: 'ops', accent: '#FFD34E', activeBg: 'bg-[#FFD34E] text-[#123F46]' },
  { id: 'settings', label: 'Configurações', icon: Settings, group: 'admin', accent: '#55C5E8', activeBg: 'bg-[#21B8A8] text-[#0D2E33]' },
  { id: 'billing', label: 'Meu Plano e Pagamentos', shortLabel: 'Meu Plano', icon: Wallet, group: 'admin', accent: '#21B8A8', activeBg: 'bg-[#21B8A8] text-[#0D2E33]' },
];

const ADMIN_ITEM: NavItemDef = {
  id: 'admin',
  label: 'Administração',
  icon: ShieldCheck,
  group: 'admin',
  accent: '#FFD34E',
  activeBg: 'bg-[#FFD34E] text-[#123F46]',
};

const GROUP_META: { key: NavItemDef['group']; label: string }[] = [
  { key: 'main', label: 'Principal' },
  { key: 'clinical', label: 'Clínica & ABA' },
  { key: 'play', label: 'Ambiente Lúdico' },
  { key: 'ops', label: 'Rotina & Documentos' },
  { key: 'admin', label: 'Conta & Sistema' },
];

const ATENDIMENTO_ENABLED = isAtendimentoFeatureEnabled(
  import.meta.env.VITE_ATENDIMENTO_ENABLED
);

function SaluveWorkspace() {
  const { firebaseUser, profile, isAdmin, isApproved, signOut } = useAuth();
  const [activeModule, setActiveModule] = useState<NavModule>('dashboard');
  const [focusedPatientId, setFocusedPatientId] = useState<string | null>(null);
  const [atendimentoSession, setAtendimentoSession] = useState<AtendimentoSession | null>(null);
  const [pendingPatientId, setPendingPatientId] = useState<string | null>(null);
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
  const atendimentoFeatureState = getAtendimentoFeatureState(
    ATENDIMENTO_ENABLED,
    atendimentoSession?.patientId ?? null,
    focusedPatientId
  );

  const refreshAll = useCallback(async () => {
    if (!uid || !isApproved) return;
    setDataError(null);
    try {
      const pats = await listScopedCollection<Omit<Patient, 'id'>>('patients', uid, isAdmin);
      const accessiblePatientIds = pats.map((patient) => patient.id);
      const [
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
        listScopedCollection<Omit<Anamnesis, 'id'>>('anamneses', uid, isAdmin, 200, accessiblePatientIds),
        listScopedCollection<Omit<Evaluation, 'id'>>('evaluations', uid, isAdmin, 200, accessiblePatientIds),
        listScopedCollection<Omit<Intervention, 'id'>>('interventions', uid, isAdmin, 200, accessiblePatientIds),
        listScopedCollection<Omit<AbaProgram, 'id'>>('aba_programs', uid, isAdmin, 200, accessiblePatientIds),
        listScopedCollection<Omit<AbaSession, 'id'>>('aba_sessions', uid, isAdmin, 200, accessiblePatientIds),
        listScopedCollection<Omit<SaluvePet, 'patientId'>>('pets', uid, isAdmin, 200, accessiblePatientIds),
        listScopedCollection<Omit<PetFeedLog, 'id'>>('pet_feeds', uid, isAdmin, 200, accessiblePatientIds),
        listScopedCollection<Omit<MissionLog, 'id'>>('mission_logs', uid, isAdmin, 200, accessiblePatientIds),
        listScopedCollection<Omit<Screening, 'id'>>('screenings', uid, isAdmin, 200, accessiblePatientIds),
        listScopedCollection<Omit<Evolution, 'id'>>('evolutions', uid, isAdmin, 200, accessiblePatientIds),
        listScopedCollection<Omit<Appointment, 'id'>>('appointments', uid, isAdmin, 200, accessiblePatientIds),
        listScopedCollection<Omit<FinancialEntry, 'id'>>('financial_entries', uid, isAdmin, 200, accessiblePatientIds),
        listScopedCollection<Omit<LibraryItem, 'id'>>('library_items', uid, isAdmin, 200, accessiblePatientIds),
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

  const applyPatientSelection = (patientId: string | null) => {
    const selection = resolvePatientSelection(
      ATENDIMENTO_ENABLED,
      atendimentoSession?.patientId ?? null,
      focusedPatientId,
      pendingPatientId,
      patientId
    );
    setFocusedPatientId(selection.focusedPatientId);
    setPendingPatientId(selection.pendingPatientId);
  };

  const handleNavigate = (module: NavModule, patientId?: string) => {
    setActiveModule(module);
    if (module !== 'saluve_play') {
      setChildLockActive(false);
    }
    if (patientId !== undefined) applyPatientSelection(patientId);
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
    <div className="h-full flex flex-col bg-[#123F46] text-white border-r border-[#0D2E33] shadow-[10px_0_32px_-20px_rgba(12,45,51,0.55)]">
      {/* Brand Header */}
      <div className="px-4 h-16 bg-gradient-to-r from-[#0D2E33] via-[#123F46] to-[#155B52] border-b border-white/10 flex items-center justify-between gap-2 shrink-0">
        <button
          type="button"
          onClick={() => handleNavigate('dashboard')}
          className="flex items-center gap-3 focus:outline-none group cursor-pointer"
          aria-label="Ir para o início Saluve"
        >
          <span className="w-10 h-10 rounded-2xl bg-white p-1.5 flex items-center justify-center shadow-[0_6px_16px_-6px_rgba(0,0,0,0.4)] transition-transform group-hover:scale-105">
            <SaluveLogo size="sm" />
          </span>
          <span className="text-left">
            <span className="block font-display text-[1.2rem] font-bold tracking-tight text-white leading-none">
              Saluve
            </span>
            <span className="block text-[10px] font-semibold text-[#55C5E8] mt-1 leading-none tracking-wide">
              Clínica &amp; Saluve Play
            </span>
          </span>
        </button>
        <button
          type="button"
          onClick={() => setMobileMenuOpen(false)}
          className="lg:hidden min-h-[44px] min-w-[44px] rounded-xl bg-white/10 hover:bg-white/20 text-white inline-flex items-center justify-center cursor-pointer"
          aria-label="Fechar menu"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Grouped Navigation */}
      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-4" aria-label="Menu principal">
        {GROUP_META.map((grp) => {
          const items = allNavItems.filter((i) => i.group === grp.key);
          if (items.length === 0) return null;
          return (
            <div key={grp.key} className="space-y-1">
              <p className="px-3 text-[10px] font-bold tracking-widest uppercase text-[#8BC3C8] pb-1">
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
                    className={`relative w-full min-h-[42px] flex items-center gap-2.5 px-3 py-2 rounded-xl text-[13px] transition-all text-left whitespace-nowrap cursor-pointer ${
                      active
                        ? `${item.activeBg} font-bold shadow-[0_8px_18px_-10px_rgba(0,0,0,0.45)]`
                        : isPlayItem
                          ? 'bg-[#FF6F61]/18 text-[#FFE4CE] hover:bg-[#FF6F61]/30 border border-[#FF9848]/40 font-semibold'
                          : 'text-[#DCECEB] hover:bg-white/10 hover:text-white font-medium'
                    }`}
                  >
                    <span
                      className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 transition-colors ${
                        active ? 'bg-black/12' : 'bg-white/10'
                      }`}
                    >
                      <Icon
                        className="w-4 h-4 shrink-0"
                        style={!active ? { color: item.accent } : undefined}
                      />
                    </span>
                    <span className="truncate flex-1">{item.label}</span>
                    {isPlayItem && !active && (
                      <Sparkles className="w-3.5 h-3.5 text-[#FFD34E] shrink-0" />
                    )}
                  </button>
                );
              })}
            </div>
          );
        })}
      </nav>

      {/* Profile Footer */}
      <div className="p-3.5 m-3 mt-1 rounded-2xl bg-[#0D2E33] border border-white/12 space-y-2.5">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#21B8A8] to-[#55C5E8] text-[#0D2E33] font-display font-bold text-xs flex items-center justify-center shrink-0 shadow-sm">
            {initials || 'PR'}
          </div>
          <div className="min-w-0">
            <p className="text-xs font-bold text-white truncate">{displayName}</p>
            <p className="text-[11px] text-[#9DD5D2] truncate">
              {profile?.specialty || (isAdmin ? 'Administrador' : 'Profissional')}
            </p>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-1.5">
          <button
            type="button"
            onClick={handleExportFullBackup}
            className="min-h-[38px] flex items-center justify-center gap-1.5 py-1.5 px-2 rounded-xl bg-white/10 border border-white/15 hover:bg-[#21B8A8] hover:text-[#0D2E33] text-[11px] font-bold text-white transition-colors cursor-pointer"
            title="Exportar backup JSON"
          >
            <Download className="w-3.5 h-3.5" />
            Backup
          </button>
          <button
            type="button"
            onClick={async () => { setAtendimentoSession(null); setFocusedPatientId(null); setPendingPatientId(null); setActiveModule('dashboard'); await signOut(); }}
            className="min-h-[38px] flex items-center justify-center gap-1.5 py-1.5 px-2 rounded-xl bg-white/10 border border-white/15 hover:bg-[#FF6F61] text-[11px] font-bold text-white transition-colors cursor-pointer"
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
      className={`saluve-shell min-h-screen relative flex text-[#183C40] ${
        isPlayEnvironment ? 'saluve-play-bg' : 'saluve-bg'
      } ${globalCalmMode ? 'mascot-calm-mode' : ''}`}
    >
      {/* Desktop Sidebar (hidden when Child Lock is active) */}
      {!isChildProtected && (
        <aside className="hidden lg:block w-[262px] shrink-0 sticky top-0 h-screen no-print z-20">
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
              className="fixed inset-0 bg-[#0D2E33]/55 backdrop-blur-xs z-40 lg:hidden no-print"
            />
            <motion.aside
              initial={{ x: -290 }}
              animate={{ x: 0 }}
              exit={{ x: -290 }}
              transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
              className="fixed inset-y-0 left-0 w-[278px] z-50 lg:hidden no-print"
            >
              {SidebarContent}
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      {/* Main Content */}
      <div className="relative z-10 flex-1 min-w-0 flex flex-col">
        {isChildProtected ? (
          <header className="sticky top-0 z-30 h-14 px-4 sm:px-6 bg-[#123F46] text-white border-b border-white/15 flex items-center justify-between gap-3 no-print shadow-md">
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="w-8 h-8 rounded-xl bg-gradient-to-br from-[#FF6F61] to-[#FF9848] text-white flex items-center justify-center shrink-0">
                <Compass className="w-4 h-4" />
              </span>
              <span className="font-display font-bold text-base text-white whitespace-nowrap truncate">
                Saluve Play · Ambiente Infantil
              </span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setSoundEnabled((s) => !s)}
                aria-label={soundEnabled ? 'Silenciar sons' : 'Ativar sons'}
                className="min-h-[44px] min-w-[44px] rounded-xl bg-white/12 hover:bg-white/20 text-white inline-flex items-center justify-center cursor-pointer"
              >
                {soundEnabled ? <Volume2 className="w-4 h-4 text-[#FFD34E]" /> : <VolumeX className="w-4 h-4" />}
              </button>
              <button
                type="button"
                onClick={handleRequestAdultUnlock}
                className="min-h-[44px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#FFD34E] hover:bg-[#ffdc6d] text-[#123F46] text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Lock className="w-3.5 h-3.5" />
                <span>Área do profissional</span>
              </button>
            </div>
          </header>
        ) : (
          <header className="sticky top-0 z-30 h-16 px-4 sm:px-6 lg:px-8 bg-[#123F46] text-white border-b border-white/10 shadow-[0_6px_22px_-12px_rgba(12,45,51,0.45)] flex items-center justify-between gap-3 no-print">
            {/* Left: Menu + Crisp Breadcrumb + Module Color Indicator + Focused Patient */}
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                className="lg:hidden min-h-[44px] min-w-[44px] rounded-xl bg-[#21B8A8] text-[#0D2E33] inline-flex items-center justify-center shadow-sm cursor-pointer"
                aria-label="Abrir menu completo"
              >
                <Menu className="w-5 h-5" />
              </button>
              <nav aria-label="Localização atual" className="flex items-center gap-2 min-w-0 text-sm">
                <button
                  type="button"
                  onClick={() => handleNavigate('dashboard')}
                  className="font-heading font-semibold text-[#9ED8DC] hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Saluve
                </button>
                <span className="text-white/35" aria-hidden="true">
                  /
                </span>
                <span className="inline-flex items-center gap-2 font-heading font-bold text-white truncate">
                  <span
                    className="w-2.5 h-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: activeNavDef.accent }}
                    aria-hidden="true"
                  />
                  <span className="truncate">{activeNavDef.label}</span>
                </span>
              </nav>
              {focusedPatient && activeModule !== 'dashboard' && (
                <div className="hidden md:inline-flex items-center gap-1.5 pl-2.5 pr-1.5 py-1 rounded-xl bg-white/12 border border-white/20 text-xs font-medium text-white">
                  <span className="text-[#A8DCE0]">Paciente:</span>
                  <span className="max-w-[140px] truncate font-bold">{focusedPatient.name}</span>
                  <button
                    type="button"
                    onClick={() => setFocusedPatientId(null)}
                    aria-label="Limpar seleção de paciente"
                    className="p-0.5 rounded-lg text-[#A8DCE0] hover:text-[#123F46] hover:bg-white cursor-pointer"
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
                  className="min-h-[40px] min-w-[40px] rounded-xl bg-white/12 hover:bg-white/22 text-white inline-flex items-center justify-center transition-colors cursor-pointer"
                  title={soundEnabled ? 'Som ativo' : 'Som silenciado'}
                >
                  {soundEnabled ? (
                    <Volume2 className="w-4 h-4 text-[#FFD34E]" />
                  ) : (
                    <VolumeX className="w-4 h-4 text-white/75" />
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
                  className="relative min-h-[40px] min-w-[40px] rounded-xl bg-white/12 hover:bg-white/22 text-white inline-flex items-center justify-center transition-colors cursor-pointer"
                >
                  <Bell className="w-4 h-4" />
                  {clinicalAlerts.length > 0 && (
                    <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-[#FF6F61] text-white text-[10px] font-bold tabular-nums flex items-center justify-center ring-2 ring-[#123F46]">
                      {clinicalAlerts.length}
                    </span>
                  )}
                </button>

                {notificationsOpen && (
                  <div className="absolute right-0 mt-2 w-80 max-w-[calc(100vw-1.5rem)] rounded-2xl bg-white border border-[#CFE0DC] text-[#183C40] shadow-[0_22px_48px_-16px_rgba(18,63,70,0.36)] p-3 z-50 animate-soft-pop">
                    <div className="flex items-center justify-between px-1 pb-2 border-b border-[#E3ECE9]">
                      <span className="font-heading text-xs font-bold text-[#123F46]">
                        Lembretes clínicos
                      </span>
                      <span className="text-[11px] font-bold text-[#155B52] tabular-nums">
                        {clinicalAlerts.length} item(ns)
                      </span>
                    </div>
                    {clinicalAlerts.length === 0 ? (
                      <div className="py-6 text-center space-y-1.5">
                        <CheckCircle2 className="w-6 h-6 text-[#21B8A8] mx-auto" />
                        <p className="text-xs font-bold text-[#123F46]">Tudo em dia hoje</p>
                        <p className="text-[11px] text-[#5A7679]">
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
                            className={`w-full p-2.5 rounded-xl border text-left transition-colors cursor-pointer ${
                              al.tone === 'blue'
                                ? 'bg-[#EEF4FF] border-[#B6CCF9] hover:bg-[#DFEAFE]'
                                : al.tone === 'yellow'
                                  ? 'bg-[#F2ECFF] border-[#CBB6F7] hover:bg-[#E7DDFD]'
                                  : 'bg-[#FFF0EB] border-[#FFB8A9] hover:bg-[#FFE3DA]'
                            }`}
                          >
                            <p
                              className={`text-[11px] font-bold ${
                                al.tone === 'blue'
                                  ? 'text-[#255ED1]'
                                  : al.tone === 'yellow'
                                    ? 'text-[#6641BC]'
                                    : 'text-[#C43A32]'
                              }`}
                            >
                              {al.title}
                            </p>
                            <p className="text-xs font-semibold text-[#183C40] truncate mt-0.5">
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
                  className="min-h-[40px] pl-1.5 pr-2.5 py-1 rounded-xl bg-white/12 hover:bg-white/22 text-white inline-flex items-center gap-2 transition-colors cursor-pointer"
                >
                  <span className="w-7 h-7 rounded-lg bg-[#21B8A8] text-[#0D2E33] font-display font-bold text-[11px] flex items-center justify-center shrink-0">
                    {initials || 'PR'}
                  </span>
                  <span className="hidden md:inline text-xs font-bold text-white max-w-[110px] truncate">
                    {displayName.split(' ')[0]}
                  </span>
                  <ChevronDown className="w-3.5 h-3.5 text-[#9ED8DC]" />
                </button>

                {profileMenuOpen && (
                  <div className="absolute right-0 mt-2 w-64 rounded-2xl bg-white border border-[#CFE0DC] text-[#183C40] shadow-[0_22px_48px_-16px_rgba(18,63,70,0.36)] p-3 z-50 animate-soft-pop space-y-2">
                    <div className="px-1 pb-2 border-b border-[#E3ECE9]">
                      <p className="text-xs font-bold text-[#123F46] truncate">{displayName}</p>
                      <p className="text-[11px] text-[#5A7679] truncate">
                        {profile?.specialty || (isAdmin ? 'Administrador principal' : 'Profissional Saluve')}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleNavigate('settings')}
                      className="w-full px-3 py-2 rounded-xl bg-[#EEF5F4] hover:bg-[#DEF0ED] text-xs font-bold text-[#123F46] flex items-center gap-2 cursor-pointer transition-colors"
                    >
                      <Settings className="w-3.5 h-3.5 text-[#21B8A8]" />
                      Configurações e perfil
                    </button>

                    <button
                      type="button"
                      onClick={() => setGlobalCalmMode((c) => !c)}
                      className={`w-full px-3 py-2 rounded-xl border text-xs font-bold flex items-center justify-between cursor-pointer transition-colors ${
                        globalCalmMode
                          ? 'bg-[#E4F8F5] border-[#21B8A8] text-[#123F46]'
                          : 'bg-[#F3F6F4] border-[#D4DFDC] text-[#385558]'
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
                      className="w-full px-3 py-2 rounded-xl bg-[#EEF4FF] hover:bg-[#DFEAFE] text-xs font-bold text-[#183E8A] flex items-center gap-2 cursor-pointer transition-colors"
                    >
                      <Download className="w-3.5 h-3.5 text-[#3978F6]" />
                      Exportar backup JSON
                    </button>

                    {isAdmin && (
                      <button
                        type="button"
                        onClick={() => handleNavigate('admin')}
                        className="w-full px-3 py-2 rounded-xl bg-[#F2ECFF] hover:bg-[#E7DDFD] text-xs font-bold text-[#482B8A] flex items-center gap-2 cursor-pointer transition-colors"
                      >
                        <ShieldCheck className="w-3.5 h-3.5 text-[#9670E8]" />
                        Painel administrativo
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={async () => { setAtendimentoSession(null); setFocusedPatientId(null); setPendingPatientId(null); setActiveModule('dashboard'); await signOut(); }}
                      className="w-full px-3 py-2 rounded-xl bg-[#FFF0EE] hover:bg-[#FFDED9] text-xs font-bold text-[#C43A32] flex items-center gap-2 cursor-pointer transition-colors"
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
                    ? 'bg-gradient-to-r from-[#E25446] to-[#E27A2B]'
                    : 'bg-gradient-to-r from-[#FF6F61] to-[#FF9848]'
                }`}
              >
                <Compass className="w-3.5 h-3.5" />
                <span>Saluve Play</span>
              </button>
            </div>
          </header>
        )}

        <main
          className={`flex-1 w-full max-w-[1440px] mx-auto px-4 py-5 sm:px-6 sm:py-6 lg:px-8 lg:py-7 ${
            isChildProtected ? 'pb-8' : 'pb-nav-safe'
          }`}
        >
          {dataError && (
            <div className="mb-5 px-4 py-3 rounded-2xl saluve-state-error text-sm font-medium flex items-center justify-between gap-3">
              <span>{dataError}</span>
              <button onClick={refreshAll} className="text-xs font-bold underline shrink-0 cursor-pointer">
                Tentar novamente
              </button>
            </div>
          )}

          {loadingData ? (
            <div className="space-y-5">
              <div className="bg-gradient-to-r from-[#123F46] to-[#155B52] text-white rounded-2xl p-6 flex items-center gap-4 shadow-lg">
                <div className="relative w-12 h-12 flex items-center justify-center shrink-0">
                  <div className="saluve-loader-ring absolute inset-0 rounded-full border-3 border-white/25 border-t-[#FFD34E]" />
                  <div className="w-8 h-8 rounded-lg bg-white p-1 flex items-center justify-center">
                    <SaluveLogo size="sm" />
                  </div>
                </div>
                <div className="space-y-1">
                  <p className="font-heading text-sm font-bold text-white">
                    Sincronizando sua rotina clínica…
                  </p>
                  <p className="text-xs text-[#A8DCE0]">
                    Carregando prontuários, agendas e conquistas do Saluve Play.
                  </p>
                </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 animate-pulse">
                <div className="h-36 rounded-2xl bg-[#DDF0EC] md:col-span-2" />
                <div className="h-36 rounded-2xl bg-[#E6E2F9]" />
                <div className="h-64 rounded-2xl bg-[#E8F1FE] md:col-span-3" />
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
                {atendimentoFeatureState.showSessionControls && uid && <AtendimentoSessionBar uid={uid} email={firebaseUser?.email || ''} professionalName={displayName} patients={patients} session={atendimentoSession} showStart={['patients','anamnesis','evaluations','interventions','aba','screenings','evolutions','reports_generator','documents'].includes(activeModule) || !!pendingPatientId} pendingPatientId={pendingPatientId} onPendingChange={setPendingPatientId} onActivated={(sess) => { setAtendimentoSession(sess); setFocusedPatientId(sess.patientId); setPendingPatientId(null); setActiveModule('patients'); }} onClosed={() => { setAtendimentoSession(null); setFocusedPatientId(null); setPendingPatientId(null); setActiveModule('dashboard'); }} />}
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
                    selectedPatientId={atendimentoFeatureState.clinicalPatientId}
                    onSelectPatient={applyPatientSelection}
                    onNavigateModule={(mod, patId) => handleNavigate(mod, patId)}
                    onRefresh={refreshAll}
                  />
                )}
                {activeModule === 'anamnesis' && atendimentoFeatureState.canOpenClinicalModules && (
                  <AnamnesisView
                    ownerUid={uid}
                    patients={patients}
                    anamneses={anamneses}
                    initialPatientId={atendimentoFeatureState.clinicalPatientId}
                    onRefresh={refreshAll}
                  />
                )}
                {activeModule === 'evaluations' && atendimentoFeatureState.canOpenClinicalModules && (
                  <EvaluationsView
                    ownerUid={uid}
                    patients={patients}
                    evaluations={evaluations}
                    initialPatientId={atendimentoFeatureState.clinicalPatientId}
                    onRefresh={refreshAll}
                  />
                )}
                {activeModule === 'interventions' && atendimentoFeatureState.canOpenClinicalModules && (
                  <InterventionsView
                    ownerUid={uid}
                    patients={patients}
                    interventions={interventions}
                    initialPatientId={atendimentoFeatureState.clinicalPatientId}
                    onOpenPlay={(patId) => handleNavigate('saluve_play', patId)}
                    onRefresh={refreshAll}
                  />
                )}
                {activeModule === 'aba' && atendimentoFeatureState.canOpenClinicalModules && (
                  <AbaView
                    ownerUid={uid}
                    patients={patients}
                    programs={abaPrograms}
                    sessions={abaSessions}
                    initialPatientId={atendimentoFeatureState.clinicalPatientId}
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
                    initialPatientId={atendimentoFeatureState.clinicalPatientId}
                    isChildLocked={isChildProtected}
                    onToggleChildLock={() =>
                      isChildProtected ? handleRequestAdultUnlock() : handleEnableChildLock()
                    }
                    onRefresh={refreshAll}
                  />
                )}
                {activeModule === 'screenings' && atendimentoFeatureState.canOpenClinicalModules && (
                  <ScreeningsView
                    professionalName={displayName}
                    ownerUid={uid}
                    patients={patients}
                    screenings={screenings}
                    anamneses={anamneses}
                    initialPatientId={atendimentoFeatureState.clinicalPatientId}
                    onRefresh={refreshAll}
                  />
                )}
                {activeModule === 'evolutions' && atendimentoFeatureState.canOpenClinicalModules && (
                  <EvolutionsView
                    ownerUid={uid}
                    patients={patients}
                    evolutions={evolutions}
                    initialPatientId={atendimentoFeatureState.clinicalPatientId}
                    onOpenReportGenerator={(patId) => handleNavigate('reports_generator', patId)}
                    onRefresh={refreshAll}
                  />
                )}
                {activeModule === 'documents' && atendimentoFeatureState.canOpenClinicalModules && (
            <DocumentosView ownerUid={uid || ''} patients={patients} />
          )}
          {activeModule === 'reports_generator' && atendimentoFeatureState.canOpenClinicalModules && (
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
                    initialPatientId={atendimentoFeatureState.clinicalPatientId}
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
                {activeModule === 'whatsapp' && <WhatsAppPanel />} {activeModule === 'finance' && (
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
                {activeModule === 'billing' && <BillingPortal />}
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

      {/* Mobile Bottom Dock Navigation — Verde-petróleo + acesso a todos os módulos via Mais */}
      {!isChildProtected && (
        <nav
          aria-label="Navegação rápida"
          className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-[#123F46] text-white border-t border-white/12 px-2 pt-1.5 pb-safe no-print shadow-[0_-10px_28px_-14px_rgba(12,45,51,0.5)]"
        >
          <div className="grid grid-cols-5 items-end max-w-md mx-auto">
            {[
              { id: 'dashboard' as NavModule, label: 'Início', icon: Home, accent: '#21B8A8' },
              { id: 'patients' as NavModule, label: 'Pacientes', icon: Users, accent: '#3978F6' },
              { id: 'saluve_play' as NavModule, label: 'Play', icon: Compass, center: true, accent: '#FF9848' },
              { id: 'schedule' as NavModule, label: 'Agenda', icon: Calendar, accent: '#FFD34E' },
            ].map((slot) => {
              const Icon = slot.icon;
              const active = activeModule === slot.id;
              if (slot.center) {
                return (
                  <button
                    key={slot.id}
                    onClick={() => handleNavigate(slot.id)}
                    className="flex flex-col items-center justify-end min-h-[44px] -mt-3 focus:outline-none cursor-pointer"
                  >
                    <span
                      className={`w-11 h-11 rounded-2xl flex items-center justify-center text-white border-2 border-[#123F46] shadow-lg transition-transform ${
                        active
                          ? 'scale-105 bg-gradient-to-br from-[#FF6F61] to-[#FFD34E]'
                          : 'bg-gradient-to-br from-[#FF6F61] to-[#FF9848]'
                      }`}
                    >
                      <Icon className="w-5 h-5" />
                    </span>
                    <span className="text-[10px] font-bold text-[#FFD34E] mt-0.5 leading-none">
                      {slot.label}
                    </span>
                  </button>
                );
              }
              return (
                <button
                  key={slot.id}
                  onClick={() => handleNavigate(slot.id)}
                  className="flex flex-col items-center justify-center min-h-[44px] py-0.5 rounded-xl focus:outline-none cursor-pointer"
                >
                  <span
                    className={`p-1.5 rounded-xl transition-colors ${
                      active ? 'bg-white/15' : 'text-[#A6D3D6]'
                    }`}
                  >
                    <Icon
                      className="w-4.5 h-4.5"
                      style={active ? { color: slot.accent } : undefined}
                    />
                  </span>
                  <span
                    className={`text-[10px] font-bold mt-0.5 leading-none ${
                      active ? 'text-white' : 'text-[#A6D3D6]'
                    }`}
                  >
                    {slot.label}
                  </span>
                </button>
              );
            })}
            <button
              onClick={() => setMobileMenuOpen(true)}
              className="flex flex-col items-center justify-center min-h-[44px] py-0.5 rounded-xl focus:outline-none cursor-pointer"
            >
              <span className="p-1.5 rounded-xl text-[#A6D3D6]">
                <Menu className="w-4.5 h-4.5" />
              </span>
              <span className="text-[10px] font-bold mt-0.5 leading-none text-[#A6D3D6]">Mais</span>
            </button>
          </div>
        </nav>
      )}

      {/* Adult Confirmation Gate to Leave Protected Child Mode */}
      {unlockModalOpen && (
        <div
          className="fixed inset-0 z-50 saluve-modal-backdrop flex items-center justify-center p-4 no-print"
          role="dialog"
          aria-modal="true"
          aria-labelledby="adult-gate-title"
        >
          <form
            onSubmit={handleConfirmAdultUnlock}
            className="bg-white border-2 border-[#21B8A8] rounded-3xl p-6 max-w-sm w-full space-y-4 shadow-[0_26px_58px_-20px_rgba(18,63,70,0.48)] animate-soft-pop"
          >
            <div className="flex items-center gap-3">
              <span className="w-11 h-11 rounded-2xl bg-gradient-to-br from-[#123F46] to-[#21B8A8] text-white flex items-center justify-center shrink-0">
                <Lock className="w-5 h-5" />
              </span>
              <div>
                <h2 id="adult-gate-title" className="font-heading text-base font-bold text-[#123F46]">
                  Área do profissional
                </h2>
                <p className="text-xs text-[#5A7679]">
                  Confirme para sair do Modo Criança e retornar ao painel clínico.
                </p>
              </div>
            </div>
            <label className="block space-y-1.5">
              <span className="text-xs font-bold text-[#183C40]">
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
              <p className="text-xs font-bold text-[#C43A32]">
                Resposta incorreta. Tente novamente.
              </p>
            )}
            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setUnlockModalOpen(false)}
                className="min-h-[44px] px-4 py-2 rounded-xl border-2 border-[#C6D5D2] text-xs font-bold text-[#183C40] hover:bg-[#EDF2EF] cursor-pointer"
              >
                Continuar jogando
              </button>
              <button
                type="submit"
                className="saluve-btn-tactile min-h-[44px] px-4 py-2 rounded-xl bg-gradient-to-r from-[#21B8A8] to-[#155B52] text-white text-xs font-bold cursor-pointer"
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
  return (
    <ErrorBoundary>
      <AuthProvider>
        <AuthGate>
          <BillingAccessGate>
            <SaluveWorkspace />
          </BillingAccessGate>
        </AuthGate>
      </AuthProvider>
    </ErrorBoundary>
  );
}
