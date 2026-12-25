import { useState } from 'react';
import {
  CheckCircle2,
  Download,
  Lock,
  Save,
  Settings,
  Shield,
  Sparkles,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { foxAudio } from '../lib/foxAudio';
import { ModuleHeader } from './ModuleHeader';
import type { NavModule } from '../types/saluve';

interface SettingsViewProps {
  calmMode: boolean;
  onToggleCalmMode: () => void;
  soundEnabled: boolean;
  onToggleSound: () => void;
  patientsCount: number;
  evolutionsCount: number;
  sessionsCount: number;
  onExportBackup: () => void;
  onOpenAdmin?: () => void;
  onNavigate?: (mod: NavModule) => void;
}

export function SettingsView({
  calmMode,
  onToggleCalmMode,
  soundEnabled,
  onToggleSound,
  patientsCount,
  evolutionsCount,
  sessionsCount,
  onExportBackup,
}: SettingsViewProps) {
  const { profile, isAdmin, updateMyProfile } = useAuth();
  const [displayName, setDisplayName] = useState(profile?.displayName || '');
  const [specialty, setSpecialty] = useState(profile?.specialty || '');
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!displayName.trim()) return;
    setSaving(true);
    setSavedMsg(null);
    try {
      await updateMyProfile(displayName, specialty);
      setSavedMsg('Perfil profissional atualizado e salvo.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6 animate-soft-pop">
      <ModuleHeader
        theme="navy"
        icon={Settings}
        eyebrow="Preferências e conta"
        title="Configurações do ambiente"
        description="Personalize sua assinatura técnica para pareceres, ajuste conforto sensorial, áudio do Saluve Play e exporte cópias de segurança."
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Profile Form */}
        <form
          onSubmit={handleSaveProfile}
          className="lg:col-span-7 bg-white border border-[#E2E8F0] rounded-2xl p-6 sm:p-7 space-y-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)]"
        >
          <div className="border-b border-[#E2E8F0] pb-4">
            <h2 className="font-heading text-lg font-bold text-[#0F172A]">
              Identificação profissional
            </h2>
            <p className="text-xs text-[#64748B] mt-0.5">
              Estes dados identificam a autoria nos pareceres técnicos e relatórios em PDF.
            </p>
          </div>

          {savedMsg && (
            <div className="rounded-xl bg-[#ECFDF5] border border-[#A7F3D0] px-4 py-3 text-xs font-semibold text-[#158055] flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{savedMsg}</span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="space-y-1.5 block">
              <span className="text-xs font-semibold text-[#475569]">Nome completo *</span>
              <input
                required
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                className="saluve-input w-full px-3.5 py-2.5 text-sm"
              />
            </label>
            <label className="space-y-1.5 block">
              <span className="text-xs font-semibold text-[#475569]">
                Especialidade / Registro (CBO, CRP, ABPp)
              </span>
              <input
                value={specialty}
                onChange={(e) => setSpecialty(e.target.value)}
                placeholder="Ex.: Psicopedagoga Clínica · ABPp 0000"
                className="saluve-input w-full px-3.5 py-2.5 text-sm"
              />
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-[#F1F5F9]">
            <div className="space-y-1">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
                E-mail vinculado
              </span>
              <p className="text-sm font-medium text-[#0F172A] truncate">{profile?.email}</p>
            </div>
            <div className="space-y-1">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
                Perfil de acesso
              </span>
              <p className="text-sm font-medium text-[#0F172A]">
                {isAdmin ? 'Administração principal' : 'Profissional aprovado'}
              </p>
            </div>
          </div>

          <div className="pt-2">
            <button
              type="submit"
              disabled={saving}
              className="saluve-btn-tactile inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#0F172A] hover:bg-[#1E293B] text-white text-sm font-semibold disabled:opacity-50 cursor-pointer"
            >
              <Save className="w-4 h-4" />
              {saving ? 'Salvando alterações…' : 'Salvar perfil profissional'}
            </button>
          </div>
        </form>

        {/* Preferences & Data Security */}
        <div className="lg:col-span-5 space-y-5">
          <section className="bg-white border border-[#E2E8F0] rounded-2xl p-6 space-y-4 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
            <div className="border-b border-[#E2E8F0] pb-3">
              <h2 className="font-heading text-base font-bold text-[#0F172A]">
                Conforto sensorial &amp; Saluve Play
              </h2>
              <p className="text-xs text-[#64748B] mt-0.5">
                Adapte estímulos visuais e sonoros para atendimentos neurodiversos.
              </p>
            </div>

            <div className="divide-y divide-[#F1F5F9]">
              <div className="py-3 flex items-center justify-between gap-4">
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-[#0F172A] flex items-center gap-1.5">
                    <Sparkles className="w-4 h-4 text-[#0B74B8]" />
                    Modo calmo global
                  </p>
                  <p className="text-xs text-[#64748B] mt-0.5">
                    Reduz movimento de mascotes, partículas e suaviza feedback sonoro.
                  </p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={calmMode}
                  onClick={onToggleCalmMode}
                  className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition-colors cursor-pointer ${
                    calmMode ? 'bg-[#158055]' : 'bg-[#CBD5E1]'
                  }`}
                >
                  <span
                    className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform ${
                      calmMode ? 'translate-x-6' : 'translate-x-1'
                    }`}
                  />
                </button>
              </div>

              <div className="py-3 flex items-center justify-between gap-4">
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-[#0F172A] flex items-center gap-1.5">
                    {soundEnabled ? (
                      <Volume2 className="w-4 h-4 text-[#158055]" />
                    ) : (
                      <VolumeX className="w-4 h-4 text-[#64748B]" />
                    )}
                    Efeitos sonoros no Saluve Play
                  </p>
                  <p className="text-xs text-[#64748B] mt-0.5">
                    Tons musicais gentis ao concluir desafios e cuidar dos mascotes.
                  </p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={soundEnabled}
                  onClick={() => {
                    onToggleSound();
                    if (!soundEnabled) {
                      foxAudio.configure({ enabled: true });
                      foxAudio.play('star_pop');
                    }
                  }}
                  className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition-colors cursor-pointer ${
                    soundEnabled ? 'bg-[#0B74B8]' : 'bg-[#CBD5E1]'
                  }`}
                >
                  <span
                    className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform ${
                      soundEnabled ? 'translate-x-6' : 'translate-x-1'
                    }`}
                  />
                </button>
              </div>
            </div>
          </section>

          <section className="bg-white border border-[#E2E8F0] rounded-2xl p-6 space-y-4 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
            <div className="flex items-start gap-3">
              <div className="w-9 h-9 rounded-lg bg-[#F1F5F9] text-[#0F172A] flex items-center justify-center shrink-0">
                <Lock className="w-4 h-4" />
              </div>
              <div>
                <h2 className="font-heading text-base font-bold text-[#0F172A]">
                  Privacidade &amp; Backup (LGPD)
                </h2>
                <p className="text-xs text-[#64748B] mt-0.5">
                  Todos os prontuários são isolados na sua conta profissional e sincronizados em nuvem.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-3 divide-x divide-[#E2E8F0] border border-[#E2E8F0] rounded-xl bg-[#F8FAFC] py-3 text-center tabular-nums">
              <div>
                <p className="text-[11px] font-medium text-[#64748B]">Pacientes</p>
                <p className="font-mono text-base font-bold text-[#0F172A] mt-0.5">{patientsCount}</p>
              </div>
              <div>
                <p className="text-[11px] font-medium text-[#64748B]">Evoluções</p>
                <p className="font-mono text-base font-bold text-[#0F172A] mt-0.5">{evolutionsCount}</p>
              </div>
              <div>
                <p className="text-[11px] font-medium text-[#64748B]">Sessões ABA</p>
                <p className="font-mono text-base font-bold text-[#0F172A] mt-0.5">{sessionsCount}</p>
              </div>
            </div>

            <button
              type="button"
              onClick={onExportBackup}
              className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-[#CBD5E1] bg-white hover:bg-[#F8FAFC] text-sm font-semibold text-[#0F172A] transition-colors cursor-pointer"
            >
              <Download className="w-4 h-4 text-[#0B74B8]" />
              Exportar cópia completa (JSON)
            </button>

            <p className="text-[11px] text-[#64748B] flex items-center gap-1.5">
              <Shield className="w-3.5 h-3.5 text-[#158055] shrink-0" />
              <span>Exportação local direta no navegador sem compartilhamento externo.</span>
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
