import { useEffect, useState } from 'react';
import { Compass, Edit3, Info, Plus, Printer, Trash2 } from 'lucide-react';
import {
  CLASSIFICATION_LEVELS,
  DSM_SCREENING_DOMAINS,
  RESPONDENT_LABELS,
} from '../lib/dsmDomains';
import { deleteRecord, saveScreening } from '../lib/firestoreService';
import { camposVisiveisEdicaoLegada, observacoesVisiveisRastreamento, pontosAtencaoVisiveisRastreamento, preservarPayloadNaEdicaoLegada } from '../lib/rastreamento';
import { ModuleHeader } from './ModuleHeader';
import { SaluveLogo } from './SaluveLogo';
import type { Anamnesis, Patient, Screening } from '../types/saluve'; import RastreamentoEstruturado from './RastreamentoEstruturado';

interface ScreeningsViewProps {
  ownerUid: string;
  patients: Patient[];
  screenings: Screening[];
  anamneses?: Anamnesis[];
  initialPatientId: string | null;
  professionalName?: string;
  onRefresh: () => Promise<void>;
}

const LEVEL_ACCENTS = [
  { dot: 'bg-[#21B8A8]', label: 'text-[#21B8A8]' },
  { dot: 'bg-[#D6A111]', label: 'text-[#C94437]' },
  { dot: 'bg-[#FF6F61]', label: 'text-[#FF6F61]' },
  { dot: 'bg-[#155B52]', label: 'text-[#155B52]' },
];

