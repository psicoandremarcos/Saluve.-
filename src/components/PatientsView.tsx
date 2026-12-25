import { useState } from 'react';
import {
  Activity,
  ArrowLeft,
  Calendar,
  ClipboardList,
  Clock,
  Compass,
  Download,
  Edit3,
  FileCheck2,
  FileText,
  GraduationCap,
  HeartPulse,
  Layers,
  Phone,
  Plus,
  Printer,
  Search,
  Target,
  Trash2,
  Users,
} from 'lucide-react';
import { savePatient, deleteRecord } from '../lib/firestoreService';
import { calculateAgeYears } from '../lib/anamnesisSchema';
import { downloadJsonBackup } from '../lib/backupExport';
import { ModuleHeader } from './ModuleHeader';
import { SaluveLogo } from './SaluveLogo';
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

interface PatientsViewProps {
  ownerUid: string;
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
  selectedPatientId: string | null;
  onSelectPatient: (id: string | null) => void;
  onNavigateModule: (module: NavModule, patientId: string) => void;
  onRefresh: () => Promise<void>;
}

const SCHOOL_STAGES = [
  'Educação Infantil',
  '1º ano - Fundamental I',
  '2º ano - Fundamental I',
  '3º ano - Fundamental I',
  '4º ano - Fundamental I',
  '5º ano - Fundamental I',
  '6º ano - Fundamental II',
  '7º ano - Fundamental II',
  '8º ano - Fundamental II',
  '9º ano - Fundamental II',
  'Ensino Médio',
  'Outro',
];

const SHIFTS = ['Matutino', 'Vespertino', 'Integral', 'Noturno'];

const AVATAR_PALETTES = [
  'bg-[#EFF6FF] text-[#0B74B8] border border-[#BFDBFE]',
  'bg-[#ECFDF5] text-[#158055] border border-[#A7F3D0]',
  'bg-[#FEFCE8] text-[#B45309] border border-[#FDE68A]',
  'bg-[#FFF7ED] text-[#C2410C] border border-[#FED7AA]',
];

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'S';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function getAvatarClass(idOrName: string): string {
  let hash = 0;
  for (let i = 0; i < idOrName.length; i++) {
    hash = (hash * 31 + idOrName.charCodeAt(i)) % 997;
  }
  return AVATAR_PALETTES[Math.abs(hash) % AVATAR_PALETTES.length];
}

