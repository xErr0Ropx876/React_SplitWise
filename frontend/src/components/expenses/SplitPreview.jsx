import React from 'react';
import { formatINR } from '../../utils/formatCurrency';

export default function SplitPreview({
  totalPaise,
  splitType,
  members = [],
  selectedIds = [],
  exactValues = {},
  percentValues = {},
  shareValues = {},
}) {
  const activeMembers = members.filter((m) => selectedIds.includes(m.userId._id));

  if (activeMembers.length === 0 || totalPaise <= 0) {
    return (
      <div className="p-4 bg-lavender/60 dark:bg-[#2B253A] border-2 border-ink dark:border-[#E5E0D5] rounded-[4px] font-mono text-xs uppercase">
        Enter an amount and select participants to preview the split.
      </div>
    );
  }

  let shares = [];
  if (splitType === 'equal') {
    const base = Math.floor(totalPaise / activeMembers.length);
    const rem = totalPaise % activeMembers.length;
    shares = activeMembers.map((m, idx) => ({
      id: m.userId._id,
      name: m.userId.name,
      paise: base + (idx < rem ? 1 : 0),
    }));
  } else if (splitType === 'exact') {
    shares = activeMembers.map((m) => ({
      id: m.userId._id,
      name: m.userId.name,
      paise: Math.round((Number(exactValues[m.userId._id]) || 0) * 100),
    }));
  } else if (splitType === 'percentage') {
    shares = activeMembers.map((m) => {
      const pct = Number(percentValues[m.userId._id]) || 0;
      return {
        id: m.userId._id,
        name: m.userId.name,
        paise: Math.round((totalPaise * pct) / 100),
        extra: `${pct}%`,
      };
    });
  } else if (splitType === 'shares') {
    const totalUnits = activeMembers.reduce(
      (sum, m) => sum + (Number(shareValues[m.userId._id]) || 0),
      0
    );
    shares = activeMembers.map((m) => {
      const unit = Number(shareValues[m.userId._id]) || 0;
      return {
        id: m.userId._id,
        name: m.userId.name,
        paise: totalUnits > 0 ? Math.round((totalPaise * unit) / totalUnits) : 0,
        extra: `${unit} share(s)`,
      };
    });
  }

  const previewSum = shares.reduce((s, item) => s + item.paise, 0);
  const diff = totalPaise - previewSum;

  return (
    <div className="p-4 bg-lavender dark:bg-[#34312C] border-2 border-ink dark:border-[#CDBBFF] rounded-[4px] shadow-nb-sm dark:shadow-[2px_2px_0px_#0D0C0B] space-y-2.5 text-ink dark:text-[#F5F0E6]">
      <div className="flex items-center justify-between pb-2 border-b-[1.5px] border-ink dark:border-[#49453E] font-mono text-xs font-bold uppercase">
        <span>Live Split Breakdown</span>
        <span className="tabular-nums">Total: {formatINR(totalPaise)}</span>
      </div>
      <div className="space-y-1.5">
        {shares.map((s) => (
          <div key={s.id} className="flex items-center justify-between text-sm">
            <span className="font-medium">
              {s.name}{' '}
              {s.extra ? (
                <span className="font-mono text-xs opacity-75">({s.extra})</span>
              ) : null}
            </span>
            <span className="font-mono font-bold tabular-nums">{formatINR(s.paise)}</span>
          </div>
        ))}
      </div>
      {splitType === 'exact' && diff !== 0 && (
        <p className="nb-badge bg-coral text-ink mt-1">
          Remaining to allocate: {formatINR(diff)}
        </p>
      )}
    </div>
  );
}
