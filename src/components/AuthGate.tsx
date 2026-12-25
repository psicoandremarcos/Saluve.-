import { useState } from 'react';
import {
  ArrowRight,
  Ban,
  BookOpen,
  Clock,
  Compass,
  HeartHandshake,
  LogOut,
  ShieldCheck,
  Sparkles,
  XCircle,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { PET_SPECIES_LIST } from '../lib/missionsCatalog';
import saluveLoginWorld from '../assets/images/saluve_login_world_1798155286463.jpg';
import { SaluveLogo } from './SaluveLogo';

export function AuthGate({ children }: { children: React.ReactNode }) {
  const {
    firebaseUser,
    profile,
    authReady,
    authError,
    isApproved,
    signInWithGoogle,
    signOut,
    updateMyProfile,
  } = useAuth();
  const [requestName, setRequestName] = useState('');
  const [requestSpecialty, setRequestSpecialty] = useState('');
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);

  if (!authReady) {
    return (
      <div className="min-h-screen saluve-login-canvas flex items-center justify-center p-6">
        <div className="flex flex-col items-center gap-4 text-center">
          <div className="relative w-20 h-20 flex items-center justify-center">
            <div className="saluve-loader-ring absolute inset-0 rounded-full border-2 border-white/20 border-t-[#FFC938]" />
            <div className="animate-gentle-float">
              <SaluveLogo size="md" />
            </div>
          </div>
          <p className="text-sm font-medium text-white/90">Preparando o ecossistema Saluve…</p>
        </div>
      </div>
    );
  }

  // Unauthenticated Welcome / Login — Illustrated Split Studio + 6 Mascots
  if (!firebaseUser) {
    return (
      <div className="min-h-screen saluve-login-canvas relative overflow-hidden flex items-center justify-center p-4 sm:p-6 lg:p-10">
        {/* Ambient horizon glow */}
        <div
          className="pointer-events-none absolute -top-24 -left-24 w-96 h-96 rounded-full bg-[#259BE0]/20 blur-3xl saluve-orb-a"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute -bottom-24 -right-24 w-96 h-96 rounded-full bg-[#28A870]/20 blur-3xl saluve-orb-b"
          aria-hidden="true"
        />

        <div className="relative w-full max-w-6xl rounded-[2rem] bg-white border border-white/20 overflow-hidden grid grid-cols-1 lg:grid-cols-12 shadow-[0_32px_80px_-24px_rgba(3,18,32,0.65)]">
          {/* Illustrated Left World */}
          <div className="lg:col-span-7 relative min-h-[360px] lg:min-h-[620px] bg-[#0B2740] overflow-hidden flex flex-col justify-between p-6 sm:p-9 lg:p-10">
            <img
              src={saluveLoginWorld}
              alt="Mundo ilustrado Saluve e ilha educativa Saluve Play"
              referrerPolicy="no-referrer"
              className="absolute inset-0 w-full h-full object-cover object-center"
            />
            <div
              className="absolute inset-0 bg-gradient-to-t from-[#07192A]/95 via-[#07192A]/45 to-[#07192A]/35"
              aria-hidden="true"
            />

            {/* Top Bar */}
            <div className="relative flex flex-wrap items-center justify-between gap-3">
              <div className="inline-flex items-center gap-3 px-3.5 py-2 rounded-2xl bg-white/95 shadow-lg">
                <SaluveLogo size="sm" />
                <div className="pr-1">
                  <p className="font-display font-bold text-sm text-[#0F172A] leading-none">
                    Saluve
                  </p>
                  <p className="text-[10px] font-semibold text-[#475569] mt-0.5">
                    Clínica &amp; Saluve Play
                  </p>
                </div>
              </div>
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#07192A]/75 backdrop-blur-md border border-white/20 text-[11px] font-semibold text-white">
                <ShieldCheck className="w-3.5 h-3.5 text-[#7DEAB8]" />
                Ambiente LGPD isolado
              </span>
            </div>

            {/* Bottom Headline + 6 Official Mascots Dock */}
            <div className="relative space-y-5 pt-10">
              <div className="space-y-2.5 max-w-xl">
                <p className="text-[11px] font-bold uppercase tracking-widest text-[#FFD95C]">
                  Psicopedagogia &amp; Aprendizagem Lúdica
                </p>
                <h2 className="font-display text-2xl sm:text-3xl lg:text-[2.15rem] font-bold text-white leading-tight drop-shadow-sm">
                  Rigor clínico no prontuário e encantamento na ilha infantil.
                </h2>
                <p className="text-xs sm:text-sm text-white/85 leading-relaxed max-w-lg">
                  Anamnese em 16 etapas com salvamento automático, módulo ABA estruturado,
                  pareceres técnicos e missões educativas guiadas por seis companheiros.
                </p>
              </div>

              <div className="flex flex-wrap gap-2 text-[11px] font-semibold text-white">
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/15 backdrop-blur-md border border-white/20">
                  <Sparkles className="w-3.5 h-3.5 text-[#FFD95C]" />
                  Anamnese 16 etapas
                </span>
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/15 backdrop-blur-md border border-white/20">
                  <BookOpen className="w-3.5 h-3.5 text-[#7DD3FC]" />
                  ABA &amp; Pareceres
                </span>
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/15 backdrop-blur-md border border-white/20">
                  <Compass className="w-3.5 h-3.5 text-[#FDBA74]" />
                  Saluve Play
                </span>
              </div>

              {/* Six Official Mascots Dock */}
              <div className="pt-2 border-t border-white/15 flex items-center justify-between gap-3 flex-wrap">
                <div className="flex items-center -space-x-2">
                  {PET_SPECIES_LIST.map((sp) => (
                    <div
                      key={sp.id}
                      title={sp.label}
                      className="w-11 h-11 rounded-full bg-white border-2 border-[#0B2740] shadow-md overflow-hidden flex items-center justify-center p-0.5 transition-transform hover:scale-110 hover:z-10"
                    >
                      <img
                        src={sp.image}
                        alt={sp.label}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-contain"
                      />
                    </div>
                  ))}
                </div>
                <p className="text-[11px] font-semibold text-white/85">
                  6 mascotes oficiais com habitats interativos
                </p>
              </div>
            </div>
          </div>

          {/* Right Sign-In Panel */}
          <div className="lg:col-span-5 bg-white p-7 sm:p-10 lg:p-11 flex flex-col justify-between gap-8">
            <div className="space-y-6">
              <div>
                <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#0B74B8]">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#0B74B8]" aria-hidden="true" />
                  Acesso profissional protegido
                </span>
                <h1 className="font-display text-3xl sm:text-[2rem] font-bold text-[#0F172A] mt-2 leading-tight">
                  Entrar no consultório Saluve
                </h1>
                <p className="text-sm text-[#475569] mt-2.5 leading-relaxed">
                  Acesse prontuários individuais, sessões comportamentais, relatórios em PDF e a
                  travessia protegida para o ambiente infantil Saluve Play.
                </p>
              </div>

              <div className="space-y-3">
                <div className="flex items-start gap-3 p-3.5 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0]">
                  <span className="w-8 h-8 rounded-lg bg-[#EFF6FF] border border-[#BFDBFE] text-[#0B74B8] flex items-center justify-center shrink-0">
                    <ShieldCheck className="w-4 h-4" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-[#0F172A]">Isolamento por profissional</p>
                    <p className="text-xs text-[#475569] mt-0.5 leading-relaxed">
                      Cada conta acessa exclusivamente os próprios pacientes e evoluções clínicas.
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3 p-3.5 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0]">
                  <span className="w-8 h-8 rounded-lg bg-[#ECFDF5] border border-[#A7F3D0] text-[#158055] flex items-center justify-center shrink-0">
                    <HeartHandshake className="w-4 h-4" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-[#0F172A]">Aprovação administrativa</p>
                    <p className="text-xs text-[#475569] mt-0.5 leading-relaxed">
                      Novos cadastros passam por liberação manual do administrador principal.
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <div className="space-y-3 pt-2 border-t border-[#F1F5F9]">
              {authError && (
                <p className="text-xs sm:text-sm text-red-700 bg-red-50 border border-red-200 rounded-xl px-4 py-3">
                  {authError}
                </p>
              )}
              <button
                type="button"
                onClick={signInWithGoogle}
                className="saluve-btn-tactile min-h-[48px] w-full inline-flex items-center justify-center gap-3 px-6 py-3.5 rounded-xl bg-[#0B74B8] hover:bg-[#09619B] text-white font-bold text-sm cursor-pointer"
              >
                <span>Entrar com conta Google</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <p className="text-[11px] text-[#64748B] text-center leading-relaxed">
                Autenticação segura via Google Firebase. Ao entrar, sua solicitação é validada
                conforme as permissões da clínica.
              </p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Wait briefly for profile doc creation on first login
  if (!profile && !isApproved) {
    return (
      <div className="min-h-screen bg-[#F6F8FB] flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-white border border-[#E2E8F0] rounded-2xl p-8 text-center shadow-sm">
          <SaluveLogo size="lg" />
          <p className="text-sm text-[#475569] mt-4">Verificando autorização de acesso…</p>
          <button
            type="button"
            onClick={signOut}
            className="mt-6 text-xs font-semibold text-[#475569] hover:text-[#0F172A] underline cursor-pointer"
          >
            Sair da conta
          </button>
        </div>
      </div>
    );
  }

  // Access Gate for Pending / Rejected / Suspended
  if (!isApproved && profile) {
    const statusConfig = {
      pending: {
        icon: Clock,
        iconBg: 'bg-[#FFF7ED] border border-[#FED7AA] text-[#C95B12]',
        title: 'Solicitação em análise',
        body: 'Sua conta foi registrada com status Pendente. Por segurança e privacidade (LGPD), o acesso aos módulos internos só é liberado após aprovação manual do administrador principal.',
      },
      rejected: {
        icon: XCircle,
        iconBg: 'bg-red-50 border border-red-200 text-red-700',
        title: 'Solicitação não aprovada',
        body: 'No momento esta conta não possui autorização para acessar o ambiente interno da Saluve. Caso entenda que se trata de um equívoco, entre em contato com a administração.',
      },
      suspended: {
        icon: Ban,
        iconBg: 'bg-slate-100 border border-slate-200 text-slate-700',
        title: 'Acesso temporariamente suspenso',
        body: 'Seu acesso aos dados e módulos internos foi suspenso pela administração principal. Nenhum prontuário pode ser consultado enquanto o status permanecer suspenso.',
      },
      approved: {
        icon: ShieldCheck,
        iconBg: 'bg-[#ECFDF5] border border-[#A7F3D0] text-[#158055]',
        title: 'Acesso liberado',
        body: '',
      },
    }[profile.status];

    const Icon = statusConfig.icon;

    const handleCompleteRequest = async (e: React.FormEvent) => {
      e.preventDefault();
      if (!requestName.trim()) return;
      setSaving(true);
      await updateMyProfile(requestName, requestSpecialty);
      setSaving(false);
      setSavedNotice(true);
    };

    return (
      <div className="min-h-screen bg-[#F6F8FB] flex items-center justify-center p-4 sm:p-8">
        <div className="max-w-lg w-full bg-white border border-[#E2E8F0] rounded-2xl p-7 sm:p-10 shadow-sm">
          <div className="flex items-center justify-between mb-6">
            <SaluveLogo size="md" />
            <button
              type="button"
              onClick={signOut}
              className="min-h-[40px] inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] text-xs font-semibold text-[#475569] hover:text-[#0F172A] cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              Sair
            </button>
          </div>

          <div
            className={`w-12 h-12 rounded-xl flex items-center justify-center mb-4 ${statusConfig.iconBg}`}
          >
            <Icon className="w-6 h-6" />
          </div>

          <h1 className="font-display text-2xl font-bold text-[#0F172A]">{statusConfig.title}</h1>
          <p className="text-sm text-[#475569] mt-2 leading-relaxed">{statusConfig.body}</p>

          <div className="mt-5 py-3 px-4 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] text-xs text-[#475569] flex flex-wrap items-center gap-x-2 gap-y-1">
            <span className="font-bold text-[#0F172A]">{profile.displayName}</span>
            <span aria-hidden="true">·</span>
            <span>{profile.email}</span>
            <span aria-hidden="true">·</span>
            <span className="font-semibold">
              {profile.status === 'pending'
                ? 'Pendente'
                : profile.status === 'rejected'
                  ? 'Recusado'
                  : 'Suspenso'}
            </span>
          </div>

          {profile.status === 'pending' && (
            <form
              onSubmit={handleCompleteRequest}
              className="mt-6 space-y-3 border-t border-[#E2E8F0] pt-6"
            >
              <p className="text-xs font-bold text-[#0F172A]">
                Complete sua identificação para agilizar a aprovação:
              </p>
              <input
                type="text"
                value={requestName}
                onChange={(e) => setRequestName(e.target.value)}
                placeholder={profile.displayName || 'Seu nome completo'}
                className="saluve-input w-full px-3.5 py-2.5 text-sm"
              />
              <input
                type="text"
                value={requestSpecialty}
                onChange={(e) => setRequestSpecialty(e.target.value)}
                placeholder="Área de atuação (ex.: Psicopedagogia, Fonoaudiologia)"
                className="saluve-input w-full px-3.5 py-2.5 text-sm"
              />
              <button
                type="submit"
                disabled={saving || !requestName.trim()}
                className="saluve-btn-tactile min-h-[44px] px-5 py-2.5 rounded-xl bg-[#158055] text-white text-sm font-semibold disabled:opacity-50 cursor-pointer"
              >
                {saving ? 'Atualizando…' : 'Atualizar dados da solicitação'}
              </button>
              {savedNotice && (
                <p className="text-xs font-medium text-[#158055]">
                  Dados atualizados e enviados ao administrador.
                </p>
              )}
            </form>
          )}
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