export function PatientsView({
  ownerUid,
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
  selectedPatientId,
  onSelectPatient,
  onNavigateModule,
  onRefresh,
}: PatientsViewProps) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | Patient['status']>('all');
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<Patient | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [recordTab, setRecordTab] = useState<'overview' | 'timeline'>('overview');

  const [form, setForm] = useState({
    name: '',
    birthDate: '',
    guardianName: '',
    guardianPhone: '',
    guardianEmail: '',
    secondaryContact: '',
    address: '',
    school: '',
    schoolStage: '',
    teacherName: '',
    shift: '',
    medicalTeam: '',
    allergiesCare: '',
    status: 'active' as Patient['status'],
    notes: '',
  });

  const openNew = () => {
    setEditing(null);
    setForm({
      name: '',
      birthDate: '',
      guardianName: '',
      guardianPhone: '',
      guardianEmail: '',
      secondaryContact: '',
      address: '',
      school: '',
      schoolStage: '',
      teacherName: '',
      shift: '',
      medicalTeam: '',
      allergiesCare: '',
      status: 'active',
      notes: '',
    });
    setError(null);
    setShowForm(true);
  };

  const openEdit = (p: Patient) => {
    setEditing(p);
    setForm({
      name: p.name,
      birthDate: p.birthDate,
      guardianName: p.guardianName || '',
      guardianPhone: p.guardianPhone || '',
      guardianEmail: p.guardianEmail || '',
      secondaryContact: p.secondaryContact || '',
      address: p.address || '',
      school: p.school || '',
      schoolStage: p.schoolStage || '',
      teacherName: p.teacherName || '',
      shift: p.shift || '',
      medicalTeam: p.medicalTeam || '',
      allergiesCare: p.allergiesCare || '',
      status: p.status,
      notes: p.notes || '',
    });
    setError(null);
    setShowForm(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim() || !form.birthDate) {
      setError('Preencha nome completo e data de nascimento.');
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const savedId = await savePatient(ownerUid, form, editing?.id);
      await onRefresh();
      setShowForm(false);
      setEditing(null);
      if (!editing) onSelectPatient(savedId);
    } catch {
      setError('Não foi possível salvar o paciente. Verifique sua conexão e permissões.');
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDelete = async (p: Patient) => {
    await deleteRecord('patients', p.id);
    setConfirmDeleteId(null);
    if (selectedPatientId === p.id) onSelectPatient(null);
    await onRefresh();
  };

  const activePatient = patients.find((p) => p.id === selectedPatientId) || null;
  const filtered = patients.filter((p) => {
    const matchesStatus = statusFilter === 'all' || p.status === statusFilter;
    const q = search.toLowerCase();
    const matchesSearch =
      p.name.toLowerCase().includes(q) ||
      (p.guardianName || '').toLowerCase().includes(q) ||
      (p.school || '').toLowerCase().includes(q);
    return matchesStatus && matchesSearch;
  });

  // Integrated Patient Record Hub (Prontuário Individual)
  if (activePatient && !showForm) {
    const age = calculateAgeYears(activePatient.birthDate);
    const pAnamneses = anamneses.filter((a) => a.patientId === activePatient.id);
    const pEvals = evaluations.filter((e) => e.patientId === activePatient.id);
    const pInts = interventions.filter((i) => i.patientId === activePatient.id);
    const pAba = abaPrograms.filter((a) => a.patientId === activePatient.id);
    const pAbaSess = abaSessions.filter((s) => s.patientId === activePatient.id);
    const pPet = pets.find((pt) => pt.patientId === activePatient.id);
    const pMissions = missionLogs.filter((m) => m.patientId === activePatient.id);
    const pScreenings = screenings.filter((s) => s.patientId === activePatient.id);
    const pEvos = evolutions.filter((e) => e.patientId === activePatient.id);
    const pApts = appointments.filter((a) => a.patientId === activePatient.id);
    const pFins = financialEntries.filter((f) => f.patientId === activePatient.id);

    const avgIntProgress =
      pInts.length > 0
        ? Math.round(pInts.reduce((acc, i) => acc + i.progress, 0) / pInts.length)
        : 0;

    const exportPatientBackup = () => {
      downloadJsonBackup(`prontuario_${activePatient.name}`, {
        exportedAt: new Date().toISOString(),
        lgpdNotice: 'Cópia de segurança individual do prontuário Saluve. Armazenar em local seguro.',
        patient: activePatient,
        anamneses: pAnamneses,
        evaluations: pEvals,
        interventions: pInts,
        abaPrograms: pAba,
        abaSessions: pAbaSess,
        pet: pPet || null,
        missionLogs: pMissions,
        screenings: pScreenings,
        evolutionsAndReports: pEvos,
        appointments: pApts,
        financialEntries: pFins,
      });
    };

    const timelineItems: {
      id: string;
      sortDate: string;
      displayDate: string;
      category: string;
      dotBg: string;
      textColor: string;
      title: string;
      detail: string;
    }[] = [
      ...pAnamneses.map((a) => ({
        id: `anam_${a.id}`,
        sortDate:
          a.updatedAt?.toDate().toISOString().slice(0, 10) ||
          a.createdAt?.toDate().toISOString().slice(0, 10) ||
          '',
        displayDate: (a.updatedAt || a.createdAt)?.toDate().toLocaleDateString('pt-BR') || '—',
        category: 'Anamnese',
        dotBg: 'bg-[#158055]',
        textColor: 'text-[#158055]',
        title:
          a.version === 'legacy'
            ? 'Anamnese anterior (preservada)'
            : 'Anamnese estruturada (16 etapas)',
        detail: `${a.completedStagesCount}/16 etapas · ${a.status === 'completed' ? 'Concluída' : 'Rascunho'}`,
      })),
      ...pEvals.map((e) => ({
        id: `eval_${e.id}`,
        sortDate: e.date,
        displayDate: e.date.split('-').reverse().join('/'),
        category: 'Avaliação',
        dotBg: 'bg-[#C98A00]',
        textColor: 'text-[#B45309]',
        title: e.title,
        detail: `${e.area}${e.performanceLevel ? ` · ${e.performanceLevel}` : ''}`,
      })),
      ...pInts.map((i) => ({
        id: `int_${i.id}`,
        sortDate: i.updatedAt?.toDate().toISOString().slice(0, 10) || '',
        displayDate: (i.updatedAt || i.createdAt)?.toDate().toLocaleDateString('pt-BR') || '—',
        category: 'Intervenção',
        dotBg: 'bg-[#158055]',
        textColor: 'text-[#158055]',
        title: i.title,
        detail: `${i.domain} · progresso ${i.progress}%`,
      })),
      ...pAbaSess.map((s) => ({
        id: `abas_${s.id}`,
        sortDate: s.date,
        displayDate: s.date.split('-').reverse().join('/'),
        category: 'Sessão ABA',
        dotBg: 'bg-[#0B74B8]',
        textColor: 'text-[#0B74B8]',
        title: s.programName,
        detail: `${s.independentCount}/${s.trialsTotal} indep. · ajuda: ${s.dominantPromptLevel} · ${s.durationSec}s`,
      })),
      ...pMissions.map((m) => ({
        id: `mis_${m.id}`,
        sortDate: m.createdAt?.toDate().toISOString().slice(0, 10) || '',
        displayDate: m.createdAt?.toDate().toLocaleDateString('pt-BR') || '—',
        category: 'Saluve Play',
        dotBg: 'bg-[#EA580C]',
        textColor: 'text-[#C2410C]',
        title: m.missionTitle,
        detail: `${m.domain} · ${m.correctCount}/${m.attempts} acertos · ${m.durationSec}s`,
      })),
      ...pScreenings.map((sc) => ({
        id: `scr_${sc.id}`,
        sortDate: sc.appliedDate,
        displayDate: sc.appliedDate.split('-').reverse().join('/'),
        category: 'Rastreamento',
        dotBg: 'bg-[#C95B12]',
        textColor: 'text-[#C95B12]',
        title: sc.instrumentName,
        detail: `${sc.domain} · ${sc.classificationLevel}`,
      })),
      ...pEvos.map((ev) => ({
        id: `evo_${ev.id}`,
        sortDate: ev.date,
        displayDate: ev.date.split('-').reverse().join('/'),
        category: ev.type === 'report' ? 'Parecer / Relatório' : 'Evolução',
        dotBg: 'bg-[#0E7490]',
        textColor: 'text-[#0E7490]',
        title: ev.title,
        detail:
          ev.status === 'finalized'
            ? 'Finalizado'
            : ev.status === 'pending_review'
              ? 'Em revisão'
              : 'Rascunho',
      })),
      ...pApts.map((ap) => ({
        id: `apt_${ap.id}`,
        sortDate: ap.date,
        displayDate: ap.date.split('-').reverse().join('/'),
        category: 'Agenda',
        dotBg: 'bg-[#64748B]',
        textColor: 'text-[#475569]',
        title: `${ap.sessionType} (${ap.time})`,
        detail: `${ap.durationMin} min · ${ap.status}`,
      })),
    ].sort((a, b) => (b.sortDate || '').localeCompare(a.sortDate || ''));

    return (
      <div className="module-workspace module-workspace--patients space-y-6 animate-soft-pop">
        {/* Print-only brand header */}
        <div className="hidden print:flex items-center justify-between pb-4 border-b border-gray-300">
          <SaluveLogo size="sm" />
          <span className="text-xs text-gray-500">Prontuário Individual · Uso Profissional</span>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 no-print">
          <button
            onClick={() => onSelectPatient(null)}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-sm font-medium text-[#475569] hover:text-[#0F172A] hover:bg-white border border-transparent hover:border-[#E2E8F0] transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            Voltar para pacientes
          </button>
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={exportPatientBackup}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#CBD5E1] bg-white text-xs font-semibold text-[#0F172A] hover:bg-[#F8FAFC] whitespace-nowrap cursor-pointer"
            >
              <Download className="w-3.5 h-3.5 text-[#0B74B8]" />
              Exportar JSON
            </button>
            <button
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#CBD5E1] bg-white text-xs font-semibold text-[#0F172A] hover:bg-[#F8FAFC] whitespace-nowrap cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5 text-[#0E7490]" />
              Imprimir
            </button>
            <button
              onClick={() => openEdit(activePatient)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#CBD5E1] bg-white text-xs font-semibold text-[#0F172A] hover:bg-[#F8FAFC] whitespace-nowrap cursor-pointer"
            >
              <Edit3 className="w-3.5 h-3.5 text-[#158055]" />
              Editar cadastro
            </button>
            {confirmDeleteId === activePatient.id ? (
              <div className="inline-flex items-center gap-2 bg-red-50 border border-red-200 px-3 py-1.5 rounded-xl">
                <span className="text-xs text-red-700 font-medium">Confirmar exclusão?</span>
                <button
                  onClick={() => handleConfirmDelete(activePatient)}
                  className="text-xs font-bold text-red-700 underline cursor-pointer"
                >
                  Sim
                </button>
                <button
                  onClick={() => setConfirmDeleteId(null)}
                  className="text-xs text-[#475569] cursor-pointer"
                >
                  Não
                </button>
              </div>
            ) : (
              <button
                onClick={() => setConfirmDeleteId(activePatient.id)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-red-200 bg-white text-xs font-semibold text-red-700 hover:bg-red-50 whitespace-nowrap cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Excluir
              </button>
            )}
          </div>
        </div>

        {/* Architectural Clinical Dossier Header */}
        <section className="bg-white border border-[#E2E8F0] rounded-2xl overflow-hidden shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
          <div className="p-6 sm:p-7 border-b border-[#E2E8F0] flex flex-col lg:flex-row lg:items-center justify-between gap-5">
            <div className="flex items-center gap-4 min-w-0">
              <div
                className={`w-14 h-14 sm:w-16 sm:h-16 rounded-2xl flex items-center justify-center font-heading text-xl font-bold shrink-0 ${getAvatarClass(
                  activePatient.id
                )}`}
              >
                {getInitials(activePatient.name)}
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2 mb-1">
                  <span
                    className={`w-2 h-2 rounded-full ${
                      activePatient.status === 'active'
                        ? 'bg-[#158055]'
                        : activePatient.status === 'paused'
                          ? 'bg-[#C95B12]'
                          : 'bg-[#64748B]'
                    }`}
                  />
                  <span className="text-[11px] font-bold uppercase tracking-wider text-[#64748B]">
                    Prontuário individual ·{' '}
                    {activePatient.status === 'active'
                      ? 'Em acompanhamento'
                      : activePatient.status === 'paused'
                        ? 'Em pausa'
                        : 'Alta / Concluído'}
                  </span>
                </div>
                <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#0F172A] leading-tight truncate">
                  {activePatient.name}
                </h1>
                <p className="text-xs sm:text-sm text-[#475569] mt-1 tabular-nums">
                  {age !== null ? `${age} anos` : 'Idade não calculada'}
                  {' · Nascimento: '}
                  {activePatient.birthDate.split('-').reverse().join('/')}
                  {activePatient.schoolStage ? ` · ${activePatient.schoolStage}` : ''}
                  {activePatient.shift ? ` · ${activePatient.shift}` : ''}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-2.5 no-print shrink-0">
              <button
                onClick={() => onNavigateModule('reports_generator', activePatient.id)}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-[#CBD5E1] bg-white hover:bg-[#F8FAFC] text-[#0F172A] text-xs font-semibold whitespace-nowrap cursor-pointer"
              >
                <FileCheck2 className="w-4 h-4 text-[#0E7490]" />
                Gerar parecer técnico
              </button>
              <button
                onClick={() => onNavigateModule('saluve_play', activePatient.id)}
                className="saluve-play-btn inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#EA580C] hover:bg-[#DC4E09] text-white text-xs font-bold whitespace-nowrap cursor-pointer"
              >
                <Compass className="w-4 h-4" />
                Abrir ilha Saluve Play
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-[#E2E8F0] bg-[#FAFBFD] text-sm">
            <div className="p-5 space-y-1">
              <p className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#64748B]">
                <Phone className="w-3.5 h-3.5 text-[#0B74B8]" />
                Responsável
              </p>
              <p className="font-semibold text-[#0F172A]">
                {activePatient.guardianName || 'Não informado'}
              </p>
              {activePatient.guardianPhone && (
                <p className="text-xs text-[#475569] font-mono tabular-nums">
                  {activePatient.guardianPhone}
                </p>
              )}
              {activePatient.guardianEmail && (
                <p className="text-xs text-[#475569] break-all">{activePatient.guardianEmail}</p>
              )}
              {activePatient.secondaryContact && (
                <p className="text-xs text-[#64748B] pt-0.5">
                  Emergência: {activePatient.secondaryContact}
                </p>
              )}
            </div>

            <div className="p-5 space-y-1">
              <p className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#64748B]">
                <GraduationCap className="w-3.5 h-3.5 text-[#158055]" />
                Escola e endereço
              </p>
              <p className="font-semibold text-[#0F172A]">
                {activePatient.school || 'Não informada'}
              </p>
              {activePatient.teacherName && (
                <p className="text-xs text-[#475569]">Docente: {activePatient.teacherName}</p>
              )}
              {activePatient.address && (
                <p className="text-xs text-[#64748B] pt-0.5">{activePatient.address}</p>
              )}
            </div>

            <div className="p-5 space-y-1">
              <p className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#64748B]">
                <HeartPulse className="w-3.5 h-3.5 text-[#C95B12]" />
                Equipe e cuidados
              </p>
              <p className="font-semibold text-[#0F172A]">
                {activePatient.medicalTeam || 'Não informado'}
              </p>
              {activePatient.allergiesCare && (
                <p className="text-xs text-[#C2410C] font-medium pt-0.5">
                  {activePatient.allergiesCare}
                </p>
              )}
            </div>

            <div className="p-5 space-y-2">
              <p className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#64748B]">
                <Compass className="w-3.5 h-3.5 text-[#EA580C]" />
                Saluve Play &amp; metas
              </p>
              <p className="font-semibold text-[#0F172A]">
                {pPet ? `${pPet.name} · Estágio ${pPet.stage}` : 'Companheiro não criado'}
              </p>
              <p className="text-xs text-[#64748B] tabular-nums">
                {pMissions.length} missão(ões) · {pFins.length} lanç.
              </p>
              {pInts.length > 0 && (
                <div className="space-y-1 pt-0.5">
                  <div className="flex justify-between text-[11px] text-[#475569] tabular-nums">
                    <span>Progresso médio</span>
                    <span className="font-bold text-[#158055]">{avgIntProgress}%</span>
                  </div>
                  <div className="w-full h-1.5 rounded-full bg-[#E2E8F0] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[#158055] transition-all"
                      style={{ width: `${avgIntProgress}%` }}
                    />
                  </div>
                </div>
              )}
            </div>
          </div>

          {activePatient.notes && (
            <div className="px-6 py-4 border-t border-[#E2E8F0] bg-white text-sm text-[#475569]">
              <span className="font-semibold text-[#0F172A]">Observações iniciais: </span>
              {activePatient.notes}
            </div>
          )}
        </section>

        {/* Sub-tabs */}
        <div className="inline-flex items-center gap-1 p-1 bg-[#E2E8F0]/70 rounded-xl no-print">
          <button
            onClick={() => setRecordTab('overview')}
            className={`px-4 py-2 text-xs font-semibold rounded-lg transition-all whitespace-nowrap cursor-pointer ${
              recordTab === 'overview'
                ? 'bg-white text-[#0F172A] shadow-xs'
                : 'text-[#475569] hover:text-[#0F172A]'
            }`}
          >
            Módulos integrados
          </button>
          <button
            onClick={() => setRecordTab('timeline')}
            className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg transition-all whitespace-nowrap cursor-pointer ${
              recordTab === 'timeline'
                ? 'bg-white text-[#0F172A] shadow-xs'
                : 'text-[#475569] hover:text-[#0F172A]'
            }`}
          >
            <Clock className="w-3.5 h-3.5" />
            Linha do tempo ({timelineItems.length})
          </button>
        </div>

        {recordTab === 'overview' ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {[
              {
                mod: 'anamnesis' as NavModule,
                title: 'Anamnese estruturada',
                detail:
                  pAnamneses.length > 0
                    ? `${pAnamneses.length} registro(s) · última em ${pAnamneses[0].completedStagesCount}/16 etapas`
                    : 'Nenhuma anamnese registrada',
                icon: ClipboardList,
                iconCls: 'bg-[#ECFDF5] text-[#158055]',
              },
              {
                mod: 'evaluations' as NavModule,
                title: 'Avaliação psicopedagógica',
                detail: `${pEvals.length} avaliação(ões) vinculada(s)`,
                icon: Layers,
                iconCls: 'bg-[#FEFCE8] text-[#B45309]',
              },
              {
                mod: 'interventions' as NavModule,
                title: 'Plano de intervenção',
                detail: `${pInts.length} objetivo(s) · média ${avgIntProgress}%`,
                icon: Target,
                iconCls: 'bg-[#ECFDF5] text-[#158055]',
              },
              {
                mod: 'aba' as NavModule,
                title: 'Módulo ABA',
                detail: `${pAba.length} programa(s) · ${pAbaSess.length} sessão(ões)`,
                icon: Activity,
                iconCls: 'bg-[#EFF6FF] text-[#0B74B8]',
              },
              {
                mod: 'screenings' as NavModule,
                title: 'Rastreamento DSM-5-TR',
                detail: `${pScreenings.length} registro(s) descritivo(s)`,
                icon: Calendar,
                iconCls: 'bg-[#FFF7ED] text-[#C95B12]',
              },
              {
                mod: 'evolutions' as NavModule,
                title: 'Evolução e relatórios',
                detail: `${pEvos.length} evolução(ões) / parecer(es)`,
                icon: FileText,
                iconCls: 'bg-[#ECFEFF] text-[#0E7490]',
              },
            ].map((card) => {
              const Icon = card.icon;
              return (
                <button
                  key={card.mod}
                  onClick={() => onNavigateModule(card.mod, activePatient.id)}
                  className="bg-white border border-[#E2E8F0] hover:border-[#CBD5E1] rounded-2xl p-5 text-left flex items-start gap-4 cursor-pointer transition-all hover:shadow-sm"
                >
                  <div
                    className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${card.iconCls}`}
                  >
                    <Icon className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="font-heading font-bold text-sm text-[#0F172A]">{card.title}</h3>
                    <p className="text-xs text-[#64748B] mt-1 tabular-nums">{card.detail}</p>
                  </div>
                </button>
              );
            })}
          </div>
        ) : (
          <div className="bg-white border border-[#E2E8F0] rounded-2xl p-6 sm:p-7">
            <h3 className="font-heading text-base font-bold text-[#0F172A] mb-5">
              Linha do tempo cronológica unificada
            </h3>
            {timelineItems.length === 0 ? (
              <p className="text-sm text-[#64748B] py-8 text-center">
                Nenhum evento registrado ainda no prontuário deste paciente.
              </p>
            ) : (
              <div className="relative pl-6 space-y-4">
                <div
                  className="absolute left-[7px] top-2 bottom-2 w-0.5 bg-[#E2E8F0]"
                  aria-hidden="true"
                />
                {timelineItems.map((item) => (
                  <div
                    key={item.id}
                    className="relative flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-[#F1F5F9] last:border-none last:pb-0"
                  >
                    <span
                      className={`absolute -left-6 top-1.5 w-3.5 h-3.5 rounded-full ring-4 ring-white ${item.dotBg}`}
                      aria-hidden="true"
                    />
                    <div className="min-w-0">
                      <p className={`text-[11px] font-bold uppercase tracking-wider ${item.textColor}`}>
                        {item.category}
                      </p>
                      <p className="text-sm font-semibold text-[#0F172A] mt-0.5">{item.title}</p>
                      <p className="text-xs text-[#64748B] mt-0.5">{item.detail}</p>
                    </div>
                    <span className="text-xs font-mono text-[#64748B] tabular-nums shrink-0">
                      {item.displayDate}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="module-workspace module-workspace--patients space-y-6 animate-soft-pop">
      <ModuleHeader
        theme="blue"
        icon={Users}
        eyebrow="Núcleo clínico"
        title="Pacientes e prontuários"
        description="Gerencie sua carteira de pacientes, acompanhe a evolução das metas e acesse diretamente cada prontuário ou o Saluve Play."
        actions={
          <button
            onClick={openNew}
            className="saluve-btn-tactile inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#0F172A] hover:bg-[#1E293B] text-white text-xs font-semibold whitespace-nowrap cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Novo paciente
          </button>
        }
        meta={
          <div className="flex flex-wrap items-center gap-x-5 gap-y-1 tabular-nums">
            <span>{patients.length} cadastrado(s)</span>
            <span aria-hidden="true">·</span>
            <span>{patients.filter((p) => p.status === 'active').length} em acompanhamento</span>
            <span aria-hidden="true">·</span>
            <span>{pets.length} com companheiro Saluve Play</span>
          </div>
        }
      />

      {showForm && (
        <form
          onSubmit={handleSave}
          className="bg-white border border-[#E2E8F0] rounded-2xl overflow-hidden shadow-sm"
        >
          <div className="px-6 py-4 bg-[#F8FAFC] border-b border-[#E2E8F0] flex items-center justify-between">
            <h2 className="font-heading text-base font-bold text-[#0F172A]">
              {editing ? 'Editar cadastro do paciente' : 'Cadastrar novo paciente'}
            </h2>
            <button
              type="button"
              onClick={() => {
                setShowForm(false);
                setEditing(null);
              }}
              className="min-h-[36px] px-3 rounded-lg text-xs font-semibold text-[#64748B] hover:text-[#0F172A] hover:bg-white cursor-pointer"
            >
              Fechar
            </button>
          </div>
          <div className="p-6 space-y-5">
            {error && (
              <p className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-xl px-4 py-2.5">
                {error}
              </p>
            )}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <label className="block space-y-1.5">
                <span className="text-xs font-semibold text-[#475569]">Nome completo *</span>
                <input
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="saluve-input w-full px-3.5 py-2.5 text-sm"
                />
              </label>
              <label className="block space-y-1.5">
                <span className="text-xs font-semibold text-[#475569]">Data de nascimento *</span>
                <input
                  required
                  type="date"
                  value={form.birthDate}
                  onChange={(e) => setForm({ ...form, birthDate: e.target.value })}
                  className="saluve-input w-full px-3.5 py-2.5 text-sm"
                />
              </label>
              <label className="block space-y-1.5">
                <span className="text-xs font-semibold text-[#475569]">Responsável principal</span>
                <input
                  value={form.guardianName}
                  onChange={(e) => setForm({ ...form, guardianName: e.target.value })}
                  className="saluve-input w-full px-3.5 py-2.5 text-sm"
                />
              </label>
              <label className="block space-y-1.5">
                <span className="text-xs font-semibold text-[#475569]">Telefone do responsável</span>
                <input
                  value={form.guardianPhone}
                  onChange={(e) => setForm({ ...form, guardianPhone: e.target.value })}
                  placeholder="(00) 00000-0000"
                  className="saluve-input w-full px-3.5 py-2.5 text-sm"
                />
              </label>
              <label className="block space-y-1.5">
                <span className="text-xs font-semibold text-[#475569]">E-mail do responsável</span>
                <input
                  type="email"
                  value={form.guardianEmail}
                  onChange={(e) => setForm({ ...form, guardianEmail: e.target.value })}
                  className="saluve-input w-full px-3.5 py-2.5 text-sm"
                />
              </label>
              <label className="block space-y-1.5">
                <span className="text-xs font-semibold text-[#475569]">Contato secundário / emergência</span>
                <input
                  value={form.secondaryContact}
                  onChange={(e) => setForm({ ...form, secondaryContact: e.target.value })}
                  placeholder="Nome, parentesco e telefone"
                  className="saluve-input w-full px-3.5 py-2.5 text-sm"
                />
              </label>
              <label className="block space-y-1.5 md:col-span-2">
                <span className="text-xs font-semibold text-[#475569]">Endereço residencial</span>
                <input
                  value={form.address}
                  onChange={(e) => setForm({ ...form, address: e.target.value })}
                  className="saluve-input w-full px-3.5 py-2.5 text-sm"
                />
              </label>
              <label className="block space-y-1.5">
                <span className="text-xs font-semibold text-[#475569]">Instituição escolar</span>
                <input
                  value={form.school}
                  onChange={(e) => setForm({ ...form, school: e.target.value })}
                  className="saluve-input w-full px-3.5 py-2.5 text-sm"
                />
              </label>
              <label className="block space-y-1.5">
                <span className="text-xs font-semibold text-[#475569]">Etapa escolar</span>
                <select
                  value={form.schoolStage}
                  onChange={(e) => setForm({ ...form, schoolStage: e.target.value })}
                  className="saluve-input w-full px-3.5 py-2.5 text-sm"
                >
                  <option value="">Selecionar…</option>
                  {SCHOOL_STAGES.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </label>
              <label className="block space-y-1.5">
                <span className="text-xs font-semibold text-[#475569]">Professor(a) / coordenação</span>
                <input
                  value={form.teacherName}
                  onChange={(e) => setForm({ ...form, teacherName: e.target.value })}
                  className="saluve-input w-full px-3.5 py-2.5 text-sm"
                />
              </label>
              <label className="block space-y-1.5">
                <span className="text-xs font-semibold text-[#475569]">Turno</span>
                <select
                  value={form.shift}
                  onChange={(e) => setForm({ ...form, shift: e.target.value })}
                  className="saluve-input w-full px-3.5 py-2.5 text-sm"
                >
                  <option value="">Selecionar…</option>
                  {SHIFTS.map((sh) => (
                    <option key={sh} value={sh}>
                      {sh}
                    </option>
                  ))}
                </select>
              </label>
              <label className="block space-y-1.5">
                <span className="text-xs font-semibold text-[#475569]">Equipe médica / terapêutica</span>
                <input
                  value={form.medicalTeam}
                  onChange={(e) => setForm({ ...form, medicalTeam: e.target.value })}
                  placeholder="Ex.: Neuropediatra, fonoaudióloga, TO…"
                  className="saluve-input w-full px-3.5 py-2.5 text-sm"
                />
              </label>
              <label className="block space-y-1.5">
                <span className="text-xs font-semibold text-[#475569]">Status do acompanhamento</span>
                <select
                  value={form.status}
                  onChange={(e) => setForm({ ...form, status: e.target.value as Patient['status'] })}
                  className="saluve-input w-full px-3.5 py-2.5 text-sm"
                >
                  <option value="active">Em acompanhamento</option>
                  <option value="paused">Em pausa</option>
                  <option value="discharged">Alta / Concluído</option>
                </select>
              </label>
            </div>
            <label className="block space-y-1.5">
              <span className="text-xs font-semibold text-[#475569]">
                Alergias, sensibilidades e cuidados importantes
              </span>
              <input
                value={form.allergiesCare}
                onChange={(e) => setForm({ ...form, allergiesCare: e.target.value })}
                className="saluve-input w-full px-3.5 py-2.5 text-sm"
              />
            </label>
            <label className="block space-y-1.5">
              <span className="text-xs font-semibold text-[#475569]">Observações iniciais</span>
              <textarea
                rows={3}
                value={form.notes}
                onChange={(e) => setForm({ ...form, notes: e.target.value })}
                className="saluve-input w-full px-3.5 py-2.5 text-sm"
              />
            </label>
            <div className="flex items-center gap-3 pt-2">
              <button
                type="submit"
                disabled={saving}
                className="saluve-btn-tactile px-5 py-2.5 rounded-xl bg-[#0F172A] hover:bg-[#1E293B] text-white text-xs font-semibold disabled:opacity-50 cursor-pointer"
              >
                {saving ? 'Salvando…' : editing ? 'Salvar alterações' : 'Cadastrar paciente'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowForm(false);
                  setEditing(null);
                }}
                className="min-h-[40px] px-4 py-2 rounded-xl border border-[#CBD5E1] bg-white text-xs font-semibold text-[#475569] hover:bg-[#F8FAFC] cursor-pointer"
              >
                Cancelar
              </button>
            </div>
          </div>
        </form>
      )}

      {/* Search & Status Filter Strip */}
      <div className="flex flex-col md:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar por nome do paciente, responsável ou escola…"
            className="saluve-input w-full pl-10 pr-4 py-2.5 text-sm"
          />
        </div>
        <div className="inline-flex items-center gap-1 p-1 bg-[#E2E8F0]/70 rounded-xl self-start">
          {[
            { id: 'all' as const, label: 'Todos' },
            { id: 'active' as const, label: 'Ativos' },
            { id: 'paused' as const, label: 'Em pausa' },
            { id: 'discharged' as const, label: 'Alta' },
          ].map((f) => (
            <button
              key={f.id}
              onClick={() => setStatusFilter(f.id)}
              className={`px-3.5 py-2 text-xs font-semibold rounded-lg whitespace-nowrap transition-all cursor-pointer ${
                statusFilter === f.id
                  ? 'bg-white text-[#0F172A] shadow-xs'
                  : 'text-[#475569] hover:text-[#0F172A]'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="bg-white border border-[#E2E8F0] rounded-2xl p-12 text-center">
          <div className="w-12 h-12 rounded-xl bg-[#EFF6FF] text-[#0B74B8] flex items-center justify-center mx-auto mb-3">
            <Users className="w-6 h-6" />
          </div>
          <p className="font-heading font-bold text-base text-[#0F172A]">
            {patients.length === 0
              ? 'Nenhum paciente cadastrado ainda'
              : 'Nenhum paciente corresponde à busca'}
          </p>
          <p className="text-sm text-[#64748B] mt-1">
            {patients.length === 0
              ? 'Clique em “Novo paciente” para iniciar seu primeiro prontuário.'
              : 'Ajuste o filtro ou o termo pesquisado.'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filtered.map((p) => {
            const age = calculateAgeYears(p.birthDate);
            const pPet = pets.find((pt) => pt.patientId === p.id);
            const pInts = interventions.filter((i) => i.patientId === p.id);
            const pEvos = evolutions.filter((e) => e.patientId === p.id).length;
            const pAbaSess = abaSessions.filter((s) => s.patientId === p.id).length;
            const avgProg =
              pInts.length > 0
                ? Math.round(pInts.reduce((acc, i) => acc + i.progress, 0) / pInts.length)
                : 0;
            return (
              <div
                key={p.id}
                className="bg-white border border-[#E2E8F0] hover:border-[#CBD5E1] rounded-2xl p-5 flex flex-col justify-between gap-4 shadow-[0_1px_2px_rgba(15,23,42,0.03)] hover:shadow-sm transition-all"
              >
                <div className="space-y-3.5">
                  <div className="flex items-start gap-3.5">
                    <div
                      className={`w-11 h-11 rounded-xl flex items-center justify-center font-heading text-sm font-bold shrink-0 ${getAvatarClass(
                        p.id
                      )}`}
                    >
                      {getInitials(p.name)}
                    </div>
                    <div className="min-w-0 flex-1">
                      <h3 className="font-heading font-bold text-base text-[#0F172A] truncate">
                        {p.name}
                      </h3>
                      <p className="text-xs text-[#64748B] mt-0.5 tabular-nums">
                        {age !== null ? `${age} anos` : 'Idade pendente'}
                        {' · '}
                        <span
                          className={
                            p.status === 'active'
                              ? 'text-[#158055] font-semibold'
                              : p.status === 'paused'
                                ? 'text-[#C95B12] font-semibold'
                                : 'text-[#64748B]'
                          }
                        >
                          {p.status === 'active'
                            ? 'Ativo'
                            : p.status === 'paused'
                              ? 'Pausa'
                              : 'Alta'}
                        </span>
                      </p>
                      {(p.schoolStage || p.guardianName) && (
                        <p className="text-xs text-[#64748B] mt-0.5 truncate">
                          {p.schoolStage || ''}
                          {p.schoolStage && p.guardianName ? ' · ' : ''}
                          {p.guardianName ? `Resp.: ${p.guardianName}` : ''}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Clean progress indicator */}
                  <div className="rounded-xl bg-[#F8FAFC] border border-[#F1F5F9] px-3.5 py-2.5 space-y-1.5">
                    <div className="flex items-center justify-between text-[11px] text-[#475569] tabular-nums">
                      <span>
                        {pInts.length} meta(s) · {pAbaSess} ABA · {pEvos} evol.
                      </span>
                      <span className="font-mono font-bold text-[#0F172A]">{avgProg}%</span>
                    </div>
                    <div className="w-full h-1.5 rounded-full bg-[#E2E8F0] overflow-hidden">
                      <div
                        className="h-full rounded-full bg-[#0B74B8] transition-all"
                        style={{ width: `${Math.max(avgProg, pInts.length > 0 ? 6 : 0)}%` }}
                      />
                    </div>
                    {pPet && (
                      <p className="text-[11px] font-medium text-[#C2410C] flex items-center gap-1 pt-0.5">
                        <Compass className="w-3 h-3" />
                        Companheiro {pPet.name} (Estágio {pPet.stage})
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-2 pt-1">
                  <button
                    onClick={() => onSelectPatient(p.id)}
                    className="min-h-[40px] flex-1 py-2 px-3 rounded-xl bg-[#0F172A] hover:bg-[#1E293B] text-white text-xs font-semibold whitespace-nowrap cursor-pointer transition-colors"
                  >
                    Abrir prontuário
                  </button>
                  <button
                    onClick={() => onNavigateModule('saluve_play', p.id)}
                    className="min-h-[40px] py-2 px-3.5 rounded-xl bg-[#FFF7ED] border border-[#FED7AA] text-[#C2410C] text-xs font-semibold hover:bg-[#FFEDD5] transition-colors whitespace-nowrap cursor-pointer"
                  >
                    Ilha Play
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
