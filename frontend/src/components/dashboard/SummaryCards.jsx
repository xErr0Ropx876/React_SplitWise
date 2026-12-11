import React from 'react';
import {
  IndianRupee,
  TrendingUp,
  ArrowUpRight,
  ArrowDownLeft,
  Users,
  Clock,
} from 'lucide-react';
import { formatINR } from '../../utils/formatCurrency';

export default function SummaryCards({ summary }) {
  const cards = [
    {
      label: 'Total Group Expenses',
      value: formatINR(summary?.totalExpensesPaise || 0),
      icon: IndianRupee,
      bg: 'bg-paper dark:bg-[#2C2A26]',
      darkAccent: 'dark:border-t-4 dark:border-t-[#FFE49A]',
      darkValueColor: 'dark:text-[#F5F0E6]',
      badgeBg: 'bg-butter',
    },
    {
      label: 'Total Paid by You',
      value: formatINR(summary?.totalPaidByUserPaise || 0),
      icon: TrendingUp,
      bg: 'bg-lavender dark:bg-[#2C2A26]',
      darkAccent: 'dark:border-t-4 dark:border-t-[#CDBBFF]',
      darkValueColor: 'dark:text-[#CDBBFF]',
      badgeBg: 'bg-paper',
    },
    {
      label: 'You Owe',
      value: formatINR(summary?.totalOwedPaise || 0),
      icon: ArrowUpRight,
      bg: 'bg-coral dark:bg-[#2C2A26]',
      darkAccent: 'dark:border-t-4 dark:border-t-[#FF8FA3]',
      darkValueColor: 'dark:text-[#FF8FA3]',
      badgeBg: 'bg-paper',
    },
    {
      label: 'You Are Owed',
      value: formatINR(summary?.totalToReceivePaise || 0),
      icon: ArrowDownLeft,
      bg: 'bg-mint dark:bg-[#2C2A26]',
      darkAccent: 'dark:border-t-4 dark:border-t-[#A9EBC2]',
      darkValueColor: 'dark:text-[#A9EBC2]',
      badgeBg: 'bg-paper',
    },
    {
      label: 'Active Groups',
      value: String(summary?.activeGroupsCount || 0),
      icon: Users,
      bg: 'bg-peach dark:bg-[#34312C]',
      darkAccent: 'dark:border-t-4 dark:border-t-[#FFC5A6]',
      darkValueColor: 'dark:text-[#FFC5A6]',
      badgeBg: 'bg-paper',
    },
    {
      label: 'Pending Settlements',
      value: String(summary?.pendingSettlementsCount || 0),
      icon: Clock,
      bg: 'bg-butter dark:bg-[#34312C]',
      darkAccent: 'dark:border-t-4 dark:border-t-[#FFE49A]',
      darkValueColor: 'dark:text-[#FFE49A]',
      badgeBg: 'bg-paper',
    },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
      {cards.map(({ label, value, icon: Icon, bg, darkAccent, darkValueColor, badgeBg }) => (
        <div
          key={label}
          className={`${bg} ${darkAccent} border-2 border-ink dark:border-[#777166] rounded-[4px] shadow-nb dark:shadow-[3px_3px_0px_#0D0C0B] p-5 flex items-center justify-between text-ink dark:text-[#E5DED1]`}
        >
          <div>
            <p className="font-mono text-[11px] font-bold uppercase tracking-wider opacity-85 dark:text-[#A69D8E]">
              {label}
            </p>
            <p className={`font-serif text-2xl sm:text-3xl font-bold mt-1.5 tabular-nums ${darkValueColor}`}>
              {value}
            </p>
          </div>
          <div
            className={`w-11 h-11 rounded-[4px] border-2 border-ink ${badgeBg} text-ink flex items-center justify-center shrink-0`}
          >
            <Icon className="w-5 h-5" />
          </div>
        </div>
      ))}
    </div>
  );
}
