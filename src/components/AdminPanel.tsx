import { useCallback, useEffect, useState } from 'react';
import {
  Ban,
  Check,
  Download,
  History,
  RefreshCw,
  RotateCcw,
  Shield,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import {
  listAllUsers,
  listAuditLogs,
  logAdminAction,
  updateUserApprovalStatus,
} from '../lib/firestoreService';
import { isMainAdminEmail } from '../lib/firebase';
import { ModuleHeader } from './ModuleHeader';
import type { AuditLog, Patient, UserProfile } from '../types/saluve';

function formatTs(ts?: { toDate: () => Date } | null): string {
  if (!ts) return '—';
  try {
    return ts.toDate().toLocaleString('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return '—';
  }
}

const STATUS_LABELS: Record<UserProfile['status'], string> = {
  pending: 'Pendente',
  approved: 'Aprovado',
  rejected: 'Recusado',
  suspended: 'Suspenso',
};

export function AdminPanel({
  globalPatients = [],
  onExportBackup,
  onOpenPatient,
}: {
  globalPatients?: Patient[];
  onExportBackup?: () => void;
  onOpenPatient?: (patientId: string) => void;
}) {
  const { firebaseUser, isAdmin } = useAuth();
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [tab, setTab] = useState<'users' | 'global' | 'audit'>('users');
  const [filter, setFilter] = useState<'all' | UserProfile['status']>('all');
  const [loading, setLoading] = useState(true);
  const [busyUid, setBusyUid] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    if (!isAdmin) return;
    setLoading(true);
    try {
      const [u, l] = await Promise.all([listAllUsers(), listAuditLogs()]);
      setUsers(u.sort((a, b) => (b.requestedAt?.toMillis() || 0) - (a.requestedAt?.toMillis() || 0)));
      setLogs(l);
    } finally {
      setLoading(false);
    }
  }, [isAdmin]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  if (!isAdmin) {
    return (
      <div className="bg-white border border-[#E2E8F0] rounded-2xl p-10 text-center shadow-xs">
        <div className="w-14 h-14 rounded-2xl bg-red-50 border border-red-200 text-red-700 flex items-center justify-center mx-auto mb-3">
          <Shield className="w-7 h-7" />
        </div>
        <h2 className="font-display text-xl font-bold text-[#0F172A]">Área restrita</h2>
        <p className="text-sm text-[#475569] mt-1">
          Apenas o administrador principal pode gerenciar aprovações e auditoria.
        </p>
      </div>
    );
  }

  const handleStatusChange = async (target: UserProfile, status: UserProfile['status']) => {
    if (!firebaseUser) return;
    if (isMainAdminEmail(target.email) && status !== 'approved') {
      setFeedback('A conta do administrador principal é protegida contra bloqueio.');
      return;
    }
    setBusyUid(target.uid);
    setFeedback(null);
    try {
      await updateUserApprovalStatus(
        target.uid,
        status,
        { uid: firebaseUser.uid, email: firebaseUser.email || '' },
        `Alterado por admin para ${STATUS_LABELS[status]}`
      );
      setFeedback(`Status de ${target.displayName} atualizado para ${STATUS_LABELS[status]}.`);
      await loadData();
    } finally {
      setBusyUid(null);
    }
  };

  const counts = {
    pending: users.filter((u) => u.status === 'pending').length,
    approved: users.filter((u) => u.status === 'approved').length,
    suspended: users.filter((u) => u.status === 'suspended').length,
    rejected: users.filter((u) => u.status === 'rejected').length,
  };

  const visibleUsers = filter === 'all' ? users : users.filter((u) => u.status === filter);

  return (
    <div className="module-workspace module-workspace--admin space-y-6 animate-soft-pop">
      <ModuleHeader
        theme="navy"
        icon={Shield}
        eyebrow="Governança e LGPD"
        title="Administração e controle de acesso"
        description="Aprovação manual de profissionais, carteira global controlada com registro em trilha de auditoria e backup integral."
        actions={
          <div className="flex flex-wrap gap-2">
            {onExportBackup && (
              <button
                onClick={async () => {
                  if (firebaseUser) {
                    await logAdminAction(
                      { uid: firebaseUser.uid, email: firebaseUser.email || '' },
                      'GLOBAL_BACKUP_EXPORT',
                      'system',
                      'all_collections',
                      'Backup JSON exportado pelo administrador principal'
                    );
                  }
                  onExportBackup();
                  await loadData();
                }}
                className="saluve-btn-tactile min-h-[44px] inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#0F172A] hover:bg-[#1E293B] text-white text-sm font-semibold whitespace-nowrap"
              >
                <Download className="w-4 h-4" />
                Backup JSON
              </button>
            )}
            <button
              onClick={loadData}
              className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-[#CBD5E1] bg-white hover:bg-[#F8FAFC] text-[#334155] text-sm font-semibold whitespace-nowrap"
            >
              <RefreshCw className="w-4 h-4" />
              Atualizar
            </button>
          </div>
        }
      />

      {/* Crisp Daylight Governance Status Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        {[
          { label: 'Pendentes', value: counts.pending, dot: 'bg-[#C95B12]', text: 'text-[#C95B12]' },
          { label: 'Aprovados', value: counts.approved, dot: 'bg-[#158055]', text: 'text-[#158055]' },
          { label: 'Suspensos', value: counts.suspended, dot: 'bg-[#0B74B8]', text: 'text-[#0B74B8]' },
          { label: 'Recusados', value: counts.rejected, dot: 'bg-[#64748B]', text: 'text-[#475569]' },
        ].map((item) => (
          <div
            key={item.label}
            className="bg-white border border-[#E2E8F0] rounded-2xl p-5 shadow-xs"
          >
            <div className="flex items-center gap-2">
              <span className={`w-2 h-2 rounded-full ${item.dot}`} />
              <p className="text-xs font-semibold text-[#475569]">{item.label}</p>
            </div>
            <p className={`font-editorial text-3xl font-bold tabular-nums mt-2 ${item.text}`}>
              {item.value}
            </p>
          </div>
        ))}
      </div>

      {feedback && (
        <div className="px-4 py-3 rounded-xl bg-[#ECFDF5] border border-[#BBF7D0] text-sm font-medium text-[#158055]">
          {feedback}
        </div>
      )}

      {/* Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex items-center gap-1 p-1 bg-[#F1F5F9] border border-[#E2E8F0] rounded-2xl">
          <button
            onClick={() => setTab('users')}
            className={`min-h-[40px] px-4 py-2 text-xs font-semibold rounded-xl transition-all whitespace-nowrap ${
              tab === 'users'
                ? 'bg-white text-[#0F172A] shadow-xs'
                : 'text-[#475569] hover:text-[#0F172A]'
            }`}
          >
            Contas ({users.length})
          </button>
          <button
            onClick={async () => {
              setTab('global');
              if (firebaseUser) {
                await logAdminAction(
                  { uid: firebaseUser.uid, email: firebaseUser.email || '' },
                  'GLOBAL_PATIENTS_VIEW',
                  'patients',
                  'global_portfolio',
                  `Consulta global auditada (${globalPatients.length} pacientes)`
                );
              }
            }}
            className={`min-h-[40px] inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-xl transition-all whitespace-nowrap ${
              tab === 'global'
                ? 'bg-white text-[#0F172A] shadow-xs'
                : 'text-[#475569] hover:text-[#0F172A]'
            }`}
          >
            <Users className="w-3.5 h-3.5" />
            Carteira global ({globalPatients.length})
          </button>
          <button
            onClick={() => setTab('audit')}
            className={`min-h-[40px] inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-xl transition-all whitespace-nowrap ${
              tab === 'audit'
                ? 'bg-white text-[#0F172A] shadow-xs'
                : 'text-[#475569] hover:text-[#0F172A]'
            }`}
          >
            <History className="w-3.5 h-3.5" />
            Auditoria ({logs.length})
          </button>
        </div>

        {tab === 'users' && (
          <div className="flex flex-wrap items-center gap-1 p-1 bg-[#F1F5F9] border border-[#E2E8F0] rounded-2xl">
            {(['all', 'pending', 'approved', 'suspended', 'rejected'] as const).map((st) => (
              <button
                key={st}
                onClick={() => setFilter(st)}
                className={`min-h-[40px] px-3 py-1.5 text-xs font-semibold rounded-xl transition-all whitespace-nowrap ${
                  filter === st
                    ? 'bg-white text-[#0F172A] shadow-xs'
                    : 'text-[#475569] hover:text-[#0F172A]'
                }`}
              >
                {st === 'all' ? 'Todos' : STATUS_LABELS[st]}
              </button>
            ))}
          </div>
        )}
      </div>

      {loading ? (
        <div className="bg-white border border-[#E2E8F0] rounded-2xl p-8 text-sm text-[#475569] shadow-xs">
          Carregando registros administrativos…
        </div>
      ) : tab === 'users' ? (
        <div className="bg-white border border-[#E2E8F0] rounded-2xl overflow-x-auto shadow-xs">
          <table className="w-full text-left border-collapse min-w-[760px]">
            <thead>
              <tr className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-xs font-semibold text-[#334155]">
                <th className="py-3.5 px-5">Profissional</th>
                <th className="py-3.5 px-4">Solicitação</th>
                <th className="py-3.5 px-4">Aprovação</th>
                <th className="py-3.5 px-4">Último acesso</th>
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-5 text-right">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F1F5F9] text-sm">
              {visibleUsers.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-10 px-5 text-center text-[#64748B]">
                    Nenhuma conta encontrada para este filtro.
                  </td>
                </tr>
              ) : (
                visibleUsers.map((u) => {
                  const protectedAdmin = isMainAdminEmail(u.email);
                  const isBusy = busyUid === u.uid;
                  return (
                    <tr key={u.uid} className="hover:bg-[#F8FAFC] transition-colors">
                      <td className="py-3.5 px-5">
                        <p className="font-semibold text-[#0F172A]">
                          {u.displayName}
                          {protectedAdmin && (
                            <span className="ml-2 text-xs font-medium text-[#0B74B8]">
                              · Admin principal
                            </span>
                          )}
                        </p>
                        <p className="text-xs text-[#64748B]">
                          {u.email}
                          {u.specialty ? ` · ${u.specialty}` : ''}
                        </p>
                      </td>
                      <td className="py-3.5 px-4 text-xs text-[#64748B] font-mono tabular-nums whitespace-nowrap">
                        {formatTs(u.requestedAt)}
                      </td>
                      <td className="py-3.5 px-4 text-xs text-[#64748B] font-mono tabular-nums whitespace-nowrap">
                        {formatTs(u.approvedAt)}
                      </td>
                      <td className="py-3.5 px-4 text-xs text-[#64748B] font-mono tabular-nums whitespace-nowrap">
                        {formatTs(u.lastAccessAt)}
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap text-xs font-bold">
                        <span
                          className={
                            u.status === 'approved'
                              ? 'text-[#158055]'
                              : u.status === 'pending'
                                ? 'text-[#C95B12]'
                                : u.status === 'rejected'
                                  ? 'text-red-700'
                                  : 'text-[#475569]'
                          }
                        >
                          {STATUS_LABELS[u.status]}
                        </span>
                      </td>
                      <td className="py-3.5 px-5 text-right whitespace-nowrap">
                        {protectedAdmin ? (
                          <span className="text-xs text-[#64748B]">Conta protegida</span>
                        ) : (
                          <div className="inline-flex items-center gap-1.5">
                            {u.status !== 'approved' && (
                              <button
                                disabled={isBusy}
                                onClick={() => handleStatusChange(u, 'approved')}
                                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#158055] text-white text-xs font-semibold hover:bg-[#116845] disabled:opacity-50"
                              >
                                <Check className="w-3.5 h-3.5" />
                                {u.status === 'suspended' ? 'Reativar' : 'Aprovar'}
                              </button>
                            )}
                            {u.status === 'pending' && (
                              <button
                                disabled={isBusy}
                                onClick={() => handleStatusChange(u, 'rejected')}
                                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-red-200 text-red-700 text-xs font-semibold hover:bg-red-50 disabled:opacity-50"
                              >
                                <X className="w-3.5 h-3.5" />
                                Recusar
                              </button>
                            )}
                            {u.status === 'approved' && (
                              <button
                                disabled={isBusy}
                                onClick={() => handleStatusChange(u, 'suspended')}
                                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-[#CBD5E1] text-[#334155] text-xs font-semibold hover:bg-[#F8FAFC] disabled:opacity-50"
                              >
                                <Ban className="w-3.5 h-3.5" />
                                Suspender
                              </button>
                            )}
                            {u.status === 'rejected' && (
                              <button
                                disabled={isBusy}
                                onClick={() => handleStatusChange(u, 'pending')}
                                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-[#CBD5E1] text-[#334155] text-xs font-semibold hover:bg-[#F8FAFC] disabled:opacity-50"
                              >
                                <RotateCcw className="w-3.5 h-3.5" />
                                Revisar
                              </button>
                            )}
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      ) : tab === 'global' ? (
        <div className="bg-white border border-[#E2E8F0] rounded-2xl overflow-x-auto shadow-xs">
          <p className="px-5 py-3.5 text-xs font-medium text-[#334155] bg-[#F8FAFC] border-b border-[#E2E8F0]">
            Acesso global controlado (LGPD): toda abertura desta carteira é registrada na trilha de
            auditoria.
          </p>
          {globalPatients.length === 0 ? (
            <p className="p-8 text-center text-sm text-[#475569]">
              Nenhum paciente cadastrado no ecossistema até o momento.
            </p>
          ) : (
            <table className="w-full text-left border-collapse min-w-[680px]">
              <thead>
                <tr className="border-b border-[#E2E8F0] text-xs font-semibold text-[#334155]">
                  <th className="py-3 px-5">Paciente</th>
                  <th className="py-3 px-4">Profissional</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-5 text-right">Ação</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1F5F9] text-sm">
                {globalPatients.map((p) => {
                  const ownerProfile = users.find((u) => u.uid === p.ownerId);
                  return (
                    <tr key={p.id} className="hover:bg-[#F8FAFC]">
                      <td className="py-3 px-5 font-semibold text-[#0F172A]">{p.name}</td>
                      <td className="py-3 px-4 text-xs text-[#64748B]">
                        {ownerProfile?.displayName || ownerProfile?.email || p.ownerId}
                      </td>
                      <td className="py-3 px-4 text-xs text-[#64748B] capitalize">{p.status}</td>
                      <td className="py-3 px-5 text-right">
                        {onOpenPatient && (
                          <button
                            onClick={() => onOpenPatient(p.id)}
                            className="text-xs font-semibold text-[#0B74B8] hover:underline"
                          >
                            Abrir prontuário
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      ) : (
        <div className="bg-white border border-[#E2E8F0] rounded-2xl divide-y divide-[#F1F5F9] overflow-hidden shadow-xs">
          {logs.length === 0 ? (
            <p className="p-8 text-center text-sm text-[#475569]">
              Nenhum evento administrativo registrado até o momento.
            </p>
          ) : (
            logs.map((l) => (
              <div
                key={l.id}
                className="p-4 sm:px-6 flex flex-col sm:flex-row sm:items-center justify-between gap-2 hover:bg-[#F8FAFC]"
              >
                <div>
                  <p className="text-sm font-semibold text-[#0F172A]">
                    {l.action} ·{' '}
                    <span className="text-[#64748B] font-normal">
                      {l.targetType} / {l.targetId}
                    </span>
                  </p>
                  <p className="text-xs text-[#64748B] mt-0.5">
                    {l.actorEmail}
                    {l.details ? ` · ${l.details}` : ''}
                  </p>
                </div>
                <span className="text-xs text-[#64748B] font-mono tabular-nums whitespace-nowrap">
                  {formatTs(l.createdAt)}
                </span>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
