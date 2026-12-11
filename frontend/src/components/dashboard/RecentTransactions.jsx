import React from 'react';
import { Link } from 'react-router-dom';
import { Receipt } from 'lucide-react';
import { formatINR } from '../../utils/formatCurrency';
import { formatDate } from '../../utils/formatDate';

export default function RecentTransactions({ transactions = [] }) {
  return (
    <div className="nb-card p-5">
      <div className="flex items-center justify-between mb-4 pb-3 border-b-2 border-ink dark:border-[#E5E0D5]">
        <h3 className="font-serif text-lg font-bold">Recent Transactions</h3>
        <Link to="/expenses" className="font-mono text-xs font-bold uppercase underline hover:text-coral">
          View all →
        </Link>
      </div>

      {transactions.length === 0 ? (
        <p className="font-mono text-xs text-muted py-8 text-center uppercase">
          No recent expenses recorded.
        </p>
      ) : (
        <div className="divide-y-[1.5px] divide-ink/20 dark:divide-[#E5E0D5]/20">
          {transactions.map((exp) => (
            <div key={exp._id} className="py-3 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-9 h-9 rounded-[4px] bg-peach border-[1.5px] border-ink text-ink flex items-center justify-center shrink-0">
                  <Receipt className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-bold truncate">{exp.title}</p>
                  <p className="font-mono text-[11px] text-muted truncate uppercase">
                    {exp.groupId?.name || 'Group'} • {exp.paidBy?.name || 'Member'} •{' '}
                    {formatDate(exp.expenseDate)}
                  </p>
                </div>
              </div>
              <div className="text-right shrink-0">
                <p className="font-mono text-sm font-bold tabular-nums">
                  {formatINR(exp.totalAmountPaise)}
                </p>
                <span className="nb-badge bg-cream text-ink mt-0.5">{exp.category}</span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
