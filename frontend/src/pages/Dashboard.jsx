import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { Plus, ArrowRight } from 'lucide-react';
import { getDashboardAnalyticsApi } from '../services/analytics.api';
import { useSocket } from '../hooks/useSocket';
import SummaryCards from '../components/dashboard/SummaryCards';
import ExpenseChart from '../components/dashboard/ExpenseChart';
import RecentTransactions from '../components/dashboard/RecentTransactions';
import RecentActivity from '../components/dashboard/RecentActivity';
import Loader from '../components/common/Loader';
import { formatINR } from '../utils/formatCurrency';

export default function Dashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchDashboard = useCallback(async () => {
    try {
      setError('');
      const res = await getDashboardAnalyticsApi();
      setData(res.data);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load dashboard data');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDashboard();
  }, [fetchDashboard]);

  useSocket({
    'expense:created': fetchDashboard,
    'expense:updated': fetchDashboard,
    'expense:deleted': fetchDashboard,
    'settlement:created': fetchDashboard,
    'settlement:reversed': fetchDashboard,
  });

  if (loading) return <Loader label="Loading your financial dashboard..." />;

  if (error) {
    return (
      <div className="nb-card bg-coral p-6 text-ink">
        <p className="font-bold">{error}</p>
        <button type="button" onClick={fetchDashboard} className="nb-btn bg-paper text-ink mt-3">
          Retry
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Live Ticker Bar */}
      <div className="bg-mint dark:bg-[#25352B] border-2 border-ink dark:border-[#A9EBC2] rounded-[4px] shadow-nb-sm dark:shadow-[2px_2px_0px_#0D0C0B] px-4 py-2 flex items-center justify-between gap-3 text-ink dark:text-[#E5DED1]">
        <div className="flex items-center gap-2 min-w-0">
          <span className="w-2.5 h-2.5 rounded-full bg-coral border border-ink animate-nb-dot shrink-0" />
          <p className="font-mono text-[11px] font-bold uppercase truncate">
            {data?.recentTransactions?.[0]
              ? `LATEST • ${data.recentTransactions[0].paidBy?.name || 'Member'} paid ${formatINR(
                  data.recentTransactions[0].totalAmountPaise
                )} for "${data.recentTransactions[0].title}"`
              : 'LIVE LEDGER READY • ADD YOUR FIRST SHARED EXPENSE'}
          </p>
        </div>
        <span className="font-mono text-[10px] font-bold uppercase hidden sm:inline dark:text-[#A9EBC2]">
          INR ₹
        </span>
      </div>

      {/* Editorial Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <span className="nb-badge bg-butter text-ink mb-2">OVERVIEW</span>
          <h1 className="font-serif text-3xl sm:text-4xl font-bold leading-tight">
            Your money, minus the awkward conversations.
          </h1>
          <p className="text-sm text-muted mt-1">
            Your shared expenses and group balances at a glance.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link to="/expenses/new" className="nb-btn bg-coral text-ink">
            <Plus className="w-4 h-4" /> Quick Add Expense
          </Link>
          <Link to="/settlements" className="nb-btn bg-mint text-ink">
            Settle Up
          </Link>
        </div>
      </div>

      <SummaryCards summary={data?.summary} />

      {/* Pending Settlements Banner */}
      {data?.pendingSettlements?.length > 0 && (
        <div className="bg-lavender dark:bg-[#2C2A26] border-2 border-ink dark:border-[#CDBBFF] rounded-[4px] shadow-nb dark:shadow-[3px_3px_0px_#0D0C0B] p-5">
          <div className="flex items-center justify-between mb-3 pb-2 border-b-2 border-ink dark:border-[#49453E]">
            <h3 className="font-serif text-xl font-bold dark:text-[#F5F0E6]">Suggested Settlements</h3>
            <Link
              to="/settlements"
              className="font-mono text-xs font-bold uppercase underline inline-flex items-center gap-1 dark:text-[#CDBBFF]"
            >
              Settle up <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {data.pendingSettlements.map((s, idx) => (
              <div
                key={`${s.groupId}-${s.from}-${s.to}-${idx}`}
                className="flex items-center justify-between p-3 rounded-[4px] border-2 border-ink dark:border-[#777166] bg-paper dark:bg-[#34312C] text-sm text-ink dark:text-[#E5DED1]"
              >
                <div>
                  <span className="font-bold">{s.fromName}</span>{' '}
                  <span className="font-mono text-xs text-muted uppercase">pays</span>{' '}
                  <span className="font-bold">{s.toName}</span>
                  <p className="font-mono text-[11px] text-muted uppercase mt-0.5">{s.groupName}</p>
                </div>
                <span className="nb-badge bg-butter text-ink font-bold tabular-nums">
                  {formatINR(s.amountPaise)}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      <ExpenseChart charts={data?.charts} />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <RecentTransactions transactions={data?.recentTransactions} />
        <RecentActivity activities={data?.recentActivity} />
      </div>
    </div>
  );
}