export function ScreeningsView(props: ScreeningsViewProps) { return (<div className="space-y-6"><RastreamentoEstruturado patients={props.patients} screenings={props.screenings} anamneses={props.anamneses} ownerUid={props.ownerUid} professionalName={props.professionalName} /><ScreeningsViewLegado {...props} /></div>); } function ScreeningsViewLegado({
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
      ...camposVisiveisEdicaoLegada(s),
    });
    setShowForm(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPatientId || !form.instrumentName.trim()) return;
    setSaving(true);
    try {
      await saveScreening(ownerUid, preservarPayloadNaEdicaoLegada(editing, { patientId: selectedPatientId, ...form }), editing?.id);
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
        theme="coral"
        icon={Compass}
        eyebrow="Domínios do desenvolvimento"
        title="Rastreamento do desenvolvimento"
        description="Organizado por domínios com referência classificatória no DSM-5-TR. Não gera diagnóstico automático nem reproduz escalas protegidas."
        actions={
          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => window.print()}
              className="min-h-[44px] inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-[#B7CECB] bg-white hover:bg-[#EEF4F2] text-[#1D4A4E] text-sm font-semibold whitespace-nowrap"
            >
              <Printer className="w-4 h-4" />
              Imprimir
            </button>
            <button
              onClick={openNew}
              disabled={patients.length === 0}
              className="saluve-btn-tactile min-h-[44px] inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#FFD34E] hover:bg-[#ffdc6a] text-[#123F46] text-sm font-bold disabled:opacity-50 whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              Novo registro
            </button>
          </div>
        }
        meta={
          <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-white/95 tabular-nums">
            <span>{visible.length} registro(s)</span>
            <span aria-hidden="true">·</span>
            <span>{DSM_SCREENING_DOMAINS.length} domínios de referência</span>
          </div>
        }
      />

      {/* Explicit 4-Level Distinction — Clean Reference Matrix */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        {CLASSIFICATION_LEVELS.map((lvl, idx) => {
          const st = LEVEL_ACCENTS[idx % LEVEL_ACCENTS.length];
          return (
            <div
              key={lvl.id}
              className="bg-white border border-[#CFE0DC] rounded-2xl p-4 shadow-xs"
            >
              <div className="flex items-center gap-2">
                <span className={`w-2 h-2 rounded-full shrink-0 ${st.dot}`} />
                <p className={`font-display font-bold text-sm ${st.label}`}>{lvl.label}</p>
              </div>
              <p className="text-xs text-[#385558] mt-1.5 leading-relaxed">{lvl.description}</p>
            </div>
          );
        })}
      </div>

      {/* Filters */}
      <div className="bg-white border border-[#CFE0DC] rounded-2xl p-4 flex flex-col sm:flex-row gap-3 no-print shadow-xs">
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
        <form
          onSubmit={handleSave}
          className="bg-white border border-[#CFE0DC] rounded-2xl p-6 sm:p-8 space-y-5 shadow-xs"
        >
          <div className="flex items-center justify-between border-b border-[#E3ECE9] pb-3.5">
            <h2 className="font-display text-xl font-bold text-[#123F46]">
              {editing ? 'Editar registro de rastreamento' : 'Novo registro de rastreamento'}
            </h2>
            <button
              type="button"
              onClick={() => {
                setShowForm(false);
                setEditing(null);
              }}
              className="text-xs font-semibold text-[#385558] hover:text-[#123F46]"
            >
              Fechar
            </button>
          </div>
          <div className="flex items-start gap-2.5 p-3.5 rounded-xl bg-[#FFF8DC] border border-[#F5DC86] text-xs text-[#1D4A4E]">
            <Info className="w-4 h-4 text-[#FF6F61] shrink-0 mt-0.5" />
            <span>
              Registre apenas metadados e observações clínicas/descritivas autorizadas. Não insira
              itens integrais de testes ou escalas protegidas por direitos autorais.
            </span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <label className="block space-y-1.5">
              <span className="text-xs font-semibold text-[#385558]">Paciente *</span>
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
              <span className="text-xs font-semibold text-[#385558]">Domínio DSM-5-TR *</span>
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
              <span className="text-xs font-semibold text-[#385558]">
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
              <span className="text-xs font-semibold text-[#385558]">Versão / edição</span>
              <input
                value={form.instrumentVersion}
                onChange={(e) => setForm({ ...form, instrumentVersion: e.target.value })}
                className="saluve-input w-full px-3.5 py-2.5 text-sm"
              />
            </label>
            <label className="block space-y-1.5">
              <span className="text-xs font-semibold text-[#385558]">Faixa etária</span>
              <input
                value={form.ageRange}
                onChange={(e) => setForm({ ...form, ageRange: e.target.value })}
                placeholder="Ex.: 6 a 12 anos"
                className="saluve-input w-full px-3.5 py-2.5 text-sm"
              />
            </label>
            <label className="block space-y-1.5">
              <span className="text-xs font-semibold text-[#385558]">População de referência</span>
              <input
                value={form.referencePopulation}
                onChange={(e) => setForm({ ...form, referencePopulation: e.target.value })}
                className="saluve-input w-full px-3.5 py-2.5 text-sm"
              />
            </label>
            <label className="block space-y-1.5">
              <span className="text-xs font-semibold text-[#385558]">Informante / respondente</span>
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
              <span className="text-xs font-semibold text-[#385558]">Classificação do registro</span>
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
              <span className="text-xs font-semibold text-[#385558]">Data da aplicação</span>
              <input
                type="date"
                value={form.appliedDate}
                onChange={(e) => setForm({ ...form, appliedDate: e.target.value })}
                className="saluve-input w-full px-3.5 py-2.5 text-sm font-mono tabular-nums"
              />
            </label>
            <label className="block space-y-1.5">
              <span className="text-xs font-semibold text-[#385558]">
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
            <span className="text-xs font-semibold text-[#385558]">
              Referência técnica e finalidade
            </span>
            <input
              value={form.technicalReference}
              onChange={(e) => setForm({ ...form, technicalReference: e.target.value })}
              className="saluve-input w-full px-3.5 py-2.5 text-sm"
            />
          </label>
          <label className="block space-y-1.5">
            <span className="text-xs font-semibold text-[#385558]">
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
            <span className="text-xs font-semibold text-[#385558]">Observações descritivas</span>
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
              className="saluve-btn-tactile min-h-[44px] px-6 py-2.5 rounded-xl bg-[#FF6F61] hover:bg-[#C94437] text-white text-sm font-semibold disabled:opacity-50"
            >
              {saving ? 'Salvando…' : editing ? 'Salvar alterações' : 'Salvar rastreamento'}
            </button>
            <button
              type="button"
              onClick={() => {
                setShowForm(false);
                setEditing(null);
              }}
              className="min-h-[44px] px-4 py-2.5 rounded-xl border border-[#B7CECB] bg-white text-sm font-medium text-[#1D4A4E] hover:bg-[#EEF4F2]"
            >
              Cancelar
            </button>
          </div>
        </form>
      )}

      {visible.length === 0 ? (
        <div className="bg-white border border-[#CFE0DC] rounded-2xl p-12 text-center shadow-xs">
          <div className="w-14 h-14 rounded-2xl bg-[#FFF8DC] border border-[#F5DC86] text-[#FF6F61] flex items-center justify-center mx-auto mb-3.5">
            <Compass className="w-7 h-7" />
          </div>
          <p className="font-display font-bold text-lg text-[#123F46] mb-1">
            Nenhum registro de rastreamento encontrado
          </p>
          <p className="text-sm text-[#385558]">
            Cadastre observações estruturadas por domínio do DSM-5-TR.
          </p>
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
                className="bg-white border border-[#CFE0DC] hover:border-[#B7CECB] rounded-2xl overflow-hidden shadow-xs transition-colors"
              >
                <div className="px-5 py-3.5 bg-[#EEF4F2] border-b border-[#E3ECE9] flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="w-2 h-2 rounded-full bg-[#FF6F61] shrink-0" />
                    <p className="text-xs font-semibold text-[#9E3127]">
                      {s.domain} · {lvl}
                    </p>
                  </div>
                  <div className="flex items-center gap-1 no-print">
                    <button
                      onClick={() => openEdit(s)}
                      className="p-1.5 rounded-lg text-[#5A7679] hover:text-[#21B8A8] hover:bg-white transition-colors"
                      title="Editar registro"
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>
                    <button
                      onClick={async () => {
                        await deleteRecord('screenings', s.id);
                        await onRefresh();
                      }}
                      className="p-1.5 rounded-lg text-[#5A7679] hover:text-red-700 hover:bg-red-50 transition-colors"
                      title="Remover registro"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div className="p-5 space-y-2.5">
                  <div>
                    <h3 className="font-display font-bold text-lg text-[#123F46]">
                      {s.instrumentName}
                      {s.instrumentVersion ? ` (${s.instrumentVersion})` : ''}
                    </h3>
                    <p className="text-xs text-[#5A7679] mt-1 tabular-nums">
                      <span className="font-medium text-[#1D4A4E]">{patName}</span> · Respondente:{' '}
                      {RESPONDENT_LABELS[s.respondentType]} ·{' '}
                      <span className="font-mono">{s.appliedDate.split('-').reverse().join('/')}</span>
                    </p>
                  </div>
                  {pontosAtencaoVisiveisRastreamento(s) && (
                    <div className="rounded-xl bg-[#FFF8DC] border border-[#F5DC86] px-3.5 py-2.5 text-sm text-[#123F46] whitespace-pre-wrap">
                      <span className="font-semibold text-[#C94437]">Pontos de atenção: </span>
                      {pontosAtencaoVisiveisRastreamento(s)}
                    </div>
                  )}
                  {observacoesVisiveisRastreamento(s) && (
                    <p className="text-sm text-[#385558] leading-relaxed whitespace-pre-wrap">{observacoesVisiveisRastreamento(s)}</p>
                  )}
                  <p className="text-xs text-[#5A7679] pt-2.5 border-t border-[#E3ECE9]">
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
