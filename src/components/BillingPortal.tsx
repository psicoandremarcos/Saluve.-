import { useCallback, useEffect, useMemo, useState } from 'react';
import { ArrowRight, Clock3, CreditCard, LoaderCircle, ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import {
  billingRequest,
  type BillingRegistration,
  type BillingSubscription,
  type BillingTrial,
} from '../lib/billingClient';
import { SaluveLogo } from './SaluveLogo';

const PLANS = [
  { id: 'individual', name: 'Individual', prices: [{ months: 3, amount: 29700 }], professionals: '1 profissional', users: '1 usuário', patients: '50 pacientes' },
  { id: 'professional', name: 'Profissional', prices: [{ months: 3, amount: 59700 }], professionals: '5 profissionais', users: '10 usuários', patients: '150 pacientes' },
  { id: 'clinic', name: 'Clínica', prices: [{ months: 3, amount: 99700 }, { months: 6, amount: 169700 }], professionals: 'Até 15 profissionais', users: '25 usuários', patients: '500 pacientes' },
  { id: 'municipal', name: 'Municipal', prices: [], professionals: 'Condições negociáveis', users: 'Condições negociáveis', patients: 'Condições negociáveis' },
] as const;
type PlanCard = {
  id: string;
  name: string;
  prices: { months: number; amount: number }[];
  professionals: string;
  users: string;
  patients: string;
};

function money(cents: number): string {
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(cents / 100);
}

function dateTime(value?: number | null): string {
  return value ? new Date(value).toLocaleDateString('pt-BR') : '—';
}

function StatusPill({ children, active = false }: { children: React.ReactNode; active?: boolean }) {
  return <span className={`inline-flex rounded-full px-3 py-1 text-xs font-bold ${active ? 'bg-[#DDF5EE] text-[#155B52]' : 'bg-[#F0F3F2] text-[#385558]'}`}>{children}</span>;
}

export function BillingPortal({ compact = false }: { compact?: boolean }) {
  const { firebaseUser, profile, isApproved, signOut } = useAuth();
  const [billingEnabled, setBillingEnabled] = useState<boolean | null>(null);
  const [registration, setRegistration] = useState<BillingRegistration | null>(null);
  const [subscription, setSubscription] = useState<BillingSubscription | null>(null);
  const [trial, setTrial] = useState<BillingTrial | null>(null);
  const [payments, setPayments] = useState<Record<string, unknown>[]>([]);
  const [municipalProposals, setMunicipalProposals] = useState<Record<string, unknown>[]>([]);
  const [municipalConsent, setMunicipalConsent] = useState<Record<string, boolean>>({});
  const [planCards, setPlanCards] = useState<PlanCard[]>(PLANS.map((plan) => ({ ...plan, prices: [...plan.prices] })));
  const [name, setName] = useState(profile?.displayName || firebaseUser?.displayName || '');
  const [phone, setPhone] = useState('');
  const [taxDocument, setTaxDocument] = useState('');
  const [contractType, setContractType] = useState<'individual' | 'organization' | 'municipal'>('individual');
  const [organization, setOrganization] = useState('');
  const [planId, setPlanId] = useState<string>('individual');
  const [durationMonths, setDurationMonths] = useState(3);
  const [consent, setConsent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [showPlans, setShowPlans] = useState(!compact);
  const [pix, setPix] = useState<any>(null);

  const selectedPlan = useMemo(() => planCards.find((plan) => plan.id === planId) || planCards[0], [planCards, planId]);
  const selectedPrice = selectedPlan.prices.find((price) => price.months === durationMonths);
  const trialDays = trial?.endsAt ? Math.max(0, Math.ceil((trial.endsAt - Date.now()) / 86_400_000)) : 0;
  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const status = await billingRequest<{ billingEnabled: boolean }>('/api/billing/status');
      setBillingEnabled(status.billingEnabled);
      if (!status.billingEnabled) {
        setRegistration(null);
        setSubscription(null);
        setTrial(null);
        setPayments([]);
        setMunicipalProposals([]);
        setPlanCards(PLANS.map((plan) => ({ ...plan, prices: [...plan.prices] })));
        return;
      }
      const [response, catalog] = await Promise.all([billingRequest<{
        registration: BillingRegistration | null;
        subscription: BillingSubscription | null;
        trial: BillingTrial | null;
        payments: Record<string, unknown>[];
      }>('/api/billing/subscription'), billingRequest<{
        plans: { id: string; name: string; professionals: number | null; users: number | null; patients: number | null; durationMonths?: number; priceCents?: number }[];
      }>('/api/billing/plans')]);
      const quotes = await billingRequest<{ proposals: Record<string, unknown>[] }>('/api/billing/proposals');
      setRegistration(response.registration || null);
      setSubscription(response.subscription || null);
      setTrial(response.trial || null);
      setPayments(response.payments || []);
      setMunicipalProposals(quotes.proposals || []);
      setPlanCards(PLANS.map((plan) => {
        const rows = catalog.plans.filter((item) => item.id === plan.id);
        const prices = rows.filter((item) => Number.isInteger(item.durationMonths) && Number.isInteger(item.priceCents))
          .map((item) => ({ months: Number(item.durationMonths), amount: Number(item.priceCents) }));
        const limits = rows[0];
        return {
          ...plan,
          prices: prices.length ? prices : [...plan.prices],
          professionals: limits?.professionals ? `${limits.professionals} profissionais` : plan.professionals,
          users: limits?.users ? `${limits.users} usuários` : plan.users,
          patients: limits?.patients ? `${limits.patients} pacientes` : plan.patients,
        };
      }));
      if (response.registration) {
        setName(response.registration.displayName);
        setPhone(response.registration.phone);
        setTaxDocument(response.registration.document || '');
        setContractType(response.registration.contractType);
        setOrganization(response.registration.organization || '');
        setPlanId(response.registration.planId);
      }
    } catch (err) {
      setBillingEnabled(false);
      setError(err instanceof Error ? err.message : 'Não foi possível carregar seus dados de cobrança.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void load(); }, [load]);

  const run = async (action: () => Promise<void>) => {
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      await action();
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Não foi possível concluir a operação.');
    } finally {
      setBusy(false);
    }
  };

  const submitRegistration = () => run(async () => {
    await billingRequest('/api/billing/registration', 'POST', {
      displayName: name,
      phone,
      document: taxDocument,
      contractType,
      organization,
      planId,
    });
    setNotice('Cadastro recebido. Ele não aprova a conta nem inicia cobranças.');
  });

  const startTrial = () => run(async () => {
    await billingRequest('/api/billing/trial', 'POST', { planId });
    setNotice('Seu período de avaliação foi iniciado. Nenhuma cobrança foi realizada.');
  });

  const checkout = (renew = false) => run(async () => {
    if (!selectedPrice || !consent) throw new Error('Selecione um ciclo e autorize expressamente a cobrança recorrente.');
    const response = await billingRequest<{ checkoutUrl: string }>(
      renew ? '/api/billing/renew' : '/api/billing/checkout',
      'POST',
      { planId, durationMonths, consent: true }
    );
    if (!/^https:\/\/(www\.)?mercadopago\.com(\.br)?\//.test(response.checkoutUrl)) {
      throw new Error('O checkout retornado não é um endereço seguro do Mercado Pago.');
    }
    window.location.assign(response.checkoutUrl);
  });

  const changePlan = () => run(async () => {
    if (!selectedPrice || !consent) throw new Error('Selecione um ciclo e autorize expressamente a nova cobrança recorrente.');
    await billingRequest('/api/billing/change-plan', 'POST', { planId, durationMonths, consent: true });
    setNotice('Mudança solicitada. O plano e os limites atuais permanecem até a confirmação do Mercado Pago.');
  });

  const cancelSubscription = () => run(async () => {
    if (!window.confirm('Deseja solicitar o cancelamento da assinatura? O acesso permanece até o vencimento já pago.')) return;
    await billingRequest('/api/billing/cancel', 'POST', {});
    setNotice('Cancelamento solicitado. A vigência atual permanece até a data de vencimento.');
  });

  const pixCheckout = () => run(async () => {
    if (!selectedPrice || !consent) throw new Error('Selecione um ciclo e autorize expressamente o pagamento Pix avulso.');
    const result = await billingRequest<any>('/api/billing/pix', 'POST', { planId, durationMonths, consent: true });
    setPix(result);
    setNotice(result.mode === 'production' ? 'Pix gerado. A confirmação chega pelo webhook do Mercado Pago.' : 'Pix sandbox gerado para homologação. Nenhuma cobrança real foi feita.');
  });
  const requestMunicipalProposal = () => run(async () => {
    await billingRequest('/api/billing/proposals', 'POST', {
      organizationName: organization || name,
      terms: { requestedPlan: 'municipal', professionals: null, units: null, users: null, patients: null },
    });
    setNotice('Solicitação de proposta municipal enviada. Ela não inicia cobrança.');
  });

  const acceptMunicipalProposal = (proposalId: string) => run(async () => {
    const accepted = await billingRequest<{ checkoutUrl: string }>(
      `/api/billing/proposals/${encodeURIComponent(proposalId)}/accept`,
      'POST',
      { consent: true }
    );
    if (!/^https:\/\/(www\.)?mercadopago\.com(\.br)?\//.test(accepted.checkoutUrl)) {
      throw new Error('O checkout retornado não é um endereço seguro do Mercado Pago.');
    }
    window.location.assign(accepted.checkoutUrl);
  });

  if (billingEnabled === null && loading) {
    return <div className="flex min-h-40 items-center justify-center gap-2 text-sm text-[#385558]"><LoaderCircle className="h-5 w-5 animate-spin" />Verificando disponibilidade dos pagamentos…</div>;
  }
  if (billingEnabled !== true) {
    return <BillingComingSoon
      plans={planCards}
      signOut={signOut}
      error={error}
      compact={compact}
    />;
  }

  const availableFeatures = 'Gestão clínica, pacientes, anamnese, ABA, pareceres, agenda, financeiro, biblioteca e Saluve Play.';
  const accountState = profile?.status === 'approved' ? 'Conta aprovada' : profile?.status === 'rejected' ? 'Conta reprovada' : profile?.status === 'suspended' ? 'Conta suspensa' : 'Conta cadastrada — aprovação pendente';
  const paidState = subscription?.status === 'active' && (subscription.endsAt || 0) > Date.now();
  const trialActive = trial?.status === 'trial' && trialDays > 0;

  return (
    <main className="min-h-screen saluve-bg px-4 py-8 sm:px-6">
      <div className="mx-auto max-w-6xl space-y-6">
        <header className="flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-[#CFE0DC] bg-white p-5 shadow-sm">
          <div className="flex items-center gap-3"><SaluveLogo size="md" /><div><p className="font-display text-xl font-bold text-[#123F46]">Meu Plano e Pagamentos</p><p className="text-sm text-[#587174]">Conta, assinatura e histórico financeiro</p></div></div>
          <div className="flex items-center gap-3"><span className="text-xs text-[#587174]">{firebaseUser?.email}</span><button type="button" onClick={signOut} className="min-h-10 rounded-xl border border-[#C6D5D2] px-3 text-sm font-semibold text-[#123F46]">Sair</button></div>
        </header>

        <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {[
            ['Cadastro', registration ? 'Recebido' : 'Não enviado', Boolean(registration)],
            ['Aprovação', accountState, isApproved],
            ['Pagamento', paidState ? 'Confirmado pelo Mercado Pago' : 'Não confirmado', Boolean(paidState)],
            ['Assinatura', paidState ? 'Ativa' : trialActive ? 'Trial ativo' : subscription?.status || 'Inativa', Boolean(paidState || trialActive)],
          ].map(([label, value, active]) => <div key={String(label)} className="rounded-2xl border border-[#CFE0DC] bg-white p-4"><p className="text-xs font-semibold text-[#587174]">{label}</p><p className="mt-2 text-sm font-bold text-[#123F46]">{value}</p><StatusPill active={Boolean(active)}>{active ? 'Confirmado' : 'Pendente'}</StatusPill></div>)}
        </section>

        {error && <div role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-800">{error}</div>}
        {notice && <div role="status" className="rounded-xl border border-[#88DDD2] bg-[#E4F8F5] px-4 py-3 text-sm font-medium text-[#155B52]">{notice}</div>}
        {loading ? <div className="flex items-center justify-center gap-2 py-10 text-sm text-[#385558]"><LoaderCircle className="h-5 w-5 animate-spin" />Carregando cobrança…</div> : <>
          <section className="grid gap-5 lg:grid-cols-[1.2fr_.8fr]">
            <div className="rounded-3xl border border-[#CFE0DC] bg-white p-5 sm:p-7">
              <h1 className="font-display text-xl font-bold text-[#123F46]">Cadastro da conta</h1>
              <p className="mt-1 text-sm text-[#587174]">Solicitamos apenas dados do contratante. Não informe dados de pacientes.</p>
              <form className="mt-5 grid gap-3 sm:grid-cols-2" onSubmit={(event) => { event.preventDefault(); void submitRegistration(); }}>
                <label className="text-xs font-semibold text-[#385558]">Nome completo<input required maxLength={120} value={name} onChange={(event) => setName(event.target.value)} className="saluve-input mt-1 w-full px-3 py-2.5 text-sm" /></label>
                <label className="text-xs font-semibold text-[#385558]">E-mail<input readOnly value={firebaseUser?.email || ''} className="saluve-input mt-1 w-full bg-[#F3F6F4] px-3 py-2.5 text-sm" /></label>
                <label className="text-xs font-semibold text-[#385558]">Telefone<input required type="tel" minLength={8} maxLength={24} value={phone} onChange={(event) => setPhone(event.target.value)} className="saluve-input mt-1 w-full px-3 py-2.5 text-sm" /></label>
                <label className="text-xs font-semibold text-[#385558]">CPF/CNPJ (se necessário)<input inputMode="numeric" maxLength={18} value={taxDocument} onChange={(event) => setTaxDocument(event.target.value)} className="saluve-input mt-1 w-full px-3 py-2.5 text-sm" /></label>
                <label className="text-xs font-semibold text-[#385558]">Tipo de contratação<select value={contractType} onChange={(event) => setContractType(event.target.value as typeof contractType)} className="saluve-input mt-1 w-full px-3 py-2.5 text-sm"><option value="individual">Individual</option><option value="organization">Profissional/Institucional</option><option value="municipal">Municipal</option></select></label>
                <label className="text-xs font-semibold text-[#385558]">Nome profissional/institucional<input maxLength={160} value={organization} onChange={(event) => setOrganization(event.target.value)} className="saluve-input mt-1 w-full px-3 py-2.5 text-sm" /></label>
                <label className="text-xs font-semibold text-[#385558] sm:col-span-2">Plano pretendido<select value={planId} onChange={(event) => { setPlanId(event.target.value); setDurationMonths(3); setConsent(false); }} className="saluve-input mt-1 w-full px-3 py-2.5 text-sm">{planCards.map((plan) => <option key={plan.id} value={plan.id}>{plan.name}</option>)}</select></label>
                <button type="submit" disabled={busy} className="saluve-btn-tactile mt-1 min-h-11 rounded-xl bg-[#155B52] px-5 text-sm font-bold text-white disabled:opacity-60 sm:col-span-2">{busy ? 'Salvando…' : registration ? 'Atualizar cadastro' : 'Criar minha conta'}</button>
              </form>
            </div>

            <div className="rounded-3xl border border-[#CFE0DC] bg-white p-5 sm:p-7">
              <h2 className="font-display text-xl font-bold text-[#123F46]">Acesso e período gratuito</h2>
              {trialActive ? <div className="mt-4 rounded-2xl bg-[#E4F8F5] p-4">
                <p className="text-lg font-bold text-[#155B52]">Experimente o Saluve gratuitamente por 5 dias.</p>
                <dl className="mt-4 grid grid-cols-2 gap-3 text-sm"><div><dt className="text-[#587174]">Plano</dt><dd className="font-bold">{planCards.find((plan) => plan.id === trial.planId)?.name}</dd></div><div><dt className="text-[#587174]">Dias restantes</dt><dd className="font-bold">{trialDays}</dd></div><div><dt className="text-[#587174]">Início</dt><dd className="font-bold">{dateTime(trial.startsAt)}</dd></div><div><dt className="text-[#587174]">Fim</dt><dd className="font-bold">{dateTime(trial.endsAt)}</dd></div></dl>
                <p className="mt-4 text-sm text-[#385558]">{availableFeatures}</p>
                <p className="mt-3 text-xs text-[#587174]">{trialDays <= 2 ? 'Seu período gratuito está terminando. ' : ''}O trial não inicia cobrança. A assinatura recorrente começa somente após autorização expressa no checkout do Mercado Pago.</p>
              </div> : trial?.status === 'expired' || (trial && trialDays === 0) ? <div className="mt-4 rounded-2xl bg-[#FFF4E8] p-4"><p className="font-bold text-[#8B4B0D]">Seu período gratuito terminou. Continue utilizando o Saluve contratando um plano.</p></div> : <div className="mt-4 rounded-2xl bg-[#F2F6F4] p-4"><p className="font-bold text-[#123F46]">Cadastro e escolha de plano não geram cobrança.</p><p className="mt-2 text-sm text-[#587174]">O período de 5 dias exige aprovação da conta e pode ser utilizado uma única vez.</p></div>}
              <div className="mt-4 flex flex-wrap gap-2">
                {isApproved && registration && !trial && <button type="button" disabled={busy} onClick={() => void startTrial()} className="min-h-11 rounded-xl bg-[#21B8A8] px-4 text-sm font-bold text-[#123F46]">Iniciar trial de 5 dias</button>}
                {trialActive && <><button type="button" onClick={() => { setShowPlans(true); document.getElementById('plans')?.scrollIntoView({ behavior: 'smooth' }); }} className="min-h-11 rounded-xl bg-[#155B52] px-4 text-sm font-bold text-white">Contratar meu plano</button><button type="button" onClick={() => { setShowPlans(true); document.getElementById('plans')?.scrollIntoView({ behavior: 'smooth' }); }} className="min-h-11 rounded-xl border border-[#C6D5D2] bg-white px-4 text-sm font-bold text-[#123F46]">Conhecer outros planos</button></>}
                {(trial?.status === 'expired' || (trial && trialDays === 0)) && <button type="button" onClick={() => { setShowPlans(true); document.getElementById('plans')?.scrollIntoView({ behavior: 'smooth' }); }} className="min-h-11 rounded-xl bg-[#155B52] px-4 text-sm font-bold text-white">Assinar agora</button>}
                {!isApproved && <p className="text-sm text-[#587174]">A aprovação é feita pela administração. O cadastro não libera módulos clínicos.</p>}
              </div>
            </div>
          </section>

          <section className="rounded-3xl border border-[#CFE0DC] bg-white p-5 sm:p-7">
            <div className="flex flex-wrap items-start justify-between gap-4"><div><h2 className="font-display text-xl font-bold text-[#123F46]">Minha assinatura</h2><p className="mt-1 text-sm text-[#587174]">Pagamento confirmado somente após validação do webhook do Mercado Pago.</p></div><CreditCard className="h-7 w-7 text-[#21B8A8]" /></div>
            {subscription ? <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <div><p className="text-xs text-[#587174]">Plano / valor</p><p className="font-bold text-[#123F46]">{planCards.find((plan) => plan.id === subscription.planId)?.name} · {money(subscription.amountCents)}</p></div>
              <div><p className="text-xs text-[#587174]">Contratação</p><p className="font-bold text-[#123F46]">{dateTime(subscription.createdAt)}</p></div>
              <div><p className="text-xs text-[#587174]">Vencimento / próxima cobrança</p><p className="font-bold text-[#123F46]">{dateTime(subscription.endsAt || subscription.nextPaymentAt)}</p></div>
              <div><p className="text-xs text-[#587174]">Situação</p><p className="font-bold text-[#123F46]">{subscription.status}</p></div>
              <div className="flex flex-wrap gap-2 sm:col-span-2 lg:col-span-4">
                {subscription.status === 'active' && <button type="button" disabled={busy} onClick={() => void cancelSubscription()} className="min-h-10 rounded-xl border border-[#C6D5D2] px-4 text-sm font-bold text-[#123F46]">Cancelar assinatura</button>}
                {subscription.status === 'cancelled' || subscription.status === 'expired' ? <button type="button" onClick={() => { setShowPlans(true); }} className="min-h-10 rounded-xl bg-[#155B52] px-4 text-sm font-bold text-white">Renovar / mudar de plano</button> : null}
              </div>
            </div> : <p className="mt-4 text-sm text-[#587174]">Nenhuma assinatura registrada.</p>}
            <div className="mt-5 overflow-x-auto"><h3 className="mb-2 text-sm font-bold text-[#123F46]">Histórico de pagamentos</h3><table className="w-full min-w-[560px] text-left text-xs"><thead><tr className="border-b border-[#DCE6E3] text-[#587174]"><th className="py-2">Data</th><th>Valor</th><th>Meio</th><th>Situação</th></tr></thead><tbody>{payments.map((payment) => <tr key={String(payment.id)} className="border-b border-[#EDF2F0]"><td className="py-2">{dateTime(Number(payment.paidAt || payment.createdAt))}</td><td>{money(Number(payment.amountCents || 0))}</td><td>{String(payment.paymentMethod || '—')}</td><td>{String(payment.status || '—')}</td></tr>)}{payments.length === 0 && <tr><td colSpan={4} className="py-3 text-[#587174]">Nenhum pagamento registrado.</td></tr>}</tbody></table></div>
            {subscription?.status === 'active' && <p className="mt-3 text-xs text-[#587174]">A troca direta do meio de pagamento não está disponível nesta versão; ela depende de uma nova autorização pelo checkout hospedado.</p>}
          </section>

          {municipalProposals.length > 0 && <section className="rounded-3xl border border-[#CFE0DC] bg-white p-5 sm:p-7">
            <h2 className="font-display text-xl font-bold text-[#123F46]">Propostas Municipais</h2>
            <div className="mt-4 grid gap-3 md:grid-cols-2">{municipalProposals.map((quote) => {
              const id = String(quote.id);
              const durationMonths = Number(quote.durationMonths);
            let terms: Record<string, unknown> = {};
            let termsInvalid = false;
            try {
              const parsed = typeof quote.terms === 'string' ? JSON.parse(quote.terms) : quote.terms;
              if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) terms = parsed as Record<string, unknown>;
            } catch {
              termsInvalid = true;
            }
            const canAccept = quote.status === 'offered' && [3, 6].includes(durationMonths) && !termsInvalid;
              return <article key={id} className="rounded-2xl border border-[#DCE6E3] p-4">
                <p className="font-bold text-[#123F46]">{String(quote.organizationName || 'Proposta institucional')}</p>
                <p className="mt-1 text-sm text-[#385558]">{money(Number(quote.amountCents))} / {durationMonths} meses · {String(quote.status)}</p>
              {termsInvalid ? <p className="mt-2 text-xs text-red-700">Não foi possível ler as condições da proposta. Entre em contato com o suporte antes de contratar.</p> : <p className="mt-2 text-xs text-[#587174]">Profissionais: {String(terms.professionals ?? 'negociável')} · Unidades: {String(terms.units ?? 'negociável')} · Usuários: {String(terms.users ?? 'negociável')} · Pacientes: {String(terms.patients ?? 'negociável')}</p>}
                <p className="mt-1 text-xs text-[#587174]">Expira: {dateTime(Number(quote.expiresAt))}</p>
                {canAccept ? <div className="mt-3 space-y-3">
                  <label className="flex items-start gap-2 text-xs text-[#385558]"><input type="checkbox" checked={Boolean(municipalConsent[id])} onChange={(event) => setMunicipalConsent((current) => ({ ...current, [id]: event.target.checked }))} /><span>Autorizo expressamente o valor de {money(Number(quote.amountCents))} a cada {durationMonths} meses.</span></label>
                  <button type="button" disabled={!municipalConsent[id] || busy} onClick={() => void acceptMunicipalProposal(id)} className="min-h-10 rounded-xl bg-[#155B52] px-4 text-sm font-bold text-white disabled:opacity-50">Contratar proposta</button>
                </div> : quote.status === 'offered' ? <p className="mt-3 text-xs text-[#8B4B0D]">Este ciclo requer habilitação específica antes do checkout; contate o suporte.</p> : null}
              <button type="button" disabled={!isApproved || !consent || busy || false} onClick={() => void pixCheckout()} className="min-h-11 w-full rounded-xl border border-[#155B52] px-3 text-sm font-bold text-[#155B52] disabled:opacity-50">Pagar com Pix avulso (sandbox)</button>{pix && pix.planId === planId && <div className="space-y-2 rounded-xl bg-[#EEF7F3] p-3 text-xs text-[#385558]">{pix.qrCodeBase64 && <img alt="QR Code Pix" className="mx-auto h-44 w-44" src={`data:image/png;base64,${pix.qrCodeBase64}`} />}{pix.qrCode && <textarea readOnly value={pix.qrCode} className="h-20 w-full rounded-lg border p-2 text-[11px]" aria-label="Pix copia e cola" />}<p>Status: {pix.status}. Expira em {pix.expiresAt ? new Date(pix.expiresAt).toLocaleString('pt-BR') : '30 minutos'}.</p></div>}</article>;
            })}</div>
          </section>}

          <section id="plans" className="scroll-mt-6">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3"><div><h2 className="font-display text-2xl font-bold text-[#123F46]">Planos Saluve</h2><p className="text-sm text-[#587174]">Valores totais por ciclo; não são mensalidades.</p></div><button type="button" onClick={() => setShowPlans((value) => !value)} className="min-h-10 rounded-xl border border-[#C6D5D2] bg-white px-4 text-sm font-bold text-[#123F46]">{showPlans ? 'Ocultar planos' : 'Conhecer os planos'}</button></div>
            {showPlans && <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{planCards.map((plan) => <article key={plan.id} className="flex flex-col rounded-3xl border border-[#CFE0DC] bg-white p-5 shadow-sm"><h3 className="font-display text-xl font-bold text-[#123F46]">{plan.name}</h3><p className="mt-3 min-h-14 text-sm font-bold text-[#155B52]">{plan.prices.length ? plan.prices.map((price) => `${money(price.amount)} / ${price.months} meses`).join(' ou ') : 'Proposta comercial individual'}</p><ul className="my-4 space-y-2 text-sm text-[#385558]"><li>{plan.professionals}</li><li>{plan.users}</li><li>{plan.patients}</li></ul>{plan.id === 'municipal' ? <div className="mt-auto space-y-3"><input aria-label="Município/instituição" maxLength={160} value={organization} onChange={(event) => setOrganization(event.target.value)} placeholder="Município/instituição" className="saluve-input w-full px-3 py-2 text-sm" /><button type="button" disabled={!isApproved || busy} onClick={() => void requestMunicipalProposal()} className="min-h-11 w-full rounded-xl bg-[#155B52] px-3 text-sm font-bold text-white disabled:opacity-50">Solicitar proposta</button></div> : <div className="mt-auto space-y-3"><select aria-label={`${plan.name} ciclo de contratação`} value={planId === plan.id ? durationMonths : plan.prices[0].months} onChange={(event) => { setPlanId(plan.id); setDurationMonths(Number(event.target.value)); setConsent(false); }} className="saluve-input w-full px-3 py-2 text-sm">{plan.prices.map((price) => <option key={price.months} value={price.months}>{price.months} meses · {money(price.amount)}</option>)}</select><label className="flex items-start gap-2 text-xs leading-relaxed text-[#385558]"><input type="checkbox" checked={consent && planId === plan.id} onChange={(event) => { setDurationMonths(planId === plan.id ? durationMonths : plan.prices[0].months); setPlanId(plan.id); setConsent(event.target.checked); }} className="mt-0.5" /><span>Autorizo a assinatura recorrente do plano {plan.name}, no valor e ciclo selecionados. A autorização será registrada no servidor.</span></label><button type="button" disabled={!isApproved || !consent || busy || false || (paidState && subscription?.planId === plan.id && subscription.durationMonths === durationMonths)} onClick={() => { if (paidState) void changePlan(); else void checkout(Boolean(subscription?.status === 'cancelled' || subscription?.status === 'expired')); }} className="saluve-btn-tactile inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#155B52] px-3 text-sm font-bold text-white disabled:opacity-50">{paidState ? subscription?.planId === plan.id && subscription.durationMonths === durationMonths ? 'Plano atual' : 'Mudar de plano' : 'Contratar plano'} <ArrowRight className="h-4 w-4" /></button></div>}</article>)}</div>}
          </section>
        </>}
        <footer className="flex flex-wrap items-center justify-center gap-4 py-2 text-xs text-[#587174]"><span className="inline-flex items-center gap-1"><ShieldCheck className="h-4 w-4" />Dados de cobrança separados de prontuários</span><a href="/privacidade.html" className="underline">Privacidade</a><a href="/termos.html" className="underline">Termos</a><a href="mailto:suporte@saluve.ai.studio" className="underline">Suporte</a></footer>
      </div>
    </main>
  );
}

function BillingComingSoon({
  plans,
  signOut,
  error,
  compact,
}: {
  plans: PlanCard[];
  signOut: () => void;
  error: string | null;
  compact: boolean;
}) {
  return <main className="min-h-screen saluve-bg px-4 py-8 sm:px-6">
    <div className={`mx-auto space-y-6 ${compact ? 'max-w-4xl' : 'max-w-6xl'}`}>
      <header className="flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-[#CFE0DC] bg-white p-5 shadow-sm">
        <div className="flex items-center gap-3"><SaluveLogo size="md" /><div><p className="font-display text-xl font-bold text-[#123F46]">Planos e pagamentos</p><p className="text-sm text-[#587174]">A contratação ainda não está habilitada.</p></div></div>
        <button type="button" onClick={signOut} className="min-h-10 rounded-xl border border-[#C6D5D2] px-3 text-sm font-semibold text-[#123F46]">Sair</button>
      </header>
      <section role="status" className="rounded-3xl border border-[#CFE0DC] bg-white p-5 sm:p-7">
        <h1 className="font-display text-xl font-bold text-[#123F46]">Em breve</h1>
        <p className="mt-2 text-sm text-[#587174]">
          Planos, período de avaliação e pagamentos estão temporariamente indisponíveis.
          Nenhuma cobrança será iniciada. Seus módulos e dados existentes permanecem preservados.
        </p>
        {error && <p role="alert" className="mt-3 text-sm text-[#8B4B0D]">Não foi possível confirmar o serviço: {error} Nenhuma operação de cobrança foi liberada.</p>}
      </section>
      <section aria-label="Catálogo de planos" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {plans.map((plan) => <article key={plan.id} className="rounded-3xl border border-[#CFE0DC] bg-white p-5">
          <h2 className="font-display text-lg font-bold text-[#123F46]">{plan.name}</h2>
          <p className="mt-2 text-sm font-bold text-[#155B52]">{plan.prices.length ? plan.prices.map((price) => `${money(price.amount)} / ${price.months} meses`).join(' ou ') : 'Proposta comercial individual'}</p>
          <ul className="mt-3 space-y-1 text-sm text-[#385558]"><li>{plan.professionals}</li><li>{plan.users}</li><li>{plan.patients}</li></ul>
        </article>)}
      </section>
    </div>
  </main>;
}

export function BillingAccessGate({ children }: { children: React.ReactNode }) {
  const { firebaseUser, isAdmin, isApproved } = useAuth();
  const [access, setAccess] = useState<boolean | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);
  useEffect(() => {
    let live = true;
    if (!firebaseUser || !isApproved || isAdmin) {
      setAccess(true);
      return () => { live = false; };
    }
    setAccess(null);
    billingRequest<{ access: { allowed: boolean } }>('/api/billing/access')
      .then((result) => { if (live) { setAccess(result.access.allowed); setMessage(null); } })
      .catch((error: unknown) => {
        if (live) {
          setAccess(false);
          setMessage(error instanceof Error ? error.message : 'Não foi possível confirmar seu acesso.');
        }
      });
    return () => { live = false; };
  }, [firebaseUser, isAdmin, isApproved, refreshKey]);

  if (access === null) return <div className="flex min-h-screen items-center justify-center gap-2 text-sm text-[#385558]"><LoaderCircle className="h-5 w-5 animate-spin" />Confirmando seu acesso…</div>;
  if (access) return <>{children}</>;
  return <div className="min-h-screen saluve-bg p-4"><div className="mx-auto max-w-4xl"><div className="mb-4 rounded-2xl border border-[#CFE0DC] bg-white p-4"><p className="font-bold text-[#123F46]">Seus dados permanecem preservados.</p><p className="mt-1 text-sm text-[#587174]">{message || 'Acesso aos módulos pagos suspenso até a ativação de um trial válido ou confirmação de assinatura.'}</p><button type="button" onClick={() => setRefreshKey((value) => value + 1)} className="mt-3 inline-flex items-center gap-2 text-sm font-bold text-[#155B52]"><Clock3 className="h-4 w-4" />Verificar novamente</button></div><BillingPortal compact /></div></div>;
}

export function BillingAdminPanel() {
  const [billingEnabled, setBillingEnabled] = useState<boolean | null>(null);
  const [data, setData] = useState<{
    users: Record<string, unknown>[];
    subscriptions: Record<string, unknown>[];
    payments: Record<string, unknown>[];
    proposals: Record<string, unknown>[];
    proposalRequests: Record<string, unknown>[];
    audit: Record<string, unknown>[];
  } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [proposal, setProposal] = useState({ userId: '', organizationName: '', amountCents: '', durationMonths: '12', professionals: '', units: '', users: '', patients: '' });
  const [planConfig, setPlanConfig] = useState({ planId: 'individual', durationMonths: '3', priceCents: '29700', professionals: '1', users: '1', patients: '50' });
  const [gracePeriodDays, setGracePeriodDays] = useState('0');

  const load = useCallback(async () => {
    setError(null);
    try {
      const status = await billingRequest<{ billingEnabled: boolean }>('/api/billing/status');
      setBillingEnabled(status.billingEnabled);
      if (!status.billingEnabled) {
        setData(null);
        return;
      }
      const [overview, plans, settings] = await Promise.all([
        billingRequest<NonNullable<typeof data>>('/api/billing/admin/overview'),
        billingRequest<{ plans: { id: string; durationMonths?: number; priceCents?: number; professionals: number | null; users: number | null; patients: number | null }[] }>('/api/billing/plans'),
        billingRequest<{ gracePeriodDays: number }>('/api/billing/admin/settings'),
      ]);
      setData(overview);
      setGracePeriodDays(String(settings.gracePeriodDays));
      const firstPlan = plans.plans.find((plan) => plan.id === planConfig.planId && plan.durationMonths === Number(planConfig.durationMonths));
      if (firstPlan) setPlanConfig((current) => ({
        ...current,
        priceCents: String(firstPlan.priceCents || current.priceCents),
        professionals: String(firstPlan.professionals ?? ''),
        users: String(firstPlan.users ?? ''),
        patients: String(firstPlan.patients ?? ''),
      }));
    } catch (err) {
      setBillingEnabled(false);
      setError(err instanceof Error ? err.message : 'Não foi possível carregar a área financeira.');
    }
  }, [planConfig.durationMonths, planConfig.planId]);
  useEffect(() => { void load(); }, [load]);

  const perform = async (action: () => Promise<void>) => {
    setBusy(true);
    setError(null);
    setNotice(null);
    try { await action(); await load(); }
    catch (err) { setError(err instanceof Error ? err.message : 'A operação administrativa falhou.'); }
    finally { setBusy(false); }
  };
  const changeStatus = (uid: string, status: 'approved' | 'rejected') => perform(async () => {
    await billingRequest(`/api/billing/admin/users/${encodeURIComponent(uid)}/status`, 'POST', { status });
    setNotice(`Conta ${status === 'approved' ? 'aprovada' : 'reprovada'}.`);
  });
  const createProposal = (event: React.FormEvent) => {
    event.preventDefault();
    void perform(async () => {
      await billingRequest('/api/billing/admin/proposals', 'POST', {
        userId: proposal.userId,
        organizationName: proposal.organizationName,
        amountCents: Number(proposal.amountCents),
        durationMonths: Number(proposal.durationMonths),
        status: 'offered',
        terms: {
          professionals: proposal.professionals ? Number(proposal.professionals) : null,
          units: proposal.units ? Number(proposal.units) : null,
          users: proposal.users ? Number(proposal.users) : null,
          patients: proposal.patients ? Number(proposal.patients) : null,
        },
      });
      setNotice('Proposta municipal cadastrada e auditada.');
    });
  };
  const savePlan = () => perform(async () => {
    const plan = PLANS.find((item) => item.id === planConfig.planId);
    if (!plan || plan.id === 'municipal') throw new Error('O plano Municipal usa propostas individualizadas.');
    await billingRequest('/api/billing/admin/plans', 'PUT', {
      planId: plan.id,
      name: plan.name,
      durationMonths: Number(planConfig.durationMonths),
      priceCents: Number(planConfig.priceCents),
      professionals: Number(planConfig.professionals),
      users: Number(planConfig.users),
      patients: Number(planConfig.patients),
    });
    setNotice('Preço e limites salvos na configuração centralizada e auditados.');
  });
  const saveSettings = () => perform(async () => {
    await billingRequest('/api/billing/admin/settings', 'PUT', { gracePeriodDays: Number(gracePeriodDays) });
    setNotice('Tolerância de vencimento atualizada e auditada.');
  });
  const historyRows: Record<string, unknown>[] = data ? [
    ...data.proposalRequests.map((row) => ({ ...row, _type: 'Solicitação' })),
    ...data.proposals.map((row) => ({ ...row, _type: 'Proposta' })),
    ...data.audit.map((row) => ({ ...row, _type: 'Auditoria' })),
  ] : [];

  if (billingEnabled !== true) {
    return <section className="rounded-2xl border border-[#CFE0DC] bg-white p-5">
      <h2 className="font-display text-xl font-bold text-[#123F46]">Billing: contas e financeiro</h2>
      <p role="status" className="mt-2 text-sm text-[#587174]">
        {billingEnabled === null ? 'Verificando disponibilidade…' : 'Em breve. O painel financeiro permanece desabilitado até a ativação autorizada do billing.'}
      </p>
      {error && <p role="alert" className="mt-2 text-sm text-[#8B4B0D]">{error} Nenhuma operação financeira foi habilitada.</p>}
    </section>;
  }

  return <section className="space-y-5">
    <div className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="font-display text-xl font-bold text-[#123F46]">Billing: contas e financeiro</h2><p className="text-sm text-[#587174]">Ações restritas ao administrador e registradas em auditoria.</p></div><button type="button" disabled={busy} onClick={() => void load()} className="min-h-10 rounded-xl border border-[#C6D5D2] px-4 text-sm font-bold text-[#123F46]">Atualizar</button></div>
    {error && <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800">{error}</p>}{notice && <p role="status" className="rounded-xl border border-[#88DDD2] bg-[#E4F8F5] p-3 text-sm text-[#155B52]">{notice}</p>}
    {!data ? <p className="text-sm text-[#587174]">Carregando ou aguardando a inicialização da migração D1.</p> : <>
      <div className="grid gap-4 xl:grid-cols-2">
        <div className="overflow-x-auto rounded-2xl border border-[#CFE0DC] bg-white p-4"><h3 className="mb-3 font-bold text-[#123F46]">Contas cadastradas</h3><table className="w-full min-w-[620px] text-left text-xs"><thead><tr className="border-b text-[#587174]"><th className="py-2">Conta</th><th>Plano</th><th>Cadastro</th><th>Ações</th></tr></thead><tbody>{data.users.map((user) => <tr key={String(user.user_id)} className="border-b border-[#EDF2F0]"><td className="py-2">{String(user.display_name)}<br />{String(user.email)}</td><td>{String(user.plan_id)}</td><td>{dateTime(Number(user.created_at))}</td><td className="space-x-2">{user.status !== 'approved' && <button type="button" disabled={busy} onClick={() => void changeStatus(String(user.user_id), 'approved')} className="font-bold text-[#155B52]">Aprovar</button>}<button type="button" disabled={busy} onClick={() => void changeStatus(String(user.user_id), 'rejected')} className="font-bold text-red-700">Reprovar</button></td></tr>)}</tbody></table></div>
        <div className="overflow-x-auto rounded-2xl border border-[#CFE0DC] bg-white p-4"><h3 className="mb-3 font-bold text-[#123F46]">Assinaturas, vencimentos e pendências</h3><table className="w-full min-w-[540px] text-left text-xs"><thead><tr className="border-b text-[#587174]"><th className="py-2">Usuário</th><th>Plano/valor</th><th>Vencimento</th><th>Situação</th></tr></thead><tbody>{data.subscriptions.map((subscription) => <tr key={String(subscription.id)} className="border-b border-[#EDF2F0]"><td className="py-2">{String(subscription.user_id)}</td><td>{String(subscription.plan_id)} · {money(Number(subscription.amount_cents))}</td><td>{dateTime(Number(subscription.ends_at))}</td><td>{String(subscription.status)}</td></tr>)}</tbody></table></div>
      </div>
      <div className="grid gap-4 xl:grid-cols-2">
        <div className="rounded-2xl border border-[#CFE0DC] bg-white p-4">
          <h3 className="font-bold text-[#123F46]">Configuração central de preços e limites</h3>
          <div className="mt-3 grid gap-2 sm:grid-cols-2">
            <label className="text-xs font-semibold text-[#385558]">Plano<select value={planConfig.planId} onChange={(event) => {
              const id = event.target.value;
              const defaults = id === 'clinic' ? { durationMonths: '3', priceCents: '99700', professionals: '15', users: '25', patients: '500' }
                : id === 'professional' ? { durationMonths: '3', priceCents: '59700', professionals: '5', users: '10', patients: '150' }
                  : { durationMonths: '3', priceCents: '29700', professionals: '1', users: '1', patients: '50' };
              setPlanConfig((current) => ({ ...current, planId: id, ...defaults }));
            }} className="saluve-input mt-1 w-full px-3 py-2 text-sm">{PLANS.filter((plan) => plan.id !== 'municipal').map((plan) => <option key={plan.id} value={plan.id}>{plan.name}</option>)}</select></label>
            <label className="text-xs font-semibold text-[#385558]">Ciclo<select value={planConfig.durationMonths} onChange={(event) => {
              const months = event.target.value;
              const price = planConfig.planId === 'clinic' && months === '6' ? '169700' : planConfig.planId === 'clinic' ? '99700' : planConfig.planId === 'professional' ? '59700' : '29700';
              setPlanConfig((current) => ({ ...current, durationMonths: months, priceCents: price }));
            }} className="saluve-input mt-1 w-full px-3 py-2 text-sm"><option value="3">3 meses</option>{planConfig.planId === 'clinic' && <option value="6">6 meses</option>}</select></label>
            {[
              ['priceCents', 'Preço total (centavos)'],
              ['professionals', 'Profissionais'],
              ['users', 'Usuários'],
              ['patients', 'Pacientes'],
            ].map(([key, label]) => <label key={key} className="text-xs font-semibold text-[#385558]">{label}<input type="number" min="1" required value={planConfig[key as keyof typeof planConfig]} onChange={(event) => setPlanConfig((current) => ({ ...current, [key]: event.target.value }))} className="saluve-input mt-1 w-full px-3 py-2 text-sm" /></label>)}
          </div>
          <button type="button" disabled={busy} onClick={() => void savePlan()} className="mt-3 min-h-10 rounded-xl bg-[#155B52] px-4 text-sm font-bold text-white">Salvar preço/limites</button>
        </div>
        <div className="rounded-2xl border border-[#CFE0DC] bg-white p-4">
          <h3 className="font-bold text-[#123F46]">Tolerância de vencimento</h3>
          <p className="mt-1 text-xs text-[#587174]">Aplica-se somente a contas em atraso; máximo configurável de 30 dias.</p>
          <label className="mt-3 block text-xs font-semibold text-[#385558]">Dias de tolerância<input type="number" min="0" max="30" value={gracePeriodDays} onChange={(event) => setGracePeriodDays(event.target.value)} className="saluve-input mt-1 w-full px-3 py-2 text-sm" /></label>
          <button type="button" disabled={busy} onClick={() => void saveSettings()} className="mt-3 min-h-10 rounded-xl border border-[#C6D5D2] px-4 text-sm font-bold text-[#123F46]">Salvar tolerância</button>
        </div>
      </div>
      <div className="grid gap-4 xl:grid-cols-2">
        <div className="overflow-x-auto rounded-2xl border border-[#CFE0DC] bg-white p-4"><h3 className="mb-3 font-bold text-[#123F46]">Histórico financeiro</h3><table className="w-full min-w-[480px] text-left text-xs"><thead><tr className="border-b text-[#587174]"><th className="py-2">Usuário</th><th>Valor</th><th>Data</th><th>Situação</th></tr></thead><tbody>{data.payments.map((payment) => <tr key={String(payment.id)} className="border-b border-[#EDF2F0]"><td className="py-2">{String(payment.user_id)}</td><td>{money(Number(payment.amount_cents))}</td><td>{dateTime(Number(payment.paid_at || payment.created_at))}</td><td>{String(payment.status)}</td></tr>)}</tbody></table></div>
        <div className="rounded-2xl border border-[#CFE0DC] bg-white p-4"><h3 className="font-bold text-[#123F46]">Cadastrar proposta Municipal</h3><form onSubmit={createProposal} className="mt-3 grid gap-2 sm:grid-cols-2">{[
          ['userId', 'UID da conta'], ['organizationName', 'Município/instituição'], ['amountCents', 'Valor total (centavos)'], ['durationMonths', 'Ciclo em meses'], ['professionals', 'Profissionais'], ['units', 'Unidades'], ['users', 'Usuários'], ['patients', 'Pacientes'],
        ].map(([key, label]) => <label key={key} className="text-xs font-semibold text-[#385558]">{label}<input required={['userId', 'organizationName', 'amountCents', 'durationMonths'].includes(key)} value={proposal[key as keyof typeof proposal]} onChange={(event) => setProposal((current) => ({ ...current, [key]: event.target.value }))} className="saluve-input mt-1 w-full px-3 py-2 text-sm" /></label>)}<button type="submit" disabled={busy} className="min-h-10 rounded-xl bg-[#155B52] px-4 text-sm font-bold text-white sm:col-span-2">Salvar proposta e condições</button></form></div>
      </div>
      <div className="overflow-x-auto rounded-2xl border border-[#CFE0DC] bg-white p-4"><h3 className="mb-3 font-bold text-[#123F46]">Propostas Municipais e auditoria</h3><table className="w-full min-w-[620px] text-left text-xs"><thead><tr className="border-b text-[#587174]"><th className="py-2">Alvo</th><th>Tipo</th><th>Situação/alteração</th><th>Data</th></tr></thead><tbody>{historyRows.map((row, index) => <tr key={`${String(row._type)}-${String(row.id || index)}`} className="border-b border-[#EDF2F0]"><td className="py-2">{String(row.organization_name || row.target_id || row.user_id || '—')}</td><td>{String(row._type)}</td><td>{String(row.status || row.action || '—')}</td><td>{dateTime(Number(row.updated_at || row.created_at))}</td></tr>)}</tbody></table></div>
    </>}
  </section>;
}
