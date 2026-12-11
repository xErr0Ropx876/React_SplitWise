import React, { useState } from 'react';
import { ArrowRight, Sparkles } from 'lucide-react';
import { formatINR } from '../../utils/formatCurrency';
import { useTheme } from '../../context/ThemeContext';

export default function DebtSimplificationGraph({
  balances = [],
  simplifiedSettlements = [],
  onQuickSettle = null,
}) {
  const { darkMode } = useTheme();
  const [viewMode, setViewMode] = useState('simplified'); // 'simplified' | 'balances'
  const arrowStroke = darkMode ? '#E5DED1' : '#171717';

  const debtors = balances.filter((b) => b.netBalancePaise < 0);
  const creditors = balances.filter((b) => b.netBalancePaise > 0);
  const settled = balances.filter((b) => b.netBalancePaise === 0);

  // Position nodes in SVG coordinate space (640 x 260)
  const leftNodes = debtors.map((d, idx) => ({
    ...d,
    x: 110,
    y: debtors.length === 1 ? 130 : 55 + (idx * 150) / Math.max(1, debtors.length - 1),
    kind: 'debtor',
  }));

  const rightNodes = creditors.map((c, idx) => ({
    ...c,
    x: 530,
    y: creditors.length === 1 ? 130 : 55 + (idx * 150) / Math.max(1, creditors.length - 1),
    kind: 'creditor',
  }));

  const nodeById = new Map();
  [...leftNodes, ...rightNodes].forEach((n) => nodeById.set(String(n.userId), n));

  return (
    <div className="bg-lavender dark:bg-[#2C2A26] border-2 border-ink dark:border-[#CDBBFF] rounded-[4px] shadow-nb dark:shadow-[3px_3px_0px_#0D0C0B] p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b-2 border-ink dark:border-[#49453E]">
        <div>
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-mint border border-ink animate-nb-dot inline-block" />
            <span className="font-mono text-[11px] font-bold uppercase tracking-widest text-ink dark:text-[#CDBBFF]">
              Smart Graph Engine • Live
            </span>
          </div>
          <h3 className="font-serif text-2xl font-bold text-ink dark:text-[#F5F0E6] mt-0.5">
            Debt Simplification
          </h3>
        </div>

        <div className="flex items-center gap-1.5 bg-paper dark:bg-[#34312C] p-1 border-2 border-ink dark:border-[#777166] rounded-[4px]">
          <button
            type="button"
            onClick={() => setViewMode('simplified')}
            className={`px-2.5 py-1 font-mono text-[11px] font-bold uppercase rounded-[2px] transition-colors ${
              viewMode === 'simplified'
                ? 'bg-ink text-paper dark:bg-[#FFE49A] dark:text-ink'
                : 'text-ink dark:text-[#E5DED1] hover:bg-butter/60 dark:hover:bg-[#403C35]'
            }`}
          >
            Simplified ({simplifiedSettlements.length})
          </button>
          <button
            type="button"
            onClick={() => setViewMode('balances')}
            className={`px-2.5 py-1 font-mono text-[11px] font-bold uppercase rounded-[2px] transition-colors ${
              viewMode === 'balances'
                ? 'bg-ink text-paper dark:bg-[#FFE49A] dark:text-ink'
                : 'text-ink dark:text-[#E5DED1] hover:bg-butter/60 dark:hover:bg-[#403C35]'
            }`}
          >
            All Nodes ({balances.length})
          </button>
        </div>
      </div>

      {/* Interactive Living Graph Canvas */}
      <div className="bg-cream dark:bg-[#1C1B19] border-2 border-ink dark:border-[#777166] rounded-[4px] p-4">
        <div className="flex items-center justify-between mb-3">
          <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-ink dark:text-[#F3F0E6]">
            {viewMode === 'simplified'
              ? 'After Simplification'
              : 'Member Balance Positions'}
          </span>
          <span className="font-mono text-[11px] text-muted uppercase">
            {simplifiedSettlements.length === 0
              ? '0 Transfers Needed'
              : `${simplifiedSettlements.length} Optimal Transfer${
                  simplifiedSettlements.length > 1 ? 's' : ''
                }`}
          </span>
        </div>

        {simplifiedSettlements.length === 0 ? (
          <div className="py-10 text-center space-y-2">
            <div className="inline-flex items-center gap-2 px-4 py-2 bg-mint border-2 border-ink shadow-nb-sm rounded-[4px] font-mono text-xs font-bold uppercase text-ink animate-nb-breathe">
              <Sparkles className="w-4 h-4" /> All Group Balances Settled
            </div>
            <p className="text-xs text-muted font-mono mt-2">
              {settled.length} member{settled.length === 1 ? '' : 's'} at ₹0.00 net balance
            </p>
          </div>
        ) : (
          <div className="w-full overflow-x-auto">
            <svg
              viewBox="0 0 640 260"
              className="w-full min-w-[460px] h-56 select-none"
              role="img"
              aria-label="Animated Debt Simplification Graph"
            >
              <defs>
                <marker
                  id="nb-arrow"
                  viewBox="0 0 10 10"
                  refX="8"
                  refY="5"
                  markerWidth="6"
                  markerHeight="6"
                  orient="auto-start-reverse"
                >
                  <path d="M 0 1 L 10 5 L 0 9 z" fill={arrowStroke} />
                </marker>
              </defs>

              {/* Animated flowing edges */}
              {simplifiedSettlements.map((t, idx) => {
                const fromNode = nodeById.get(String(t.from));
                const toNode = nodeById.get(String(t.to));
                if (!fromNode || !toNode) return null;

                const x1 = fromNode.x + 68;
                const y1 = fromNode.y;
                const x2 = toNode.x - 68;
                const y2 = toNode.y;
                const midX = (x1 + x2) / 2;
                const midY = (y1 + y2) / 2 - (idx % 2 === 0 ? 14 : -14);

                return (
                  <g key={`${t.from}-${t.to}-${idx}`}>
                    <path
                      d={`M ${x1} ${y1} Q ${midX} ${midY} ${x2} ${y2}`}
                      fill="none"
                      stroke={arrowStroke}
                      strokeWidth="2.2"
                      markerEnd="url(#nb-arrow)"
                      className="animate-nb-flow"
                    />
                    <g transform={`translate(${midX}, ${midY})`}>
                      <rect
                        x="-42"
                        y="-12"
                        width="84"
                        height="22"
                        rx="3"
                        fill="#FFE69A"
                        stroke="#171717"
                        strokeWidth="1.5"
                      />
                      <text
                        x="0"
                        y="3"
                        textAnchor="middle"
                        className="font-mono text-[10px] font-bold fill-[#171717]"
                      >
                        {formatINR(t.amountPaise)}
                      </text>
                    </g>
                  </g>
                );
              })}

              {/* Breathing Debtor & Creditor Nodes */}
              {[...leftNodes, ...rightNodes].map((node, idx) => {
                const fill = node.kind === 'debtor' ? '#FF7892' : '#A9EBC2';
                const shortName = (node.name || 'Member').slice(0, 12).toUpperCase();
                return (
                  <g
                    key={node.userId}
                    transform={`translate(${node.x - 64}, ${node.y - 22})`}
                    style={{
                      transformOrigin: `${node.x}px ${node.y}px`,
                      animationDelay: `${idx * 0.4}s`,
                    }}
                    className="animate-nb-breathe"
                  >
                    <rect
                      x="3"
                      y="3"
                      width="128"
                      height="44"
                      rx="4"
                      fill="#171717"
                    />
                    <rect
                      x="0"
                      y="0"
                      width="128"
                      height="44"
                      rx="4"
                      fill={fill}
                      stroke="#171717"
                      strokeWidth="2"
                    />
                    <text
                      x="64"
                      y="18"
                      textAnchor="middle"
                      className="font-mono text-[11px] font-bold fill-[#171717]"
                    >
                      {shortName}
                    </text>
                    <text
                      x="64"
                      y="34"
                      textAnchor="middle"
                      className="font-sans text-[11px] font-bold fill-[#171717]"
                    >
                      {node.netBalancePaise > 0
                        ? `+${formatINR(node.netBalancePaise)}`
                        : formatINR(node.netBalancePaise)}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>
        )}
      </div>

      {/* Actionable Suggested Transfer Pills */}
      {simplifiedSettlements.length > 0 && (
        <div className="space-y-2">
          {simplifiedSettlements.map((t, idx) => (
            <div
              key={`${t.from}-${t.to}-${idx}`}
              className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 bg-paper dark:bg-[#22211E] border-2 border-ink dark:border-[#E5E0D5] rounded-[4px] shadow-nb-sm"
            >
              <div className="flex items-center gap-2 text-sm font-medium">
                <span className="nb-badge bg-coral text-ink">{t.fromName}</span>
                <ArrowRight className="w-4 h-4 text-ink dark:text-[#F3F0E6]" />
                <span className="nb-badge bg-mint text-ink">{t.toName}</span>
              </div>
              <div className="flex items-center gap-3">
                <span className="font-mono font-bold text-sm tabular-nums">
                  {formatINR(t.amountPaise)}
                </span>
                {onQuickSettle && (
                  <button
                    type="button"
                    onClick={() => onQuickSettle(t)}
                    className="nb-btn bg-mint text-ink px-3 py-1 text-[11px]"
                  >
                    Settle
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
