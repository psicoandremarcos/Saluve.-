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
import { BillingPortal } from './BillingPortal';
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
  const [showPublicPlans, setShowPublicPlans] = useState(false);

  if (!authReady) {
    return (
      <div className="min-h-screen saluve-login-canvas flex items-center justify-center p-6">
        <div className="flex flex-col items-center gap-4 text-center">
          <div className="relative w-20 h-20 flex items-center justify-center">
            <div className="saluve-loader-ring absolute inset-0 rounded-full border-3 border-white/20 border-t-[#FFD34E]" />
            <div className="animate-gentle-float">
              <SaluveLogo size="md" />
            </div>
          </div>
          <p className="text-sm font-semibold text-white/92">Preparando o ecossistema Saluve…</p>
        </div>
      </div>
    );
  }

  // Unauthenticated Welcome / Login — Illustrated Split Studio + 6 Mascots
  if (!firebaseUser) {
    return (
      <div className="min-h-screen saluve-login-canvas relative overflow-hidden flex items-center justify-center p-4 sm:p-6 lg:p-10">
        {/* Ambient vibrant glow */}
        <div
          className="pointer-events-none absolute -top-24 -left-24 w-96 h-96 rounded-full bg-[#21B8A8]/30 blur-3xl saluve-orb-a"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute -bottom-24 -right-24 w-96 h-96 rounded-full bg-[#9670E8]/28 blur-3xl saluve-orb-b"
          aria-hidden="true"
        />

        <div className="relative w-full max-w-6xl rounded-[2rem] bg-white border border-white/25 overflow-hidden grid grid-cols-1 lg:grid-cols-12 shadow-[0_36px_84px_-24px_rgba(6,24,28,0.68)]">
          {/* Illustrated Left World */}
          <div className="lg:col-span-7 relative min-h-[360px] lg:min-h-[620px] bg-[#123F46] overflow-hidden flex flex-col justify-between p-6 sm:p-9 lg:p-10">
            <img
              src={saluveLoginWorld}
              alt="Mundo ilustrado Saluve e ilha educativa Saluve Play"
              referrerPolicy="no-referrer"
              className="absolute inset-0 w-full h-full object-cover object-center"
            />
            <div
              className="absolute inset-0 bg-gradient-to-t from-[#0D2E33]/94 via-[#123F46]/48 to-[#155B52]/32"
              aria-hidden="true"
            />

            {/* Top Bar */}
            <div className="relative flex flex-wrap items-center justify-between gap-3">
              <div className="inline-flex items-center gap-3 px-3.5 py-2 rounded-2xl bg-white shadow-lg">
                <SaluveLogo size="sm" />
                <div className="pr-1">
                  <p className="font-display font-bold text-sm text-[#123F46] leading-none">
                    Saluve
                  </p>
                  <p className="text-[10px] font-bold text-[#21B8A8] mt-0.5">
                    Clínica &amp; Saluve Play
                  </p>
                </div>
              </div>
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#123F46]/80 backdrop-blur-md border border-[#21B8A8]/50 text-[11px] font-bold text-white">
                <ShieldCheck className="w-3.5 h-3.5 text-[#A8D94D]" />
                Ambiente LGPD isolado
              </span>
            </div>

            {/* Bottom Headline + 6 Official Mascots Dock */}
            <div className="relative space-y-5 pt-10">
              <div className="space-y-2.5 max-w-xl">
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#FFD34E]">
                  Psicopedagogia &amp; Aprendizagem Lúdica
                </p>
                <h2 className="font-display text-2xl sm:text-3xl lg:text-[2.2rem] font-bold text-white leading-tight drop-shadow-sm">
                  Rigor clínico no prontuário e encantamento na ilha infantil.
                </h2>
                <p className="text-xs sm:text-sm text-white/90 leading-relaxed max-w-lg">
                  Anamnese em 16 etapas com salvamento automático, módulo ABA estruturado,
                  pareceres técnicos e missões educativas guiadas por seis companheiros.
                </p>
              </div>

              <div className="flex flex-wrap gap-2 text-[11px] font-bold text-white">
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#21B8A8]/35 backdrop-blur-md border border-[#55C5E8]/50">
                  <Sparkles className="w-3.5 h-3.5 text-[#FFD34E]" />
                  Anamnese 16 etapas
                </span>
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#3978F6]/35 backdrop-blur-md border border-[#55C5E8]/50">
                  <BookOpen className="w-3.5 h-3.5 text-[#55C5E8]" />
                  ABA &amp; Pareceres
                </span>
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#FF6F61]/35 backdrop-blur-md border border-[#FF9848]/55">
                  <Compass className="w-3.5 h-3.5 text-[#FFD34E]" />
                  Saluve Play
                </span>
              </div>

              {/* Six Official Mascots Dock */}
              <div className="pt-2 border-t border-white/20 flex items-center justify-between gap-3 flex-wrap">
                <div className="flex items-center -space-x-2">
                  {PET_SPECIES_LIST.map((sp) => (
                    <div
                      key={sp.id}
                      title={sp.label}
                      className="w-11 h-11 rounded-full bg-white border-2 border-[#21B8A8] shadow-md overflow-hidden flex items-center justify-center p-0.5 transition-transform hover:scale-110 hover:z-10"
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
                <p className="text-[11px] font-bold text-white/90">
                  6 mascotes oficiais com habitats interativos
                </p>
              </div>
            </div>
          </div>

          {/* Right Sign-In Panel */}
          <div className="lg:col-span-5 bg-[#F3F6F4] p-7 sm:p-10 lg:p-11 flex flex-col justify-between gap-8">
            <div className="space-y-6">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#155B52]">
                  Acesso profissional protegido
                </p>
                <h1 className="font-display text-3xl sm:text-[2.1rem] font-bold text-[#123F46] mt-2 leading-tight">
                  Entrar no consultório Saluve
                </h1>
                <p className="text-sm text-[#385558] mt-2.5 leading-relaxed">
                  Acesse prontuários individuais, sessões comportamentais, relatórios em PDF e a
                  travessia protegida para o ambiente infantil Saluve Play.
                </p>
              </div>

              <div className="space-y-3">
                <div className="flex items-start gap-3 p-3.5 rounded-2xl bg-[#E4F8F5] border border-[#88DDD2]">
                  <span className="w-9 h-9 rounded-xl bg-[#21B8A8] text-[#0D2E33] flex items-center justify-center shrink-0">
                    <ShieldCheck className="w-4.5 h-4.5" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-[#123F46]">Isolamento por profissional</p>
                    <p className="text-xs text-[#2E5558] mt-0.5 leading-relaxed">
                      Cada conta acessa exclusivamente os próprios pacientes e evoluções clínicas.
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3 p-3.5 rounded-2xl bg-[#F2ECFF] border border-[#C7B2F5]">
                  <span className="w-9 h-9 rounded-xl bg-[#9670E8] text-white flex items-center justify-center shrink-0">
                    <HeartHandshake className="w-4.5 h-4.5" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-[#3B2175]">Aprovação administrativa</p>
                    <p className="text-xs text-[#4C3680] mt-0.5 leading-relaxed">
                      Novos cadastros passam por liberação manual do administrador principal.
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <div className="space-y-3 pt-4 border-t border-[#D2DFDC]">
              {authError && (
                <p className="text-xs sm:text-sm saluve-state-error rounded-xl px-4 py-3 font-medium">
                  {authError}
                </p>
              )}
              <button
                type="button"
                onClick={signInWithGoogle}
                className="saluve-btn-tactile min-h-[50px] w-full inline-flex items-center justify-center gap-3 px-6 py-3.5 rounded-xl bg-gradient-to-r from-[#123F46] via-[#155B52] to-[#21B8A8] text-white font-bold text-sm cursor-pointer"
              >
                <span>Entrar com conta Google</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={signInWithGoogle}
                className="min-h-[46px] w-full rounded-xl border-2 border-[#21B8A8] bg-white px-5 py-3 text-sm font-bold text-[#155B52] cursor-pointer"
              >
                Criar minha conta com Google
              </button>
              <button
                type="button"
                onClick={() => setShowPublicPlans((visible) => !visible)}
                className="min-h-[42px] w-full rounded-xl px-4 py-2 text-sm font-bold text-[#155B52] underline cursor-pointer"
              >
                Conhecer os planos
              </button>
              {showPublicPlans && (
                <div className="grid gap-2 sm:grid-cols-2">
                  {[
                    ['Individual', 'R$ 297,00 / 3 meses', '1 profissional · 50 pacientes'],
                    ['Profissional', 'R$ 597,00 / 3 meses', '5 profissionais · 10 usuários · 150 pacientes'],
                    ['Clínica', 'R$ 997,00 / 3 meses ou R$ 1.697,00 / 6 meses', 'Até 15 profissionais · 25 usuários · 500 pacientes'],
                    ['Municipal', 'Proposta comercial', 'Condições negociadas, sem preço padrão'],
                  ].map(([name, price, terms]) => (
                    <div key={name} className="rounded-xl border border-[#CFE0DC] bg-white p-3 text-left">
                      <p className="text-sm font-bold text-[#123F46]">{name}</p>
                      <p className="mt-1 text-xs font-bold text-[#155B52]">{price}</p>
                      <p className="mt-1 text-[11px] text-[#587174]">{terms}</p>
                    </div>
                  ))}
                </div>
              )}
              <p className="text-[11px] text-[#5A7679] text-center leading-relaxed">
                Autenticação segura via Google Firebase. Ao entrar, sua solicitação é validada
                conforme as permissões da clínica.
              </p>
              <div className="flex flex-wrap justify-center gap-4 text-[11px] text-[#5A7679]">
                <a href="mailto:suporte@saluve.ai.studio" className="underline">Suporte</a>
                <a href="/privacidade.html" className="underline">Privacidade</a>
                <a href="/termos.html" className="underline">Termos</a>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Wait briefly for profile doc creation on first login
  if (!profile && !isApproved) {
    return (
      <div className="min-h-screen saluve-bg flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-white border-2 border-[#21B8A8] rounded-3xl p-8 text-center shadow-xl">
          <SaluveLogo size="lg" />
          <p className="text-sm font-medium text-[#385558] mt-4">Verificando autorização de acesso…</p>
          <button
            type="button"
            onClick={signOut}
            className="mt-6 text-xs font-bold text-[#123F46] hover:text-[#21B8A8] underline cursor-pointer"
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
        iconBg: 'bg-[#FFF2E6] border-2 border-[#FF9848] text-[#C4590E]',
        title: 'Solicitação em análise',
        body: 'Sua conta foi registrada com status Pendente. Por segurança e privacidade (LGPD), o acesso aos módulos internos só é liberado após aprovação manual do administrador principal.',
      },
      rejected: {
        icon: XCircle,
        iconBg: 'bg-[#FFF0EE] border-2 border-[#FF6F61] text-[#C43A32]',
        title: 'Solicitação não aprovada',
        body: 'No momento esta conta não possui autorização para acessar o ambiente interno da Saluve. Caso entenda que se trata de um equívoco, entre em contato com a administração.',
      },
      suspended: {
        icon: Ban,
        iconBg: 'bg-[#EAF0F0] border-2 border-[#123F46] text-[#123F46]',
        title: 'Acesso temporariamente suspenso',
        body: 'Seu acesso aos dados e módulos internos foi suspenso pela administração principal. Nenhum prontuário pode ser consultado enquanto o status permanecer suspenso.',
      },
      approved: {
        icon: ShieldCheck,
        iconBg: 'bg-[#E4F8F5] border-2 border-[#21B8A8] text-[#155B52]',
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
      <div className="min-h-screen saluve-bg p-4 sm:p-8">
        <div className="max-w-lg mx-auto bg-white border-2 border-[#CFE0DC] rounded-3xl p-7 sm:p-10 shadow-xl">
          <div className="flex items-center justify-between mb-6">
            <SaluveLogo size="md" />
            <button
              type="button"
              onClick={signOut}
              className="min-h-[40px] inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#EDF2EF] border border-[#C6D5D2] text-xs font-bold text-[#183C40] hover:bg-[#FF6F61] hover:text-white hover:border-[#FF6F61] transition-colors cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              Sair
            </button>
          </div>

          <div
            className={`w-12 h-12 rounded-2xl flex items-center justify-center mb-4 ${statusConfig.iconBg}`}
          >
            <Icon className="w-6 h-6" />
          </div>

          <h1 className="font-display text-2xl font-bold text-[#123F46]">{statusConfig.title}</h1>
          <p className="text-sm text-[#385558] mt-2 leading-relaxed">{statusConfig.body}</p>

          <div className="mt-5 py-3 px-4 rounded-xl bg-[#EDF5F3] border border-[#C6D8D5] text-xs text-[#385558] flex flex-wrap items-center gap-x-2 gap-y-1">
            <span className="font-bold text-[#123F46]">{profile.displayName}</span>
            <span aria-hidden="true">·</span>
            <span>{profile.email}</span>
            <span aria-hidden="true">·</span>
            <span className="font-bold text-[#155B52]">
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
              className="mt-6 space-y-3 border-t border-[#D4DFDC] pt-6"
            >
              <p className="text-xs font-bold text-[#123F46]">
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
                className="saluve-btn-tactile min-h-[44px] px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#21B8A8] to-[#155B52] text-white text-sm font-bold disabled:opacity-50 cursor-pointer"
              >
                {saving ? 'Atualizando…' : 'Atualizar dados da solicitação'}
              </button>
              {savedNotice && (
                <p className="text-xs font-bold text-[#155B52]">
                  Dados atualizados e enviados ao administrador.
                </p>
              )}
            </form>
          )}
        </div>
        <div className="mx-auto mt-5 max-w-5xl">
          <BillingPortal compact />
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
