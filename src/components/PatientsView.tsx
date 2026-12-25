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
  'bg-gradient-to-br from-[#0B74B8] to-[#34A8E8] text-white',
  'bg-gradient-to-br from-[#1F8A5B] to-[#3CC17E] text-white',
  'bg-gradient-to-br from-[#E5A500] to-[#FFD24C] text-[#152836]',
  'bg-gradient-to-br from-[#DC6819] to-[#FA9448] text-white',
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
        dotBg: 'bg-[#1F8A5B]',
        textColor: 'text-[#1F8A5B]',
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
        dotBg: 'bg-[#E5A500]',
        textColor: 'text-[#B88200]',
        title: e.title,
        detail: `${e.area}${e.performanceLevel ? ` · ${e.performanceLevel}` : ''}`,
      })),
      ...pInts.map((i) => ({
        id: `int_${i.id}`,
        sortDate: i.updatedAt?.toDate().toISOString().slice(0, 10) || '',
        displayDate: (i.updatedAt || i.createdAt)?.toDate().toLocaleDateString('pt-BR') || '—',
        category: 'Intervenção',
        dotBg: 'bg-[#1F8A5B]',
        textColor: 'text-[#1F8A5B]',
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
        dotBg: 'bg-[#DC6819]',
        textColor: 'text-[#DC6819]',
        title: m.missionTitle,
        detail: `${m.domain} · ${m.correctCount}/${m.attempts} acertos · ${m.durationSec}s`,
      })),
      ...pScreenings.map((sc) => ({
        id: `scr_${sc.id}`,
        sortDate: sc.appliedDate,
        displayDate: sc.appliedDate.split('-').reverse().join('/'),
        category: 'Rastreamento',
        dotBg: 'bg-[#DC6819]',
        textColor: 'text-[#DC6819]',
        title: sc.instrumentName,
        detail: `${sc.domain} · ${sc.classificationLevel}`,
      })),
      ...pEvos.map((ev) => ({
        id: `evo_${ev.id}`,
        sortDate: ev.date,
        displayDate: ev.date.split('-').reverse().join('/'),
        category: ev.type === 'report' ? 'Parecer / Relatório' : 'Evolução',
        dotBg: 'bg-[#0E7A9D]',
        textColor: 'text-[#0E7A9D]',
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
        dotBg: 'bg-[#506575]',
        textColor: 'text-[#506575]',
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
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-sm font-medium text-[#506575] hover:text-[#152836] hover:bg-white/80 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            Voltar para pacientes
          </button>
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={exportPatientBackup}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#DCE8F2] bg-white text-xs font-semibold text-[#152836] hover:bg-[#F3F8FC] whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5 text-[#0B74B8]" />
              Exportar JSON
            </button>
            <button
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#DCE8F2] bg-white text-xs font-semibold text-[#152836] hover:bg-[#F3F8FC] whitespace-nowrap"
            >
              <Printer className="w-3.5 h-3.5 text-[#0E7A9D]" />
              Imprimir
            </button>
            <button
              onClick={() => openEdit(activePatient)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#DCE8F2] bg-white text-xs font-semibold text-[#152836] hover:bg-[#F3F8FC] whitespace-nowrap"
            >
              <Edit3 className="w-3.5 h-3.5 text-[#1F8A5B]" />
              Editar cadastro
            </button>
            {confirmDeleteId === activePatient.id ? (
              <div className="inline-flex items-center gap-2 bg-red-50 border border-red-200 px-3 py-1.5 rounded-xl">
                <span className="text-xs text-red-700 font-medium">Confirmar exclusão?</span>
                <button
                  onClick={() => handleConfirmDelete(activePatient)}
                  className="text-xs font-bold text-red-700 underline"
                >
                  Sim
                </button>
                <button
                  onClick={() => setConfirmDeleteId(null)}
                  className="text-xs text-[#506575]"
                >
                  Não
                </button>
              </div>
            ) : (
              <button
                onClick={() => setConfirmDeleteId(activePatient.id)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-red-200 bg-white text-xs font-semibold text-red-700 hover:bg-red-50 whitespace-nowrap"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Excluir
              </button>
            )}
          </div>
        </div>

        {/* Expressive Patient Record Crest */}
        <div className="saluve-card rounded-[1.75rem] overflow-hidden">
          <div className="relative bg-gradient-to-br from-[#0B74B8] via-[#1B8CD4] to-[#2DA3E2] p-6 sm:p-8 text-white">
            <div
              className="pointer-events-none absolute -right-12 -top-12 w-48 h-48 rounded-full bg-[#FFC938]/20"
              aria-hidden="true"
            />
            <div
              className="pointer-events-none absolute inset-0 saluve-dots opacity-30"
              aria-hidden="true"
            />
            <div className="relative flex flex-col lg:flex-row lg:items-center justify-between gap-5">
              <div className="flex items-center gap-4 min-w-0">
                <div
                  className={`w-16 h-16 sm:w-18 sm:h-18 rounded-2xl flex items-center justify-center font-display text-2xl font-bold shrink-0 shadow-md ring-4 ring-white/25 ${getAvatarClass(
                    activePatient.id
                  )}`}
                >
                  {getInitials(activePatient.name)}
                </div>
                <div className="min-w-0">
                  <h1 className="font-display text-2xl sm:text-3xl font-bold leading-tight truncate">
                    {activePatient.name}
                  </h1>
                  <p className="text-xs sm:text-sm text-white/90 mt-1 tabular-nums">
                    {age !== null ? `${age} anos` : 'Idade não calculada'}
                    {' · '}
                    {activePatient.birthDate.split('-').reverse().join('/')}
                    {activePatient.schoolStage ? ` · ${activePatient.schoolStage}` : ''}
                    {activePatient.shift ? ` · ${activePatient.shift}` : ''}
                    {' · '}
                    {activePatient.status === 'active'
                      ? 'Em acompanhamento'
                      : activePatient.status === 'paused'
                        ? 'Em pausa'
                        : 'Alta / Concluído'}
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap gap-2.5 no-print shrink-0">
                <button
                  onClick={() => onNavigateModule('reports_generator', activePatient.id)}
                  className="saluve-btn-tactile inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white text-[#0B74B8] text-xs font-bold whitespace-nowrap"
                >
                  <FileCheck2 className="w-4 h-4" />
                  Gerar parecer técnico
                </button>
                <button
                  onClick={() => onNavigateModule('saluve_play', activePatient.id)}
                  className="saluve-btn-tactile inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#DC6819] to-[#F48B3B] text-white text-xs font-bold whitespace-nowrap"
                >
                  <Compass className="w-4 h-4" />
                  Abrir ilha Saluve Play
                </button>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 p-6 sm:p-7 bg-[#F8FBFE]/70 text-sm">
            <div className="space-y-1">
              <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0B74B8]">
                <Phone className="w-3.5 h-3.5" />
                Responsável principal
              </p>
              <p className="font-semibold text-[#152836]">
                {activePatient.guardianName || 'Não informado'}
              </p>
              {activePatient.guardianPhone && (
                <p className="text-xs text-[#506575] tabular-nums">{activePatient.guardianPhone}</p>
              )}
              {activePatient.guardianEmail && (
                <p className="text-xs text-[#506575] break-all">{activePatient.guardianEmail}</p>
              )}
              {activePatient.secondaryContact && (
                <p className="text-xs text-[#506575] pt-0.5">
                  Outro contato: {activePatient.secondaryContact}
                </p>
              )}
            </div>

            <div className="space-y-1">
              <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1F8A5B]">
                <GraduationCap className="w-3.5 h-3.5" />
                Escola e endereço
              </p>
              <p className="font-semibold text-[#152836]">
                {activePatient.school || 'Não informada'}
              </p>
              {activePatient.teacherName && (
                <p className="text-xs text-[#506575]">Prof.: {activePatient.teacherName}</p>
              )}
              {activePatient.address && (
                <p className="text-xs text-[#506575] pt-0.5">{activePatient.address}</p>
              )}
            </div>

            <div className="space-y-1">
              <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#DC6819]">
                <HeartPulse className="w-3.5 h-3.5" />
                Equipe e cuidados
              </p>
              <p className="font-semibold text-[#152836]">
                {activePatient.medicalTeam || 'Não informado'}
              </p>
              {activePatient.allergiesCare && (
                <p className="text-xs text-[#C4550E] font-medium pt-0.5">
                  {activePatient.allergiesCare}
                </p>
              )}
            </div>

            <div className="space-y-2">
              <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#B88200]">
                <Compass className="w-3.5 h-3.5" />
                Saluve Play & progresso
              </p>
              <p className="font-semibold text-[#152836]">
                {pPet ? `${pPet.name} · Estágio ${pPet.stage}` : 'Companheiro ainda não criado'}
              </p>
              <p className="text-xs text-[#506575] tabular-nums">
                {pMissions.length} missões · {pFins.length} lançamentos
              </p>
              {pInts.length > 0 && (
                <div className="space-y-1 pt-0.5">
                  <div className="flex justify-between text-[11px] text-[#506575] tabular-nums">
                    <span>Média das intervenções</span>
                    <span className="font-bold text-[#1F8A5B]">{avgIntProgress}%</span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-[#DCE8F2] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-[#1F8A5B] to-[#3CC17E] transition-all"
                      style={{ width: `${avgIntProgress}%` }}
                    />
                  </div>
                </div>
              )}
            </div>
          </div>

          {activePatient.notes && (
            <div className="px-6 sm:px-7 py-4 border-t border-[#DCE8F2] bg-white/80 text-sm text-[#506575]">
              <span className="font-semibold text-[#152836]">Observações iniciais: </span>
              {activePatient.notes}
            </div>
          )}
        </div>

        {/* Sub-tabs */}
        <div className="inline-flex items-center gap-1 p-1.5 bg-[#E3EDF5] rounded-2xl no-print">
          <button
            onClick={() => setRecordTab('overview')}
            className={`px-4 py-2 text-xs font-semibold rounded-xl transition-all whitespace-nowrap ${
              recordTab === 'overview'
                ? 'bg-white text-[#152836] shadow-sm'
                : 'text-[#506575] hover:text-[#152836]'
            }`}
          >
            Módulos integrados
          </button>
          <button
            onClick={() => setRecordTab('timeline')}
            className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-xl transition-all whitespace-nowrap ${
              recordTab === 'timeline'
                ? 'bg-white text-[#152836] shadow-sm'
                : 'text-[#506575] hover:text-[#152836]'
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
                iconBg: 'bg-gradient-to-br from-[#1F8A5B] to-[#36AF73] text-white',
                tint: 'hover:bg-[#F3FBF7]',
              },
              {
                mod: 'evaluations' as NavModule,
                title: 'Avaliação psicopedagógica',
                detail: `${pEvals.length} avaliação(ões) vinculada(s)`,
                icon: Layers,
                iconBg: 'bg-gradient-to-br from-[#E5A500] to-[#F5BD28] text-[#152836]',
                tint: 'hover:bg-[#FFFBF0]',
              },
              {
                mod: 'interventions' as NavModule,
                title: 'Plano de intervenção',
                detail: `${pInts.length} objetivo(s) · média ${avgIntProgress}%`,
                icon: Target,
                iconBg: 'bg-gradient-to-br from-[#16794E] to-[#37B46E] text-white',
                tint: 'hover:bg-[#F3FBF7]',
              },
              {
                mod: 'aba' as NavModule,
                title: 'Módulo ABA',
                detail: `${pAba.length} programa(s) · ${pAbaSess.length} sessão(ões)`,
                icon: Activity,
                iconBg: 'bg-gradient-to-br from-[#0B74B8] to-[#34A8E8] text-white',
                tint: 'hover:bg-[#F2F8FD]',
              },
              {
                mod: 'screenings' as NavModule,
                title: 'Rastreamento DSM-5-TR',
                detail: `${pScreenings.length} registro(s) descritivo(s)`,
                icon: Calendar,
                iconBg: 'bg-gradient-to-br from-[#DC6819] to-[#F48B3B] text-white',
                tint: 'hover:bg-[#FFF6F0]',
              },
              {
                mod: 'evolutions' as NavModule,
                title: 'Evolução e relatórios',
                detail: `${pEvos.length} evolução(ões) / parecer(es)`,
                icon: FileText,
                iconBg: 'bg-gradient-to-br from-[#0E7A9D] to-[#1D9FBD] text-white',
                tint: 'hover:bg-[#F1FAFC]',
              },
            ].map((card) => {
              const Icon = card.icon;
              return (
                <button
                  key={card.mod}
                  onClick={() => onNavigateModule(card.mod, activePatient.id)}
                  className={`saluve-card saluve-card-interactive rounded-2xl p-5 text-left flex items-start gap-4 ${card.tint}`}
                >
                  <div
                    className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 shadow-sm ${card.iconBg}`}
                  >
                    <Icon className="w-6 h-6" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="font-display font-bold text-base text-[#152836]">
                      {card.title}
                    </h3>
                    <p className="text-xs text-[#506575] mt-1 tabular-nums">{card.detail}</p>
                  </div>
                </button>
              );
            })}
          </div>
        ) : (
          <div className="saluve-card rounded-3xl p-6 sm:p-7">
            <h3 className="font-display text-lg font-bold text-[#152836] mb-5">
              Linha do tempo cronológica unificada
            </h3>
            {timelineItems.length === 0 ? (
              <p className="text-sm text-[#506575] py-8 text-center">
                Nenhum evento registrado ainda no prontuário deste paciente.
              </p>
            ) : (
              <div className="relative pl-6 space-y-4">
                <div
                  className="absolute left-[7px] top-2 bottom-2 w-0.5 bg-[#DCE8F2]"
                  aria-hidden="true"
                />
                {timelineItems.map((item) => (
                  <div
                    key={item.id}
                    className="relative flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-[#E9F1F7] last:border-none last:pb-0"
                  >
                    <span
                      className={`absolute -left-6 top-1.5 w-4 h-4 rounded-full ring-4 ring-white ${item.dotBg}`}
                      aria-hidden="true"
                    />
                    <div className="min-w-0">
                      <p className={`text-xs font-semibold ${item.textColor}`}>
                        {item.category}
                      </p>
                      <p className="text-sm font-semibold text-[#152836] mt-0.5">{item.title}</p>
                      <p className="text-xs text-[#506575] mt-0.5">{item.detail}</p>
                    </div>
                    <span className="text-xs font-mono text-[#506575] tabular-nums shrink-0">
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
        description="Ambiente organizado com identificação visual, progresso das intervenções e acesso direto aos prontuários individuais."
        actions={
          <button
            onClick={openNew}
            className="saluve-btn-tactile inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-white text-[#0B74B8] text-sm font-bold whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            Novo paciente
          </button>
        }
        meta={
          <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-white/90 tabular-nums">
            <span>{patients.length} cadastrados</span>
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
          className="saluve-card rounded-3xl p-6 sm:p-8 space-y-5"
        >
          <div className="flex items-center justify-between border-b border-[#DCE8F2] pb-4">
            <h2 className="font-display text-xl font-bold text-[#152836]">
              {editing ? 'Editar paciente' : 'Cadastrar novo paciente'}
            </h2>
            <button
              type="button"
              onClick={() => {
                setShowForm(false);
                setEditing(null);
              }}
              className="text-xs font-semibold text-[#506575] hover:text-[#152836]"
            >
              Fechar
            </button>
          </div>
          {error && (
            <p className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-xl px-4 py-2.5">
              {error}
            </p>
          )}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <label className="block space-y-1.5">
              <span className="text-xs font-semibold text-[#506575]">Nome completo *</span>
              <input
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="saluve-input w-full px-3.5 py-2.5 text-sm"
              />
            </label>
            <label className="block space-y-1.5">
              <span className="text-xs font-semibold text-[#506575]">Data de nascimento *</span>
              <input
                required
                type="date"
                value={form.birthDate}
                onChange={(e) => setForm({ ...form, birthDate: e.target.value })}
                className="saluve-input w-full px-3.5 py-2.5 text-sm"
              />
            </label>
            <label className="block space-y-1.5">
              <span className="text-xs font-semibold text-[#506575]">Responsável principal</span>
              <input
                value={form.guardianName}
                onChange={(e) => setForm({ ...form, guardianName: e.target.value })}
                className="saluve-input w-full px-3.5 py-2.5 text-sm"
              />
            </label>
            <label className="block space-y-1.5">
              <span className="text-xs font-semibold text-[#506575]">Telefone do responsável</span>
              <input
                value={form.guardianPhone}
                onChange={(e) => setForm({ ...form, guardianPhone: e.target.value })}
                placeholder="(00) 00000-0000"
                className="saluve-input w-full px-3.5 py-2.5 text-sm"
              />
            </label>
            <label className="block space-y-1.5">
              <span className="text-xs font-semibold text-[#506575]">E-mail do responsável</span>
              <input
                type="email"
                value={form.guardianEmail}
                onChange={(e) => setForm({ ...form, guardianEmail: e.target.value })}
                className="saluve-input w-full px-3.5 py-2.5 text-sm"
              />
            </label>
            <label className="block space-y-1.5">
              <span className="text-xs font-semibold text-[#506575]">Contato secundário / emergência</span>
              <input
                value={form.secondaryContact}
                onChange={(e) => setForm({ ...form, secondaryContact: e.target.value })}
                placeholder="Nome, parentesco e telefone"
                className="saluve-input w-full px-3.5 py-2.5 text-sm"
              />
            </label>
            <label className="block space-y-1.5 md:col-span-2">
              <span className="text-xs font-semibold text-[#506575]">Endereço residencial</span>
              <input
                value={form.address}
                onChange={(e) => setForm({ ...form, address: e.target.value })}
                className="saluve-input w-full px-3.5 py-2.5 text-sm"
              />
            </label>
            <label className="block space-y-1.5">
              <span className="text-xs font-semibold text-[#506575]">Instituição escolar</span>
              <input
                value={form.school}
                onChange={(e) => setForm({ ...form, school: e.target.value })}
                className="saluve-input w-full px-3.5 py-2.5 text-sm"
              />
            </label>
            <label className="block space-y-1.5">
              <span className="text-xs font-semibold text-[#506575]">Etapa escolar</span>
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
              <span className="text-xs font-semibold text-[#506575]">Professor(a) / coordenação</span>
              <input
                value={form.teacherName}
                onChange={(e) => setForm({ ...form, teacherName: e.target.value })}
                className="saluve-input w-full px-3.5 py-2.5 text-sm"
              />
            </label>
            <label className="block space-y-1.5">
              <span className="text-xs font-semibold text-[#506575]">Turno</span>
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
              <span className="text-xs font-semibold text-[#506575]">Equipe médica / terapêutica</span>
              <input
                value={form.medicalTeam}
                onChange={(e) => setForm({ ...form, medicalTeam: e.target.value })}
                placeholder="Ex.: Neuropediatra, fonoaudióloga, TO…"
                className="saluve-input w-full px-3.5 py-2.5 text-sm"
              />
            </label>
            <label className="block space-y-1.5">
              <span className="text-xs font-semibold text-[#506575]">Status do acompanhamento</span>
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
            <span className="text-xs font-semibold text-[#506575]">
              Alergias, sensibilidades e cuidados importantes
            </span>
            <input
              value={form.allergiesCare}
              onChange={(e) => setForm({ ...form, allergiesCare: e.target.value })}
              className="saluve-input w-full px-3.5 py-2.5 text-sm"
            />
          </label>
          <label className="block space-y-1.5">
            <span className="text-xs font-semibold text-[#506575]">Observações iniciais</span>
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
              className="saluve-btn-tactile px-6 py-2.5 rounded-xl bg-gradient-to-r from-[#0B74B8] to-[#259BE0] text-white text-sm font-bold disabled:opacity-50"
            >
              {saving ? 'Salvando…' : editing ? 'Salvar alterações' : 'Cadastrar paciente'}
            </button>
            <button
              type="button"
              onClick={() => {
                setShowForm(false);
                setEditing(null);
              }}
              className="px-4 py-2.5 rounded-xl border border-[#DCE8F2] bg-white text-sm font-medium text-[#506575] hover:bg-[#F3F8FC]"
            >
              Cancelar
            </button>
          </div>
        </form>
      )}

      {/* Search & Status Filter Strip */}
      <div className="flex flex-col md:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[#0B74B8] absolute left-4 top-1/2 -translate-y-1/2" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar por nome do paciente, responsável ou escola…"
            className="saluve-input w-full pl-11 pr-4 py-3 text-sm"
          />
        </div>
        <div className="inline-flex items-center gap-1 p-1 bg-[#E3EDF5] rounded-2xl self-start">
          {[
            { id: 'all' as const, label: 'Todos' },
            { id: 'active' as const, label: 'Ativos' },
            { id: 'paused' as const, label: 'Em pausa' },
            { id: 'discharged' as const, label: 'Alta' },
          ].map((f) => (
            <button
              key={f.id}
              onClick={() => setStatusFilter(f.id)}
              className={`px-3.5 py-2 text-xs font-semibold rounded-xl whitespace-nowrap transition-all ${
                statusFilter === f.id
                  ? 'bg-white text-[#152836] shadow-sm'
                  : 'text-[#506575] hover:text-[#152836]'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="saluve-card rounded-3xl p-12 text-center">
          <div className="w-14 h-14 rounded-2xl bg-[#E8F4FC] text-[#0B74B8] flex items-center justify-center mx-auto mb-3">
            <Users className="w-7 h-7" />
          </div>
          <p className="font-display font-bold text-base text-[#152836]">
            {patients.length === 0
              ? 'Nenhum paciente cadastrado ainda'
              : 'Nenhum paciente corresponde à busca'}
          </p>
          <p className="text-sm text-[#506575] mt-1">
            {patients.length === 0
              ? 'Clique em "Novo paciente" para iniciar seu primeiro prontuário.'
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
                className="saluve-card saluve-card-interactive rounded-3xl p-5 flex flex-col justify-between gap-4"
              >
                <div className="space-y-3.5">
                  <div className="flex items-start gap-3.5">
                    <div
                      className={`w-12 h-12 rounded-2xl flex items-center justify-center font-display text-base font-bold shrink-0 shadow-sm ${getAvatarClass(
                        p.id
                      )}`}
                    >
                      {getInitials(p.name)}
                    </div>
                    <div className="min-w-0 flex-1">
                      <h3 className="font-display font-bold text-base text-[#152836] truncate">
                        {p.name}
                      </h3>
                      <p className="text-xs text-[#506575] mt-0.5 tabular-nums">
                        {age !== null ? `${age} anos` : 'Idade pendente'}
                        {' · '}
                        <span
                          className={
                            p.status === 'active'
                              ? 'text-[#1F8A5B] font-semibold'
                              : p.status === 'paused'
                                ? 'text-[#DC6819] font-semibold'
                                : 'text-[#506575]'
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
                        <p className="text-xs text-[#506575] mt-0.5 truncate">
                          {p.schoolStage || ''}
                          {p.schoolStage && p.guardianName ? ' · ' : ''}
                          {p.guardianName ? `Resp.: ${p.guardianName}` : ''}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Mini progress visual */}
                  <div className="rounded-2xl bg-[#F4F9FD] px-3.5 py-2.5 space-y-1.5">
                    <div className="flex items-center justify-between text-[11px] text-[#506575] tabular-nums">
                      <span>
                        {pInts.length} objetivo(s) · {pAbaSess} ABA · {pEvos} evol.
                      </span>
                      <span className="font-bold text-[#0B74B8]">{avgProg}%</span>
                    </div>
                    <div className="w-full h-2 rounded-full bg-[#DCE8F2] overflow-hidden">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-[#0B74B8] via-[#259BE0] to-[#37B46E] transition-all"
                        style={{ width: `${Math.max(avgProg, pInts.length > 0 ? 8 : 0)}%` }}
                      />
                    </div>
                    {pPet && (
                      <p className="text-[11px] font-medium text-[#DC6819] flex items-center gap-1 pt-0.5">
                        <Compass className="w-3 h-3" />
                        Companheiro {pPet.name} ativo (Estágio {pPet.stage})
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-2 pt-1">
                  <button
                    onClick={() => onSelectPatient(p.id)}
                    className="saluve-btn-tactile flex-1 py-2.5 px-3 rounded-xl bg-gradient-to-r from-[#0B74B8] to-[#259BE0] text-white text-xs font-bold whitespace-nowrap"
                  >
                    Abrir prontuário
                  </button>
                  <button
                    onClick={() => onNavigateModule('saluve_play', p.id)}
                    className="py-2.5 px-3.5 rounded-xl bg-[#FFF3E8] text-[#C4550E] text-xs font-bold hover:bg-[#FFE6CF] transition-colors whitespace-nowrap"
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
