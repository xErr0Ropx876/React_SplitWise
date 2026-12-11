import React from 'react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  Legend,
} from 'recharts';
import { useTheme } from '../../context/ThemeContext';

const COLORS = ['#FF8FA3', '#A9EBC2', '#CDBBFF', '#FFC5A6', '#FFE49A', '#A9D5F5'];

export default function ExpenseChart({ charts }) {
  const { darkMode } = useTheme();
  const monthlyTrend = charts?.monthlyTrend || [];
  const categoryBreakdown = charts?.categoryBreakdown || [];
  const groupSpending = (charts?.groupSpending || []).map((g) => ({
    name: g.groupName,
    totalRupees: Number((g.totalPaise / 100).toFixed(2)),
  }));
  const paidVsOwed = charts?.paidVsOwed || [];

  const tickColor = darkMode ? '#B7AFA1' : '#171717';
  const gridColor = darkMode ? '#49453E' : '#17171730';
  const tooltipStyle = {
    backgroundColor: darkMode ? '#302E29' : '#FFFDF7',
    border: `2px solid ${darkMode ? '#A69D8E' : '#171717'}`,
    borderRadius: '4px',
    color: darkMode ? '#F5F0E6' : '#171717',
    fontFamily: 'Space Mono',
    fontSize: '12px',
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      {/* 1. Monthly Expense Trend */}
      <div className="nb-card p-5">
        <div className="flex items-center justify-between mb-4 pb-2 border-b-[1.5px] border-ink dark:border-[#49453E]">
          <h3 className="font-serif text-lg font-bold">Monthly Expense Trend (₹)</h3>
          <span className="nb-badge bg-lavender text-ink">TREND</span>
        </div>
        {monthlyTrend.length === 0 ? (
          <p className="font-mono text-xs text-muted py-12 text-center uppercase">No expense data yet</p>
        ) : (
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={monthlyTrend}>
                <CartesianGrid strokeDasharray="3 3" stroke={gridColor} />
                <XAxis dataKey="month" tick={{ fontSize: 11, fontFamily: 'Space Mono', fill: tickColor }} />
                <YAxis tick={{ fontSize: 11, fontFamily: 'Space Mono', fill: tickColor }} />
                <Tooltip contentStyle={tooltipStyle} formatter={(val) => [`₹${val}`, 'Total']} />
                <Line
                  type="monotone"
                  dataKey="totalRupees"
                  stroke={darkMode ? '#CDBBFF' : '#171717'}
                  strokeWidth={2.5}
                  dot={{ r: 5, fill: '#FF8FA3', stroke: '#171717', strokeWidth: 2 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      {/* 2. Category-wise Spending Doughnut */}
      <div className="nb-card p-5">
        <div className="flex items-center justify-between mb-4 pb-2 border-b-[1.5px] border-ink dark:border-[#49453E]">
          <h3 className="font-serif text-lg font-bold">Category-wise Spending (₹)</h3>
          <span className="nb-badge bg-peach text-ink">BREAKDOWN</span>
        </div>
        {categoryBreakdown.length === 0 ? (
          <p className="font-mono text-xs text-muted py-12 text-center uppercase">No category data yet</p>
        ) : (
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={categoryBreakdown}
                  dataKey="totalRupees"
                  nameKey="category"
                  cx="50%"
                  cy="50%"
                  innerRadius={52}
                  outerRadius={86}
                  paddingAngle={2}
                  stroke="#171717"
                  strokeWidth={1.5}
                >
                  {categoryBreakdown.map((entry, idx) => (
                    <Cell key={entry.category} fill={COLORS[idx % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip contentStyle={tooltipStyle} formatter={(val) => [`₹${val}`, 'Spent']} />
                <Legend wrapperStyle={{ color: darkMode ? '#E5DED1' : '#171717', fontSize: '12px' }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      {/* 3. Group-wise Spending Bar Chart */}
      <div className="nb-card p-5">
        <div className="flex items-center justify-between mb-4 pb-2 border-b-[1.5px] border-ink dark:border-[#49453E]">
          <h3 className="font-serif text-lg font-bold">Group-wise Spending (₹)</h3>
          <span className="nb-badge bg-mint text-ink">GROUPS</span>
        </div>
        {groupSpending.length === 0 ? (
          <p className="font-mono text-xs text-muted py-12 text-center uppercase">No group spending yet</p>
        ) : (
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={groupSpending}>
                <CartesianGrid strokeDasharray="3 3" stroke={gridColor} />
                <XAxis dataKey="name" tick={{ fontSize: 11, fontFamily: 'Space Mono', fill: tickColor }} />
                <YAxis tick={{ fontSize: 11, fontFamily: 'Space Mono', fill: tickColor }} />
                <Tooltip contentStyle={tooltipStyle} formatter={(val) => [`₹${val}`, 'Group Total']} />
                <Bar dataKey="totalRupees" fill="#A9EBC2" stroke="#171717" strokeWidth={1.5} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      {/* 4. Paid vs Owed Comparative Chart */}
      <div className="nb-card p-5">
        <div className="flex items-center justify-between mb-4 pb-2 border-b-[1.5px] border-ink dark:border-[#49453E]">
          <h3 className="font-serif text-lg font-bold">Paid vs To Receive vs Owed (₹)</h3>
          <span className="nb-badge bg-butter text-ink">POSITION</span>
        </div>
        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={paidVsOwed}>
              <CartesianGrid strokeDasharray="3 3" stroke={gridColor} />
              <XAxis dataKey="name" tick={{ fontSize: 11, fontFamily: 'Space Mono', fill: tickColor }} />
              <YAxis tick={{ fontSize: 11, fontFamily: 'Space Mono', fill: tickColor }} />
              <Tooltip contentStyle={tooltipStyle} formatter={(val) => [`₹${val}`, 'Amount']} />
              <Bar dataKey="amountRupees" fill="#CDBBFF" stroke="#171717" strokeWidth={1.5} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
