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
      <div className="saluve-card rounded-3xl p-10 text-center">
        <div className="w-14 h-14 rounded-2xl bg-red-50 text-red-600 flex items-center justify-center mx-auto mb-3">
          <Shield className="w-7 h-7" />
        </div>
        <h2 className="font-display text-xl font-bold text-[#152836]">Área restrita</h2>
        <p className="text-sm text-[#506575] mt-1">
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
                className="saluve-btn-tactile inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white text-[#173D66] text-sm font-bold whitespace-nowrap"
              >
                <Download className="w-4 h-4" />
                Backup JSON
              </button>
            )}
            <button
              onClick={loadData}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/20 hover:bg-white/30 text-white text-sm font-semibold backdrop-blur-sm whitespace-nowrap"
            >
              <RefreshCw className="w-4 h-4" />
              Atualizar
            </button>
          </div>
        }
      />

      {/* Bold Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="rounded-3xl bg-gradient-to-br from-[#C4550E] to-[#F48B3B] p-5 text-white shadow-[0_5px_0_rgba(21,40,54,0.09)]">
          <p className="text-xs font-semibold text-white/85">Pendentes</p>
          <p className="font-display text-3xl font-bold tabular-nums mt-1">{counts.pending}</p>
        </div>
        <div className="rounded-3xl bg-gradient-to-br from-[#16794E] to-[#34B171] p-5 text-white shadow-[0_5px_0_rgba(21,40,54,0.09)]">
          <p className="text-xs font-semibold text-white/85">Aprovados</p>
          <p className="font-display text-3xl font-bold tabular-nums mt-1">{counts.approved}</p>
        </div>
        <div className="rounded-3xl bg-gradient-to-br from-[#173D66] to-[#2770B5] p-5 text-white shadow-[0_5px_0_rgba(21,40,54,0.09)]">
          <p className="text-xs font-semibold text-white/85">Suspensos</p>
          <p className="font-display text-3xl font-bold tabular-nums mt-1">{counts.suspended}</p>
        </div>
        <div className="rounded-3xl bg-gradient-to-br from-[#526A7B] to-[#748B9B] p-5 text-white shadow-[0_5px_0_rgba(21,40,54,0.09)]">
          <p className="text-xs font-semibold text-white/85">Recusados</p>
          <p className="font-display text-3xl font-bold tabular-nums mt-1">{counts.rejected}</p>
        </div>
      </div>

      {feedback && (
        <div className="px-4 py-3 rounded-2xl bg-[#EFFAF4] border border-[#CBEAD9] text-sm font-medium text-[#16794E]">
          {feedback}
        </div>
      )}

      {/* Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex items-center gap-1 p-1.5 bg-[#E3EDF5] rounded-2xl">
          <button
            onClick={() => setTab('users')}
            className={`px-4 py-2 text-xs font-semibold rounded-xl transition-all whitespace-nowrap ${
              tab === 'users'
                ? 'bg-white text-[#173D66] shadow-sm'
                : 'text-[#506575] hover:text-[#152836]'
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
            className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-xl transition-all whitespace-nowrap ${
              tab === 'global'
                ? 'bg-white text-[#173D66] shadow-sm'
                : 'text-[#506575] hover:text-[#152836]'
            }`}
          >
            <Users className="w-3.5 h-3.5" />
            Carteira global ({globalPatients.length})
          </button>
          <button
            onClick={() => setTab('audit')}
            className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-xl transition-all whitespace-nowrap ${
              tab === 'audit'
                ? 'bg-white text-[#173D66] shadow-sm'
                : 'text-[#506575] hover:text-[#152836]'
            }`}
          >
            <History className="w-3.5 h-3.5" />
            Auditoria ({logs.length})
          </button>
        </div>

        {tab === 'users' && (
          <div className="flex flex-wrap items-center gap-1 p-1 bg-[#E3EDF5] rounded-2xl">
            {(['all', 'pending', 'approved', 'suspended', 'rejected'] as const).map((st) => (
              <button
                key={st}
                onClick={() => setFilter(st)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-xl transition-all whitespace-nowrap ${
                  filter === st
                    ? 'bg-white text-[#173D66] shadow-sm'
                    : 'text-[#506575] hover:text-[#152836]'
                }`}
              >
                {st === 'all' ? 'Todos' : STATUS_LABELS[st]}
              </button>
            ))}
          </div>
        )}
      </div>

      {loading ? (
        <div className="saluve-card rounded-3xl p-8 text-sm text-[#506575]">
          Carregando registros administrativos…
        </div>
      ) : tab === 'users' ? (
        <div className="saluve-card rounded-3xl overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[760px]">
            <thead>
              <tr className="border-b border-[#DCE8F2] bg-[#F4F9FD] text-xs font-bold text-[#173D66]">
                <th className="py-3.5 px-5">Profissional</th>
                <th className="py-3.5 px-4">Solicitação</th>
                <th className="py-3.5 px-4">Aprovação</th>
                <th className="py-3.5 px-4">Último acesso</th>
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-5 text-right">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E9F1F7] text-sm">
              {visibleUsers.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-10 px-5 text-center text-[#506575]">
                    Nenhuma conta encontrada para este filtro.
                  </td>
                </tr>
              ) : (
                visibleUsers.map((u) => {
                  const protectedAdmin = isMainAdminEmail(u.email);
                  const isBusy = busyUid === u.uid;
                  return (
                    <tr key={u.uid} className="hover:bg-[#F7FBFF] transition-colors">
                      <td className="py-3.5 px-5">
                        <p className="font-semibold text-[#152836]">
                          {u.displayName}
                          {protectedAdmin && (
                            <span className="ml-2 text-xs font-medium text-[#0B74B8]">
                              · Admin principal
                            </span>
                          )}
                        </p>
                        <p className="text-xs text-[#506575]">
                          {u.email}
                          {u.specialty ? ` · ${u.specialty}` : ''}
                        </p>
                      </td>
                      <td className="py-3.5 px-4 text-xs text-[#506575] font-mono tabular-nums whitespace-nowrap">
                        {formatTs(u.requestedAt)}
                      </td>
                      <td className="py-3.5 px-4 text-xs text-[#506575] font-mono tabular-nums whitespace-nowrap">
                        {formatTs(u.approvedAt)}
                      </td>
                      <td className="py-3.5 px-4 text-xs text-[#506575] font-mono tabular-nums whitespace-nowrap">
                        {formatTs(u.lastAccessAt)}
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap text-xs font-bold">
                        <span
                          className={
                            u.status === 'approved'
                              ? 'text-[#1F8A5B]'
                              : u.status === 'pending'
                                ? 'text-[#C4550E]'
                                : u.status === 'rejected'
                                  ? 'text-red-700'
                                  : 'text-[#506575]'
                          }
                        >
                          {STATUS_LABELS[u.status]}
                        </span>
                      </td>
                      <td className="py-3.5 px-5 text-right whitespace-nowrap">
                        {protectedAdmin ? (
                          <span className="text-xs text-[#506575]">Conta protegida</span>
                        ) : (
                          <div className="inline-flex items-center gap-1.5">
                            {u.status !== 'approved' && (
                              <button
                                disabled={isBusy}
                                onClick={() => handleStatusChange(u, 'approved')}
                                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#1F8A5B] text-white text-xs font-bold hover:bg-[#16794E] disabled:opacity-50"
                              >
                                <Check className="w-3.5 h-3.5" />
                                {u.status === 'suspended' ? 'Reativar' : 'Aprovar'}
                              </button>
                            )}
                            {u.status === 'pending' && (
                              <button
                                disabled={isBusy}
                                onClick={() => handleStatusChange(u, 'rejected')}
                                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-red-200 text-red-700 text-xs font-bold hover:bg-red-50 disabled:opacity-50"
                              >
                                <X className="w-3.5 h-3.5" />
                                Recusar
                              </button>
                            )}
                            {u.status === 'approved' && (
                              <button
                                disabled={isBusy}
                                onClick={() => handleStatusChange(u, 'suspended')}
                                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-[#DCE8F2] text-[#506575] text-xs font-semibold hover:bg-[#F3F8FC] disabled:opacity-50"
                              >
                                <Ban className="w-3.5 h-3.5" />
                                Suspender
                              </button>
                            )}
                            {u.status === 'rejected' && (
                              <button
                                disabled={isBusy}
                                onClick={() => handleStatusChange(u, 'pending')}
                                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-[#DCE8F2] text-[#506575] text-xs font-semibold hover:bg-[#F3F8FC] disabled:opacity-50"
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
        <div className="saluve-card rounded-3xl overflow-x-auto">
          <p className="px-5 py-3.5 text-xs font-medium text-[#173D66] bg-[#EFF7FD] border-b border-[#CFE3F4]">
            Acesso global controlado (LGPD): toda abertura desta carteira é registrada na trilha de
            auditoria.
          </p>
          {globalPatients.length === 0 ? (
            <p className="p-8 text-center text-sm text-[#506575]">
              Nenhum paciente cadastrado no ecossistema até o momento.
            </p>
          ) : (
            <table className="w-full text-left border-collapse min-w-[680px]">
              <thead>
                <tr className="border-b border-[#DCE8F2] text-xs font-bold text-[#173D66]">
                  <th className="py-3 px-5">Paciente</th>
                  <th className="py-3 px-4">Profissional</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-5 text-right">Ação</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E9F1F7] text-sm">
                {globalPatients.map((p) => {
                  const ownerProfile = users.find((u) => u.uid === p.ownerId);
                  return (
                    <tr key={p.id} className="hover:bg-[#F7FBFF]">
                      <td className="py-3 px-5 font-semibold text-[#152836]">{p.name}</td>
                      <td className="py-3 px-4 text-xs text-[#506575]">
                        {ownerProfile?.displayName || ownerProfile?.email || p.ownerId}
                      </td>
                      <td className="py-3 px-4 text-xs text-[#506575] capitalize">{p.status}</td>
                      <td className="py-3 px-5 text-right">
                        {onOpenPatient && (
                          <button
                            onClick={() => onOpenPatient(p.id)}
                            className="text-xs font-bold text-[#0B74B8] hover:underline"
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
        <div className="saluve-card rounded-3xl divide-y divide-[#E9F1F7] overflow-hidden">
          {logs.length === 0 ? (
            <p className="p-8 text-center text-sm text-[#506575]">
              Nenhum evento administrativo registrado até o momento.
            </p>
          ) : (
            logs.map((l) => (
              <div
                key={l.id}
                className="p-4 sm:px-6 flex flex-col sm:flex-row sm:items-center justify-between gap-2 hover:bg-[#F7FBFF]"
              >
                <div>
                  <p className="text-sm font-semibold text-[#152836]">
                    {l.action} ·{' '}
                    <span className="text-[#506575] font-normal">
                      {l.targetType} / {l.targetId}
                    </span>
                  </p>
                  <p className="text-xs text-[#506575] mt-0.5">
                    {l.actorEmail}
                    {l.details ? ` · ${l.details}` : ''}
                  </p>
                </div>
                <span className="text-xs text-[#506575] font-mono tabular-nums whitespace-nowrap">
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
