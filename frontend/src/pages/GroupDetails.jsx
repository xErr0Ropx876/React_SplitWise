import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { UserPlus, Plus, Trash2, Shield, Archive, Receipt } from 'lucide-react';
import {
  getGroupDetailsApi,
  removeGroupMemberApi,
  updateMemberRoleApi,
  archiveGroupApi,
  getGroupActivityApi,
} from '../services/groups.api';
import { getGroupExpensesApi, deleteExpenseApi } from '../services/expenses.api';
import { createSettlementApi } from '../services/settlements.api';
import { useAuth } from '../hooks/useAuth';
import { useSocket } from '../hooks/useSocket';
import InviteMemberModal from '../components/groups/InviteMemberModal';
import DebtSimplificationGraph from '../components/settlements/DebtSimplificationGraph';
import Loader from '../components/common/Loader';
import { formatINR } from '../utils/formatCurrency';
import { formatDate, formatRelativeTime } from '../utils/formatDate';

export default function GroupDetails() {
  const { groupId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [group, setGroup] = useState(null);
  const [expenses, setExpenses] = useState([]);
  const [activity, setActivity] = useState([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState('expenses');
  const [inviteOpen, setInviteOpen] = useState(false);

  const fetchAll = useCallback(async () => {
    try {
      const [grpRes, expRes, actRes] = await Promise.all([
        getGroupDetailsApi(groupId),
        getGroupExpensesApi(groupId, { limit: 50 }),
        getGroupActivityApi(groupId, { limit: 30 }),
      ]);
      setGroup(grpRes.data.group);
      setExpenses(expRes.data.expenses || []);
      setActivity(actRes.data.logs || []);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to load group');
    } finally {
      setLoading(false);
    }
  }, [groupId]);

  useEffect(() => {
    fetchAll();
  }, [fetchAll]);

  useSocket({
    'expense:created': fetchAll,
    'expense:updated': fetchAll,
    'expense:deleted': fetchAll,
    'settlement:created': fetchAll,
    'settlement:reversed': fetchAll,
    'group:member_added': fetchAll,
    'group:member_removed': fetchAll,
  });

  if (loading) return <Loader label="Loading group details..." />;
  if (!group) return <p className="text-center py-12 font-mono text-sm">Group not found.</p>;

  const myMembership = group.members.find((m) => String(m.userId._id) === String(user._id));
  const isAdmin = myMembership?.role === 'admin';

  const handleDeleteExpense = async (expenseId) => {
    if (!window.confirm('Are you sure you want to delete this expense?')) return;
    try {
      await deleteExpenseApi(expenseId);
      toast.success('Expense deleted');
      fetchAll();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not delete expense');
    }
  };

  const handleQuickSettle = async (transfer) => {
    if (
      !window.confirm(
        `Record settlement: ${transfer.fromName} pays ${transfer.toName} ${formatINR(
          transfer.amountPaise
        )}?`
      )
    ) {
      return;
    }
    try {
      await createSettlementApi({
        groupId,
        paidBy: transfer.from,
        paidTo: transfer.to,
        amountPaise: transfer.amountPaise,
        notes: 'Settled from simplified suggestion',
        idempotencyKey: `${groupId}-${transfer.from}-${transfer.to}-${Date.now()}`,
      });
      toast.success('Settlement recorded!');
      fetchAll();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to record settlement');
    }
  };

  const handleRemoveMember = async (targetUserId) => {
    if (!window.confirm('Remove this member from the group?')) return;
    try {
      await removeGroupMemberApi(groupId, targetUserId);
      toast.success('Member removed');
      fetchAll();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Cannot remove member');
    }
  };

  const handleToggleRole = async (targetUserId, currentRole) => {
    const nextRole = currentRole === 'admin' ? 'member' : 'admin';
    try {
      await updateMemberRoleApi(groupId, targetUserId, nextRole);
      toast.success(`Role updated to ${nextRole}`);
      fetchAll();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update role');
    }
  };

  const handleArchive = async () => {
    if (!window.confirm('Archive this group? It will be hidden from active groups.')) return;
    try {
      await archiveGroupApi(groupId);
      toast.success('Group archived');
      navigate('/groups');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to archive group');
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Card */}
      <div className="bg-butter dark:bg-[#2C2A26] border-2 border-ink dark:border-[#FFE49A] rounded-[4px] shadow-nb dark:shadow-[3px_3px_0px_#0D0C0B] p-6 flex flex-col md:flex-row md:items-center justify-between gap-4 text-ink dark:text-[#F5F0E6]">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="nb-badge bg-paper text-ink">{group.category}</span>
            <span className="font-mono text-xs uppercase dark:text-[#B7AFA1]">
              Created {formatDate(group.createdAt)} • {group.memberCount} members
            </span>
          </div>
          <h1 className="font-serif text-3xl font-bold mt-2 dark:text-[#F5F0E6]">{group.name}</h1>
          {group.description && <p className="text-sm mt-1 opacity-85 dark:text-[#E5DED1]">{group.description}</p>}
          <p className="font-mono text-xs uppercase font-bold mt-3">
            Total Group Spending:{' '}
            <span className="nb-badge bg-mint text-ink ml-1 tabular-nums">
              {formatINR(group.totalExpensePaise)}
            </span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link to={`/expenses/new?groupId=${groupId}`} className="nb-btn bg-coral text-ink">
            <Plus className="w-4 h-4" /> Add Expense
          </Link>
          {isAdmin && (
            <>
              <button
                type="button"
                onClick={() => setInviteOpen(true)}
                className="nb-btn bg-paper text-ink"
              >
                <UserPlus className="w-4 h-4" /> Invite
              </button>
              <button
                type="button"
                onClick={handleArchive}
                className="nb-btn bg-paper text-ink"
              >
                <Archive className="w-4 h-4" /> Archive
              </button>
            </>
          )}
        </div>
      </div>

      {/* Boxed Tabs */}
      <div className="flex gap-2 border-b-2 border-ink dark:border-[#777166] pb-3 overflow-x-auto">
        {['expenses', 'balances', 'members', 'activity'].map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setTab(t)}
            className={`px-4 py-2 rounded-[4px] border-2 border-ink dark:border-[#777166] font-mono text-xs font-bold uppercase tracking-wider transition-colors whitespace-nowrap ${
              tab === t
                ? 'bg-ink text-paper dark:bg-[#FFE49A] dark:text-ink shadow-nb-sm'
                : 'bg-paper dark:bg-[#2C2A26] text-ink dark:text-[#E5DED1] hover:bg-butter dark:hover:bg-[#403C35]'
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      {tab === 'expenses' && (
        <div className="nb-card divide-y-[1.5px] divide-ink/20 dark:divide-[#E5E0D5]/20">
          {expenses.length === 0 ? (
            <p className="p-8 text-center font-mono text-xs uppercase text-muted">
              No expenses in this group yet.
            </p>
          ) : (
            expenses.map((exp) => (
              <div key={exp._id} className="p-4 flex items-center justify-between gap-4">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-[4px] bg-peach border-[1.5px] border-ink text-ink flex items-center justify-center shrink-0">
                    <Receipt className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="font-bold text-sm truncate">{exp.title}</p>
                    <p className="font-mono text-[11px] text-muted uppercase">
                      Paid by {exp.paidBy?.name} • {exp.splitType} split •{' '}
                      {formatDate(exp.expenseDate)}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  <span className="font-mono font-bold text-sm tabular-nums">
                    {formatINR(exp.totalAmountPaise)}
                  </span>
                  {(isAdmin || String(exp.createdBy) === String(user._id)) && (
                    <button
                      type="button"
                      onClick={() => handleDeleteExpense(exp._id)}
                      className="p-1.5 rounded-[4px] border border-ink bg-paper text-ink hover:bg-coral"
                      title="Delete expense"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {tab === 'balances' && (
        <div className="space-y-6">
          <DebtSimplificationGraph
            balances={group.balances}
            simplifiedSettlements={group.simplifiedSettlements}
            onQuickSettle={handleQuickSettle}
          />

          <div className="nb-card p-5">
            <h3 className="font-serif text-xl font-bold mb-4">Member Net Balances</h3>
            <div className="space-y-2.5">
              {group.balances.map((b) => (
                <div
                  key={b.userId}
                  className="flex items-center justify-between p-3 rounded-[4px] border-[1.5px] border-ink bg-cream dark:bg-[#1B1A17]"
                >
                  <div>
                    <p className="font-bold text-sm">{b.name}</p>
                    <p className="font-mono text-[11px] text-muted uppercase tabular-nums">
                      Paid {formatINR(b.paidPaise)} • Share {formatINR(b.owedPaise)}
                    </p>
                  </div>
                  <span
                    className={`nb-badge tabular-nums ${
                      b.netBalancePaise > 0
                        ? 'bg-mint text-ink'
                        : b.netBalancePaise < 0
                        ? 'bg-coral text-ink'
                        : 'bg-paper text-ink'
                    }`}
                  >
                    {b.netBalancePaise > 0
                      ? `+${formatINR(b.netBalancePaise)}`
                      : formatINR(b.netBalancePaise)}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {tab === 'members' && (
        <div className="nb-card divide-y-[1.5px] divide-ink/20 dark:divide-[#E5E0D5]/20">
          {group.members.map((m) => (
            <div key={m.userId._id} className="p-4 flex items-center justify-between gap-4">
              <div>
                <p className="font-bold text-sm">{m.userId.name}</p>
                <p className="font-mono text-xs text-muted">{m.userId.email}</p>
              </div>
              <div className="flex items-center gap-2">
                <span
                  className={`nb-badge ${
                    m.role === 'admin' ? 'bg-butter text-ink' : 'bg-cream text-ink'
                  }`}
                >
                  {m.role}
                </span>
                {isAdmin && String(m.userId._id) !== String(user._id) && (
                  <>
                    <button
                      type="button"
                      onClick={() => handleToggleRole(m.userId._id, m.role)}
                      title="Toggle Admin Role"
                      className="p-1.5 rounded-[4px] border border-ink bg-paper text-ink hover:bg-lavender"
                    >
                      <Shield className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleRemoveMember(m.userId._id)}
                      title="Remove Member"
                      className="p-1.5 rounded-[4px] border border-ink bg-paper text-ink hover:bg-coral"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === 'activity' && (
        <div className="nb-card p-5 space-y-3">
          {activity.length === 0 ? (
            <p className="font-mono text-xs uppercase text-muted text-center py-6">
              No activity recorded yet.
            </p>
          ) : (
            activity.map((log) => (
              <div
                key={log._id}
                className="flex items-center justify-between text-sm py-2.5 border-b last:border-0 border-ink/20"
              >
                <span>
                  <strong>{log.actorId?.name}</strong> — {log.action.replace(/_/g, ' ').toLowerCase()}
                </span>
                <span className="font-mono text-xs text-muted uppercase">
                  {formatRelativeTime(log.createdAt)}
                </span>
              </div>
            ))
          )}
        </div>
      )}

      <InviteMemberModal
        isOpen={inviteOpen}
        onClose={() => setInviteOpen(false)}
        groupId={groupId}
        onAdded={fetchAll}
      />
    </div>
  );
}
