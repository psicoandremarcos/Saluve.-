import { useState } from 'react';
import { ShieldCheck, Clock, Ban, XCircle, LogOut, ArrowRight, Sparkles, Compass, HeartHandshake } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { SaluveLogo } from './SaluveLogo';

export function AuthGate({ children }: { children: React.ReactNode }) {
  const { firebaseUser, profile, authReady, authError, isApproved, signInWithGoogle, signOut, updateMyProfile } = useAuth();
  const [requestName, setRequestName] = useState('');
  const [requestSpecialty, setRequestSpecialty] = useState('');
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);

  if (!authReady) {
    return (
      <div className="min-h-screen saluve-bg flex items-center justify-center p-6">
        <div className="flex flex-col items-center gap-4">
          <div className="animate-gentle-float">
            <SaluveLogo size="xl" />
          </div>
          <p className="text-sm font-medium text-[#506575]">Preparando a sua casa Saluve…</p>
        </div>
      </div>
    );
  }

  // Unauthenticated Welcome / Login
  if (!firebaseUser) {
    return (
      <div className="min-h-screen saluve-bg flex items-center justify-center p-4 sm:p-8">
        <div className="auth-login-card w-full max-w-5xl rounded-[2rem] overflow-hidden grid grid-cols-1 lg:grid-cols-12 shadow-[0_12px_0_rgba(11,116,184,0.08),0_28px_60px_-20px_rgba(11,116,184,0.28)] border-2 border-white">
          {/* Illustrated Left World */}
          <div className="auth-login-visual lg:col-span-6 relative min-h-[280px] lg:min-h-[580px] bg-gradient-to-br from-[#0B74B8] via-[#2195D9] to-[#1F8A5B] overflow-hidden flex flex-col justify-between p-7 sm:p-10">
            <img
              src="/src/assets/images/saluve_island_map_1797863941336.jpg"
              alt="Ilha interativa Saluve Play"
              referrerPolicy="no-referrer"
              className="absolute inset-0 w-full h-full object-cover opacity-85"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#0D3856]/90 via-[#0D3856]/28 to-[#0B74B8]/20" />

            <div className="relative flex justify-start">
              <div className="drop-shadow-[0_10px_22px_rgba(10,45,74,0.42)]">
                <SaluveLogo size="lg" />
              </div>
            </div>

            <div className="relative space-y-4">
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-white leading-snug max-w-md drop-shadow-sm">
                Um espaço vivo de aprendizagem, cuidado e descoberta.
              </h2>
              <div className="flex flex-wrap gap-2 text-xs font-semibold text-white">
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/18 backdrop-blur-sm border border-white/25">
                  <Sparkles className="w-3.5 h-3.5 text-[#FFD95C]" />
                  Anamnese 16 etapas
                </span>
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/18 backdrop-blur-sm border border-white/25">
                  <Compass className="w-3.5 h-3.5 text-[#FFB37A]" />
                  Saluve Play
                </span>
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/18 backdrop-blur-sm border border-white/25">
                  <HeartHandshake className="w-3.5 h-3.5 text-[#7DEAB8]" />
                  ABA &amp; Pareceres
                </span>
              </div>
            </div>
          </div>

          {/* Right Sign-In Panel */}
          <div className="auth-login-panel lg:col-span-6 bg-white/96 p-7 sm:p-11 flex flex-col justify-between gap-8">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-[#0B74B8]">
                Acesso profissional protegido
              </p>
              <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#152836] mt-2 leading-tight text-balance">
                Bem-vindo ao ecossistema Saluve
              </h1>
              <p className="text-[#506575] mt-3 leading-relaxed text-[15px]">
                Entre com sua conta Google para acompanhar prontuários, planejar intervenções,
                registrar sessões ABA e conectar cada conquista às missões da ilha Saluve Play.
              </p>

              <div className="mt-6 grid grid-cols-1 gap-3">
                <div className="flex items-start gap-3 p-3.5 rounded-2xl bg-[#EAF8F1] border border-[#C6EBD8]">
                  <span className="w-8 h-8 rounded-xl bg-[#1F8A5B] text-white flex items-center justify-center shrink-0">
                    <ShieldCheck className="w-4 h-4" />
                  </span>
                  <span className="text-xs sm:text-sm text-[#152836] leading-relaxed">
                    Aprovação manual pelo administrador principal antes da liberação de novos profissionais.
                  </span>
                </div>
                <div className="flex items-start gap-3 p-3.5 rounded-2xl bg-[#EAF5FD] border border-[#C9E3F5]">
                  <span className="w-8 h-8 rounded-xl bg-[#0B74B8] text-white flex items-center justify-center shrink-0">
                    <ShieldCheck className="w-4 h-4" />
                  </span>
                  <span className="text-xs sm:text-sm text-[#152836] leading-relaxed">
                    Isolamento rigoroso dos pacientes e registros por profissional, alinhado à LGPD.
                  </span>
                </div>
              </div>
            </div>

            <div>
              {authError && (
                <p className="mb-4 text-sm text-red-700 bg-red-50 border border-red-200 rounded-2xl px-4 py-3">
                  {authError}
                </p>
              )}
              <button
                onClick={signInWithGoogle}
                className="saluve-btn-tactile w-full inline-flex items-center justify-center gap-3 px-6 py-4 rounded-2xl bg-gradient-to-r from-[#0B74B8] via-[#1B8AD0] to-[#1F8A5B] text-white font-bold text-sm"
              >
                <span>Entrar com Google</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <p className="text-xs text-[#506575] mt-4 text-center">
                Novas contas permanecem com status Pendente até aprovação administrativa.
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
      <div className="min-h-screen saluve-bg flex items-center justify-center p-6">
        <div className="max-w-md w-full saluve-card rounded-3xl p-8 text-center">
          <SaluveLogo size="lg" />
          <p className="text-sm text-[#506575] mt-4">Verificando autorização de acesso…</p>
          <button
            onClick={signOut}
            className="mt-6 text-xs font-semibold text-[#506575] hover:text-[#152836] underline"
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
        iconBg: 'bg-[#FFF0E4] text-[#DC6819]',
        title: 'Solicitação em análise',
        body: 'Sua conta foi registrada com status Pendente. Por segurança e privacidade (LGPD), o acesso aos módulos internos só é liberado após aprovação manual do administrador principal.',
      },
      rejected: {
        icon: XCircle,
        iconBg: 'bg-red-50 text-red-700',
        title: 'Solicitação não aprovada',
        body: 'No momento esta conta não possui autorização para acessar o ambiente interno da Saluve. Caso entenda que se trata de um equívoco, entre em contato com a administração.',
      },
      suspended: {
        icon: Ban,
        iconBg: 'bg-slate-100 text-slate-700',
        title: 'Acesso temporariamente suspenso',
        body: 'Seu acesso aos dados e módulos internos foi suspenso pela administração principal. Nenhum prontuário pode ser consultado enquanto o status permanecer suspenso.',
      },
      approved: {
        icon: ShieldCheck,
        iconBg: 'bg-[#E6F6EE] text-[#1F8A5B]',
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
      <div className="min-h-screen saluve-bg flex items-center justify-center p-4 sm:p-8">
        <div className="max-w-lg w-full saluve-card rounded-[2rem] p-7 sm:p-10">
          <div className="flex items-center justify-between mb-6">
            <SaluveLogo size="md" />
            <button
              onClick={signOut}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#F2F7FC] text-xs font-semibold text-[#506575] hover:text-[#152836]"
            >
              <LogOut className="w-3.5 h-3.5" />
              Sair
            </button>
          </div>

          <div className={`w-12 h-12 rounded-2xl flex items-center justify-center mb-4 ${statusConfig.iconBg}`}>
            <Icon className="w-6 h-6" />
          </div>

          <h1 className="font-display text-2xl font-bold text-[#152836]">{statusConfig.title}</h1>
          <p className="text-sm text-[#506575] mt-2 leading-relaxed">{statusConfig.body}</p>

          <div className="mt-5 py-3 px-4 rounded-2xl bg-[#F2F7FC] border border-[#DCE8F2] text-xs text-[#506575] flex flex-wrap items-center gap-x-2 gap-y-1">
            <span className="font-bold text-[#152836]">{profile.displayName}</span>
            <span aria-hidden="true">·</span>
            <span>{profile.email}</span>
            <span aria-hidden="true">·</span>
            <span className="font-semibold">
              {profile.status === 'pending' ? 'Pendente' : profile.status === 'rejected' ? 'Recusado' : 'Suspenso'}
            </span>
          </div>

          {profile.status === 'pending' && (
            <form onSubmit={handleCompleteRequest} className="mt-6 space-y-3 border-t border-[#DCE8F2] pt-6">
              <p className="text-xs font-bold text-[#152836]">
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
                className="saluve-btn-tactile px-5 py-2.5 rounded-xl bg-[#1F8A5B] text-white text-sm font-semibold disabled:opacity-50"
              >
                {saving ? 'Atualizando…' : 'Atualizar dados da solicitação'}
              </button>
              {savedNotice && (
                <p className="text-xs font-medium text-[#1F8A5B]">Dados atualizados e enviados ao administrador.</p>
              )}
            </form>
          )}
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
