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
    <div className="module-workspace module-workspace--settings space-y-6 animate-soft-pop">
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
          className="lg:col-span-7 saluve-card p-6 sm:p-7 space-y-5"
        >
          <div className="border-b border-[#E3ECE9] pb-4">
            <h2 className="font-display text-xl font-semibold text-[#123F46]">
              Identificação profissional
            </h2>
            <p className="text-xs text-[#4F6D70] mt-0.5">
              Estes dados identificam a autoria nos pareceres técnicos e relatórios em PDF.
            </p>
          </div>

          {savedMsg && (
            <div className="rounded-xl bg-[#E4F8F5] border border-[#88DDD2] px-4 py-3 text-xs font-semibold text-[#123F46] flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{savedMsg}</span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="space-y-1.5 block">
              <span className="text-xs font-semibold text-[#385558]">Nome completo *</span>
              <input
                required
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                className="saluve-input w-full px-3.5 py-2.5 text-sm"
              />
            </label>
            <label className="space-y-1.5 block">
              <span className="text-xs font-semibold text-[#385558]">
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

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-[#E3ECE9]">
            <div className="space-y-1">
              <span className="text-[11px] font-semibold text-[#7A8C81]">E-mail vinculado</span>
              <p className="text-sm font-medium text-[#123F46] truncate">{profile?.email}</p>
            </div>
            <div className="space-y-1">
              <span className="text-[11px] font-semibold text-[#7A8C81]">Perfil de acesso</span>
              <p className="text-sm font-medium text-[#123F46]">
                {isAdmin ? 'Administração principal' : 'Profissional aprovado'}
              </p>
            </div>
          </div>

          <div className="pt-2">
            <button
              type="submit"
              disabled={saving}
              className="saluve-btn-tactile min-h-[44px] inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#123F46] to-[#21B8A8] text-white text-sm font-bold disabled:opacity-50 cursor-pointer"
            >
              <Save className="w-4 h-4" />
              {saving ? 'Salvando alterações…' : 'Salvar perfil profissional'}
            </button>
          </div>
        </form>

        {/* Preferences & Data Security */}
        <div className="lg:col-span-5 space-y-5">
          <section className="saluve-card p-6 space-y-4">
            <div className="border-b border-[#E3ECE9] pb-3">
              <h2 className="font-display text-lg font-semibold text-[#123F46]">
                Conforto sensorial &amp; Saluve Play
              </h2>
              <p className="text-xs text-[#4F6D70] mt-0.5">
                Adapte estímulos visuais e sonoros para atendimentos neurodiversos.
              </p>
            </div>

            <div className="divide-y divide-[#E3ECE9]">
              <div className="py-3.5 flex items-center justify-between gap-4">
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-[#123F46] flex items-center gap-1.5">
                    <Sparkles className="w-4 h-4 text-[#9670E8]" />
                    Modo calmo global
                  </p>
                  <p className="text-xs text-[#4F6D70] mt-0.5">
                    Reduz movimento de mascotes, partículas e suaviza feedback sonoro.
                  </p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={calmMode}
                  onClick={onToggleCalmMode}
                  className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition-colors cursor-pointer ${
                    calmMode ? 'bg-[#21B8A8]' : 'bg-[#D5DDD2]'
                  }`}
                >
                  <span
                    className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform ${
                      calmMode ? 'translate-x-6' : 'translate-x-1'
                    }`}
                  />
                </button>
              </div>

              <div className="py-3.5 flex items-center justify-between gap-4">
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-[#123F46] flex items-center gap-1.5">
                    {soundEnabled ? (
                      <Volume2 className="w-4 h-4 text-[#21B8A8]" />
                    ) : (
                      <VolumeX className="w-4 h-4 text-[#5F7A7D]" />
                    )}
                    Efeitos sonoros no Saluve Play
                  </p>
                  <p className="text-xs text-[#4F6D70] mt-0.5">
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
                    soundEnabled ? 'bg-[#21B8A8]' : 'bg-[#D5DDD2]'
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

          <section className="saluve-card p-6 space-y-4">
            <div className="flex items-start gap-3">
              <div className="w-9 h-9 rounded-xl bg-[#E4F8F5] text-[#21B8A8] flex items-center justify-center shrink-0">
                <Lock className="w-4 h-4" />
              </div>
              <div>
                <h2 className="font-display text-lg font-semibold text-[#123F46]">
                  Privacidade &amp; Backup (LGPD)
                </h2>
                <p className="text-xs text-[#4F6D70] mt-0.5">
                  Todos os prontuários são isolados na sua conta profissional e sincronizados em nuvem.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-3 divide-x divide-[#D4E1DE] border border-[#CFE0DC] rounded-xl bg-[#EEF4F2] py-3 text-center tabular-nums">
              <div>
                <p className="text-[11px] font-medium text-[#5A7679]">Pacientes</p>
                <p className="font-mono text-base font-bold text-[#123F46] mt-0.5">{patientsCount}</p>
              </div>
              <div>
                <p className="text-[11px] font-medium text-[#5A7679]">Evoluções</p>
                <p className="font-mono text-base font-bold text-[#123F46] mt-0.5">{evolutionsCount}</p>
              </div>
              <div>
                <p className="text-[11px] font-medium text-[#5A7679]">Sessões ABA</p>
                <p className="font-mono text-base font-bold text-[#123F46] mt-0.5">{sessionsCount}</p>
              </div>
            </div>

            <button
              type="button"
              onClick={onExportBackup}
              className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-[#C4D6D4] bg-white hover:bg-[#F3F7F2] text-sm font-semibold text-[#123F46] transition-colors cursor-pointer"
            >
              <Download className="w-4 h-4 text-[#21B8A8]" />
              Exportar cópia completa (JSON)
            </button>

            <p className="text-[11px] text-[#5A7679] flex items-center gap-1.5">
              <Shield className="w-3.5 h-3.5 text-[#21B8A8] shrink-0" />
              <span>Exportação local direta no navegador sem compartilhamento externo.</span>
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
