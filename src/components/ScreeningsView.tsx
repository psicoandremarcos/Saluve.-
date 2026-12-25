import { useEffect, useState } from 'react';
import { Compass, Edit3, Info, Plus, Printer, Trash2 } from 'lucide-react';
import {
  CLASSIFICATION_LEVELS,
  DSM_SCREENING_DOMAINS,
  RESPONDENT_LABELS,
} from '../lib/dsmDomains';
import { deleteRecord, saveScreening } from '../lib/firestoreService';
import { ModuleHeader } from './ModuleHeader';
import { SaluveLogo } from './SaluveLogo';
import type { Patient, Screening } from '../types/saluve';

interface ScreeningsViewProps {
  ownerUid: string;
  patients: Patient[];
  screenings: Screening[];
  initialPatientId: string | null;
  onRefresh: () => Promise<void>;
}

const LEVEL_STYLES = [
  { bg: 'bg-[#F2F8FD]', border: 'border-[#CFE3F4]', label: 'text-[#0B74B8]' },
  { bg: 'bg-[#FFF9E6]', border: 'border-[#F3E2A6]', label: 'text-[#B88200]' },
  { bg: 'bg-[#FFF3E8]', border: 'border-[#F3D2B6]', label: 'text-[#C4550E]' },
  { bg: 'bg-[#EFFAF4]', border: 'border-[#CBEAD9]', label: 'text-[#16794E]' },
];

