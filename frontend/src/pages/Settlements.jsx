import React, { useState, useEffect, useCallback } from 'react';
import toast from 'react-hot-toast';
import { ArrowLeftRight, RotateCcw } from 'lucide-react';
import { getGroupsApi, getGroupBalancesApi } from '../services/groups.api';
import {
  getSettlementsApi,
  createSettlementApi,
  reverseSettlementApi,
} from '../services/settlements.api';
import DebtSimplificationGraph from '../components/settlements/DebtSimplificationGraph';
import Loader from '../components/common/Loader';
import EmptyState from '../components/common/EmptyState';
import { formatINR, rupeesToPaise } from '../utils/formatCurrency';
import { formatDate } from '../utils/formatDate';

export default function Settlements() {
  const [groups, setGroups] = useState([]);
  const [selectedGroupId, setSelectedGroupId] = useState('');
  const [balances, setBalances] = useState([]);
  const [simplified, setSimplified] = useState([]);
  const [settlements, setSettlements] = useState([]);
  const [loading, setLoading] = useState(true);

  const [paidBy, setPaidBy] = useState('');
  const [paidTo, setPaidTo] = useState('');
  const [amountRupees, setAmountRupees] = useState('');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const loadGroupFinancials = useCallback(async (gid) => {
    if (!gid) return;
    try {
      const [balRes, setRes] = await Promise.all([
        getGroupBalancesApi(gid),
        getSettlementsApi({ groupId: gid, limit: 30 }),
      ]);
      setBalances(balRes.data.balances || []);
      setSimplified(balRes.data.simplifiedSettlements || []);
      setSettlements(setRes.data.settlements || []);

      const firstSuggestion = balRes.data.simplifiedSettlements?.[0];
      if (firstSuggestion) {
        setPaidBy(firstSuggestion.from);
        setPaidTo(firstSuggestion.to);
        setAmountRupees((firstSuggestion.amountPaise / 100).toFixed(2));
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to load settlements');
    }
  }, []);

  useEffect(() => {
    getGroupsApi()
      .then((res) => {
        const list = res.data.groups || [];
        setGroups(list);
        if (list.length > 0) {
          setSelectedGroupId(list[0]._id);
          return loadGroupFinancials(list[0]._id);
        }
        return null;
      })
      .finally(() => setLoading(false));
  }, [loadGroupFinancials]);

  const handleGroupChange = (gid) => {
    setSelectedGroupId(gid);
    loadGroupFinancials(gid);
  };

  const handleRecordSettlement = async (e) => {
    e.preventDefault();
    const amountPaise = rupeesToPaise(amountRupees);
    if (amountPaise <= 0) return toast.error('Amount must be greater than zero');
    setSubmitting(true);
    try {
      await createSettlementApi({
        groupId: selectedGroupId,
        paidBy,
        paidTo,
        amountPaise,
        notes,
        idempotencyKey: `${selectedGroupId}-${paidBy}-${paidTo}-${amountPaise}-${Date.now()}`,
      });
      toast.success('Settlement recorded!');
      setNotes('');
      await loadGroupFinancials(selectedGroupId);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to record settlement');
    } finally {
      setSubmitting(false);
    }
  };

  const handleQuickSettle = (transfer) => {
    setPaidBy(transfer.from);
    setPaidTo(transfer.to);
    setAmountRupees((transfer.amountPaise / 100).toFixed(2));
    toast('Filled settlement form from simplified suggestion');
  };

  const handleReverse = async (id) => {
    const reason = window.prompt('Reason for reversing this settlement:');
    if (reason === null) return;
    try {
      await reverseSettlementApi(id, reason || 'Reversed by user');
      toast.success('Settlement reversed');
      await loadGroupFinancials(selectedGroupId);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to reverse settlement');
    }
  };

  if (loading) return <Loader label="Loading settlements..." />;

  if (groups.length === 0) {
    return (
      <EmptyState
        icon={ArrowLeftRight}
        title="No groups available"
        description="Join or create a group to track and record settlements."
      />
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <span className="nb-badge bg-mint text-ink mb-2">BALANCES &amp; LEDGER</span>
          <h1 className="font-serif text-3xl sm:text-4xl font-bold">
            Clear the tab. Keep the memories.
          </h1>
          <p className="text-sm text-muted mt-1">
            Record completed offline or UPI payments to keep group ledgers accurate (no direct bank transfer).
          </p>
        </div>
        <select
          value={selectedGroupId}
          onChange={(e) => handleGroupChange(e.target.value)}
          className="nb-input sm:w-64 font-mono text-xs font-bold uppercase"
        >
          {groups.map((g) => (
            <option key={g._id} value={g._id}>
              {g.name}
            </option>
          ))}
        </select>
      </div>

      {/* Living Debt Simplification Graph */}
      <DebtSimplificationGraph
        balances={balances}
        simplifiedSettlements={simplified}
        onQuickSettle={handleQuickSettle}
      />

      {/* Record Settlement Form */}
      <div className="nb-card p-6">
        <h2 className="font-serif text-xl font-bold mb-4">Record a Payment</h2>
        <form onSubmit={handleRecordSettlement} className="grid grid-cols-1 md:grid-cols-4 gap-4 items-end">
          <div>
            <label className="block font-mono text-[11px] font-bold uppercase mb-1">
              Paid By (Debtor)
            </label>
            <select
              value={paidBy}
              onChange={(e) => setPaidBy(e.target.value)}
              required
              className="nb-input"
            >
              <option value="">Select member</option>
              {balances.map((b) => (
                <option key={b.userId} value={b.userId}>
                  {b.name} ({formatINR(b.netBalancePaise)})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block font-mono text-[11px] font-bold uppercase mb-1">
              Paid To (Creditor)
            </label>
            <select
              value={paidTo}
              onChange={(e) => setPaidTo(e.target.value)}
              required
              className="nb-input"
            >
              <option value="">Select member</option>
              {balances.map((b) => (
                <option key={b.userId} value={b.userId}>
                  {b.name} ({formatINR(b.netBalancePaise)})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block font-mono text-[11px] font-bold uppercase mb-1">
              Amount (₹)
            </label>
            <input
              type="number"
              step="0.01"
              min="0.01"
              required
              value={amountRupees}
              onChange={(e) => setAmountRupees(e.target.value)}
              className="nb-input tabular-nums"
            />
          </div>
          <div>
            <button type="submit" disabled={submitting} className="nb-btn w-full bg-mint text-ink py-2.5">
              {submitting ? 'Recording...' : 'Record Settlement'}
            </button>
          </div>
          <div className="md:col-span-4">
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Optional notes (e.g., Settled via UPI / cash)"
              className="nb-input"
            />
          </div>
        </form>
      </div>

      {/* Settlement History */}
      <div className="nb-card p-6">
        <h2 className="font-serif text-xl font-bold mb-4">Settlement History</h2>
        {settlements.length === 0 ? (
          <p className="font-mono text-xs uppercase text-muted text-center py-6">
            No settlements recorded yet.
          </p>
        ) : (
          <div className="divide-y-[1.5px] divide-ink/20 dark:divide-[#E5E0D5]/20">
            {settlements.map((st) => (
              <div key={st._id} className="py-3.5 flex items-center justify-between gap-4">
                <div>
                  <p className="text-sm font-bold">
                    {st.paidBy?.name} → {st.paidTo?.name}
                    {st.status === 'reversed' ? (
                      <span className="nb-badge bg-coral text-ink ml-2">Reversed</span>
                    ) : (
                      <span className="nb-badge bg-mint text-ink ml-2">Completed</span>
                    )}
                  </p>
                  <p className="font-mono text-[11px] text-muted uppercase mt-0.5">
                    {formatDate(st.settlementDate)} {st.notes ? `• ${st.notes}` : ''}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="font-mono font-bold text-sm tabular-nums">
                    {formatINR(st.amountPaise)}
                  </span>
                  {st.status === 'completed' && (
                    <button
                      type="button"
                      onClick={() => handleReverse(st._id)}
                      title="Reverse settlement"
                      className="p-1.5 rounded-[4px] border border-ink bg-paper text-ink hover:bg-coral"
                    >
                      <RotateCcw className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