export function ScreeningsView({
  ownerUid,
  patients,
  screenings,
  initialPatientId,
  onRefresh,
}: ScreeningsViewProps) {
  const [selectedPatientId, setSelectedPatientId] = useState(
    initialPatientId || patients[0]?.id || ''
  );
  const [domainFilter, setDomainFilter] = useState('all');
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<Screening | null>(null);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    domain: DSM_SCREENING_DOMAINS[0].label,
    instrumentName: '',
    instrumentVersion: '',
    ageRange: '',
    referencePopulation: '',
    purpose: '',
    technicalReference: 'DSM-5-TR (referência classificatória)',
    licensingNotes: '',
    respondentType: 'professional' as Screening['respondentType'],
    classificationLevel: 'rastreamento' as Screening['classificationLevel'],
    appliedDate: new Date().toISOString().slice(0, 10),
    attentionPoints: '',
    observations: '',
  });

  useEffect(() => {
    if (initialPatientId) setSelectedPatientId(initialPatientId);
  }, [initialPatientId]);

  const openNew = () => {
    setEditing(null);
    setForm({
      domain: DSM_SCREENING_DOMAINS[0].label,
      instrumentName: '',
      instrumentVersion: '',
      ageRange: '',
      referencePopulation: '',
      purpose: '',
      technicalReference: 'DSM-5-TR (referência classificatória)',
      licensingNotes: '',
      respondentType: 'professional',
      classificationLevel: 'rastreamento',
      appliedDate: new Date().toISOString().slice(0, 10),
      attentionPoints: '',
      observations: '',
    });
    setShowForm(true);
  };

  const openEdit = (s: Screening) => {
    setEditing(s);
    setSelectedPatientId(s.patientId);
    setForm({
      domain: s.domain,
      instrumentName: s.instrumentName,
      instrumentVersion: s.instrumentVersion || '',
      ageRange: s.ageRange || '',
      referencePopulation: s.referencePopulation || '',
      purpose: s.purpose || '',
      technicalReference: s.technicalReference || 'DSM-5-TR (referência classificatória)',
      licensingNotes: s.licensingNotes || '',
      respondentType: s.respondentType,
      classificationLevel: s.classificationLevel,
      appliedDate: s.appliedDate,
      attentionPoints: s.attentionPoints || '',
      observations: s.observations || '',
    });
    setShowForm(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPatientId || !form.instrumentName.trim()) return;
    setSaving(true);
    try {
      await saveScreening(ownerUid, { patientId: selectedPatientId, ...form }, editing?.id);
      await onRefresh();
      setShowForm(false);
      setEditing(null);
    } finally {
      setSaving(false);
    }
  };

  const visible = screenings.filter((s) => {
    const matchPatient = !selectedPatientId || s.patientId === selectedPatientId;
    const matchDomain = domainFilter === 'all' || s.domain === domainFilter;
    return matchPatient && matchDomain;
  });

  return (
    <div className="module-workspace module-workspace--screenings space-y-6 animate-soft-pop">
      <div className="hidden print:flex items-center justify-between pb-4 border-b border-gray-300">
        <SaluveLogo size="sm" />
        <span className="text-xs text-gray-500">Rastreamento do Desenvolvimento (DSM-5-TR)</span>
      </div>

      <ModuleHeader
        theme="orange"
        icon={Compass}
        eyebrow="Domínios do desenvolvimento"
        title="Rastreamento do desenvolvimento"
        description="Organizado por domínios com referência classificatória no DSM-5-TR. Não gera diagnóstico automático nem reproduz escalas protegidas."
        actions={
          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white/20 hover:bg-white/30 text-white text-sm font-semibold backdrop-blur-sm whitespace-nowrap"
            >
              <Printer className="w-4 h-4" />
              Imprimir
            </button>
            <button
              onClick={openNew}
              disabled={patients.length === 0}
              className="saluve-btn-tactile inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-white text-[#C4550E] text-sm font-bold disabled:opacity-50 whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              Novo registro
            </button>
          </div>
        }
        meta={
          <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-white/90 tabular-nums">
            <span>{visible.length} registro(s)</span>
            <span aria-hidden="true">·</span>
            <span>{DSM_SCREENING_DOMAINS.length} domínios de referência</span>
          </div>
        }
      />

      {/* Explicit 4-Level Distinction with soft warm palette */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        {CLASSIFICATION_LEVELS.map((lvl, idx) => {
          const st = LEVEL_STYLES[idx % LEVEL_STYLES.length];
          return (
            <div
              key={lvl.id}
              className={`rounded-2xl border p-4 ${st.bg} ${st.border}`}
            >
              <p className={`font-display font-bold text-sm ${st.label}`}>{lvl.label}</p>
              <p className="text-xs text-[#506575] mt-1 leading-relaxed">{lvl.description}</p>
            </div>
          );
        })}
      </div>

      {/* Filters */}
      <div className="saluve-card rounded-2xl p-4 flex flex-col sm:flex-row gap-3 no-print">
        <select
          value={selectedPatientId}
          onChange={(e) => setSelectedPatientId(e.target.value)}
          className="saluve-input flex-1 px-3.5 py-2.5 text-sm"
        >
          <option value="">Todos os pacientes</option>
          {patients.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </select>
        <select
          value={domainFilter}
          onChange={(e) => setDomainFilter(e.target.value)}
          className="saluve-input flex-1 px-3.5 py-2.5 text-sm"
        >
          <option value="all">Todos os domínios (DSM-5-TR)</option>
          {DSM_SCREENING_DOMAINS.map((d) => (
            <option key={d.id} value={d.label}>
              {d.label}
            </option>
          ))}
        </select>
      </div>

      {showForm && (
        <form onSubmit={handleSave} className="saluve-card rounded-3xl p-6 sm:p-8 space-y-4">
          <div className="flex items-start gap-2.5 p-3.5 rounded-2xl bg-[#FFF6DC] border border-[#F3E2A6] text-xs text-[#152836]">
            <Info className="w-4 h-4 text-[#C4550E] shrink-0 mt-0.5" />
            <span>
              Registre apenas metadados e observações clínicas/descritivas autorizadas. Não insira
              itens integrais de testes ou escalas protegidas por direitos autorais.
            </span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <label className="block space-y-1.5">
              <span className="text-xs font-semibold text-[#506575]">Paciente *</span>
              <select
                required
                value={selectedPatientId}
                onChange={(e) => setSelectedPatientId(e.target.value)}
                className="saluve-input w-full px-3.5 py-2.5 text-sm"
              >
                {patients.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="block space-y-1.5">
              <span className="text-xs font-semibold text-[#506575]">Domínio DSM-5-TR *</span>
              <select
                value={form.domain}
                onChange={(e) => setForm({ ...form, domain: e.target.value })}
                className="saluve-input w-full px-3.5 py-2.5 text-sm"
              >
                {DSM_SCREENING_DOMAINS.map((d) => (
                  <option key={d.id} value={d.label}>
                    {d.label}
                  </option>
                ))}
              </select>
            </label>
            <label className="block space-y-1.5">
              <span className="text-xs font-semibold text-[#506575]">
                Nome do instrumento / protocolo *
              </span>
              <input
                required
                value={form.instrumentName}
                onChange={(e) => setForm({ ...form, instrumentName: e.target.value })}
                placeholder="Ex.: Protocolo observacional escolar / referência técnica"
                className="saluve-input w-full px-3.5 py-2.5 text-sm"
              />
            </label>
            <label className="block space-y-1.5">
              <span className="text-xs font-semibold text-[#506575]">Versão / edição</span>
              <input
                value={form.instrumentVersion}
                onChange={(e) => setForm({ ...form, instrumentVersion: e.target.value })}
                className="saluve-input w-full px-3.5 py-2.5 text-sm"
              />
            </label>
            <label className="block space-y-1.5">
              <span className="text-xs font-semibold text-[#506575]">Faixa etária</span>
              <input
                value={form.ageRange}
                onChange={(e) => setForm({ ...form, ageRange: e.target.value })}
                placeholder="Ex.: 6 a 12 anos"
                className="saluve-input w-full px-3.5 py-2.5 text-sm"
              />
            </label>
            <label className="block space-y-1.5">
              <span className="text-xs font-semibold text-[#506575]">População de referência</span>
              <input
                value={form.referencePopulation}
                onChange={(e) => setForm({ ...form, referencePopulation: e.target.value })}
                className="saluve-input w-full px-3.5 py-2.5 text-sm"
              />
            </label>
            <label className="block space-y-1.5">
              <span className="text-xs font-semibold text-[#506575]">Informante / respondente</span>
              <select
                value={form.respondentType}
                onChange={(e) =>
                  setForm({
                    ...form,
                    respondentType: e.target.value as Screening['respondentType'],
                  })
                }
                className="saluve-input w-full px-3.5 py-2.5 text-sm"
              >
                <option value="professional">Profissional</option>
                <option value="guardian">Responsável / Família</option>
                <option value="teacher">Professor(a) / Escola</option>
              </select>
            </label>
            <label className="block space-y-1.5">
              <span className="text-xs font-semibold text-[#506575]">Classificação do registro</span>
              <select
                value={form.classificationLevel}
                onChange={(e) =>
                  setForm({
                    ...form,
                    classificationLevel: e.target.value as Screening['classificationLevel'],
                  })
                }
                className="saluve-input w-full px-3.5 py-2.5 text-sm"
              >
                {CLASSIFICATION_LEVELS.map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.label}
                  </option>
                ))}
              </select>
            </label>
            <label className="block space-y-1.5">
              <span className="text-xs font-semibold text-[#506575]">Data da aplicação</span>
              <input
                type="date"
                value={form.appliedDate}
                onChange={(e) => setForm({ ...form, appliedDate: e.target.value })}
                className="saluve-input w-full px-3.5 py-2.5 text-sm"
              />
            </label>
            <label className="block space-y-1.5">
              <span className="text-xs font-semibold text-[#506575]">
                Licenciamento / condições de uso
              </span>
              <input
                value={form.licensingNotes}
                onChange={(e) => setForm({ ...form, licensingNotes: e.target.value })}
                placeholder="Ex.: Domínio público / uso institucional"
                className="saluve-input w-full px-3.5 py-2.5 text-sm"
              />
            </label>
          </div>
          <label className="block space-y-1.5">
            <span className="text-xs font-semibold text-[#506575]">
              Referência técnica e finalidade
            </span>
            <input
              value={form.technicalReference}
              onChange={(e) => setForm({ ...form, technicalReference: e.target.value })}
              className="saluve-input w-full px-3.5 py-2.5 text-sm"
            />
          </label>
          <label className="block space-y-1.5">
            <span className="text-xs font-semibold text-[#506575]">
              Pontos que merecem investigação
            </span>
            <textarea
              rows={2}
              value={form.attentionPoints}
              onChange={(e) => setForm({ ...form, attentionPoints: e.target.value })}
              className="saluve-input w-full px-3.5 py-2.5 text-sm"
            />
          </label>
          <label className="block space-y-1.5">
            <span className="text-xs font-semibold text-[#506575]">Observações descritivas</span>
            <textarea
              rows={3}
              value={form.observations}
              onChange={(e) => setForm({ ...form, observations: e.target.value })}
              className="saluve-input w-full px-3.5 py-2.5 text-sm"
            />
          </label>
          <div className="flex gap-3 pt-1">
            <button
              type="submit"
              disabled={saving}
              className="saluve-btn-tactile px-6 py-2.5 rounded-xl bg-gradient-to-r from-[#DC6819] to-[#F48B3B] text-white text-sm font-bold disabled:opacity-50"
            >
              {saving ? 'Salvando…' : editing ? 'Salvar alterações' : 'Salvar rastreamento'}
            </button>
            <button
              type="button"
              onClick={() => {
                setShowForm(false);
                setEditing(null);
              }}
              className="px-4 py-2.5 rounded-xl border border-[#DCE8F2] bg-white text-sm font-medium text-[#506575]"
            >
              Cancelar
            </button>
          </div>
        </form>
      )}

      {visible.length === 0 ? (
        <div className="saluve-card rounded-3xl p-12 text-center">
          <div className="w-14 h-14 rounded-2xl bg-[#FFF3E8] text-[#DC6819] flex items-center justify-center mx-auto mb-3">
            <Compass className="w-7 h-7" />
          </div>
          <p className="text-sm text-[#506575]">Nenhum registro de rastreamento encontrado.</p>
        </div>
      ) : (
        <div className="space-y-3.5">
          {visible.map((s) => {
            const patName = patients.find((p) => p.id === s.patientId)?.name || 'Paciente';
            const lvl =
              CLASSIFICATION_LEVELS.find((l) => l.id === s.classificationLevel)?.label ||
              s.classificationLevel;
            return (
              <div
                key={s.id}
                className="saluve-card rounded-3xl overflow-hidden"
              >
                <div className="px-5 py-3.5 bg-[#FFF6EE] border-b border-[#F3D2B6] flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs font-bold text-[#C4550E]">
                    {s.domain} · {lvl}
                  </p>
                  <div className="flex items-center gap-1 no-print">
                    <button
                      onClick={() => openEdit(s)}
                      className="p-1.5 rounded-lg text-[#506575] hover:text-[#0B74B8] hover:bg-white/80"
                      title="Editar registro"
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>
                    <button
                      onClick={async () => {
                        await deleteRecord('screenings', s.id);
                        await onRefresh();
                      }}
                      className="p-1.5 rounded-lg text-[#506575] hover:text-red-700 hover:bg-red-50"
                      title="Remover registro"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div className="p-5 space-y-2.5">
                  <div>
                    <h3 className="font-display font-bold text-lg text-[#152836]">
                      {s.instrumentName}
                      {s.instrumentVersion ? ` (${s.instrumentVersion})` : ''}
                    </h3>
                    <p className="text-xs text-[#506575] mt-0.5 tabular-nums">
                      {patName} · Respondente: {RESPONDENT_LABELS[s.respondentType]} ·{' '}
                      {s.appliedDate.split('-').reverse().join('/')}
                    </p>
                  </div>
                  {s.attentionPoints && (
                    <div className="rounded-2xl bg-[#FFF9E6] px-3.5 py-2.5 text-sm text-[#152836]">
                      <span className="font-bold text-[#B88200]">Pontos de atenção: </span>
                      {s.attentionPoints}
                    </div>
                  )}
                  {s.observations && (
                    <p className="text-sm text-[#506575] leading-relaxed">{s.observations}</p>
                  )}
                  <p className="text-xs text-[#506575] pt-2 border-t border-[#E9F1F7]">
                    {s.technicalReference}
                    {s.ageRange ? ` · Faixa etária: ${s.ageRange}` : ''}
                    {s.licensingNotes ? ` · Uso: ${s.licensingNotes}` : ''}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
