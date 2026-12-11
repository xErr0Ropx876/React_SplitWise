import React, { useState, useEffect, useCallback } from 'react';
import toast from 'react-hot-toast';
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
import { getPersonalAnalyticsApi } from '../services/analytics.api';
import { useTheme } from '../context/ThemeContext';
import Loader from '../components/common/Loader';
import { formatINR } from '../utils/formatCurrency';

const COLORS = ['#FF8FA3', '#A9EBC2', '#CDBBFF', '#FFC5A6', '#FFE49A', '#A9D5F5'];

export default function Analytics() {
  const { darkMode } = useTheme();
  const [range, setRange] = useState('last_6_months');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  const fetchAnalytics = useCallback(async () => {
    setLoading(true);
    try {
      const res = await getPersonalAnalyticsApi({
        range,
        ...(range === 'custom' && startDate ? { startDate } : {}),
        ...(range === 'custom' && endDate ? { endDate } : {}),
      });
      setData(res.data);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to load analytics');
    } finally {
      setLoading(false);
    }
  }, [range, startDate, endDate]);

  useEffect(() => {
    if (range !== 'custom' || (startDate && endDate)) {
      fetchAnalytics();
    }
  }, [fetchAnalytics, range, startDate, endDate]);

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
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <span className="nb-badge bg-lavender text-ink mb-2">SPENDING INSIGHTS</span>
          <h1 className="font-serif text-3xl sm:text-4xl font-bold text-ink dark:text-[#F5F0E6]">
            Your spending tells a story.
          </h1>
          <p className="text-sm text-muted dark:text-[#B7AFA1] mt-1">
            Analyze your personal contributions, shares, and category trends.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={range}
            onChange={(e) => setRange(e.target.value)}
            className="nb-input sm:w-48 font-mono text-xs font-bold uppercase"
          >
            <option value="current_month">Current Month</option>
            <option value="previous_month">Previous Month</option>
            <option value="last_3_months">Last 3 Months</option>
            <option value="last_6_months">Last 6 Months</option>
            <option value="current_year">Current Year</option>
            <option value="custom">Custom Range</option>
          </select>

          {range === 'custom' && (
            <>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="nb-input sm:w-auto"
              />
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="nb-input sm:w-auto"
              />
            </>
          )}
        </div>
      </div>

      {loading ? (
        <Loader label="Computing analytics..." />
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="nb-card bg-paper dark:bg-[#2C2A26] p-5 border-t-4 border-t-ink dark:border-t-[#FFC5A6]">
              <p className="font-mono text-[11px] font-bold uppercase text-muted dark:text-[#A69D8E]">
                Expenses Count
              </p>
              <p className="font-serif text-3xl font-bold mt-1 text-ink dark:text-[#F5F0E6]">
                {data?.summary?.expenseCount || 0}
              </p>
            </div>
            <div className="nb-card bg-butter dark:bg-[#2C2A26] p-5 text-ink dark:text-[#F5F0E6] dark:border-t-4 dark:border-t-[#FFE49A]">
              <p className="font-mono text-[11px] font-bold uppercase dark:text-[#A69D8E]">
                Total Group Spend
              </p>
              <p className="font-serif text-3xl font-bold mt-1 tabular-nums dark:text-[#FFE49A]">
                {formatINR(data?.summary?.totalGroupExpensesPaise || 0)}
              </p>
            </div>
            <div className="nb-card bg-mint dark:bg-[#2C2A26] p-5 text-ink dark:text-[#F5F0E6] dark:border-t-4 dark:border-t-[#A9EBC2]">
              <p className="font-mono text-[11px] font-bold uppercase dark:text-[#A69D8E]">
                Your Total Paid
              </p>
              <p className="font-serif text-3xl font-bold mt-1 tabular-nums dark:text-[#A9EBC2]">
                {formatINR(data?.summary?.personalPaidPaise || 0)}
              </p>
            </div>
            <div className="nb-card bg-lavender dark:bg-[#2C2A26] p-5 text-ink dark:text-[#F5F0E6] dark:border-t-4 dark:border-t-[#CDBBFF]">
              <p className="font-mono text-[11px] font-bold uppercase dark:text-[#A69D8E]">
                Your Personal Share
              </p>
              <p className="font-serif text-3xl font-bold mt-1 tabular-nums dark:text-[#CDBBFF]">
                {formatINR(data?.summary?.personalSharePaise || 0)}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="nb-card p-5">
              <h3 className="font-serif text-lg font-bold mb-4 pb-2 border-b-[1.5px] border-ink dark:border-[#49453E]">
                Monthly Spending vs Share (₹)
              </h3>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={data?.monthlySpending || []}>
                    <CartesianGrid strokeDasharray="3 3" stroke={gridColor} />
                    <XAxis dataKey="month" tick={{ fontSize: 11, fontFamily: 'Space Mono', fill: tickColor }} />
                    <YAxis tick={{ fontSize: 11, fontFamily: 'Space Mono', fill: tickColor }} />
                    <Tooltip contentStyle={tooltipStyle} />
                    <Legend wrapperStyle={{ color: darkMode ? '#E5DED1' : '#171717', fontSize: '12px' }} />
                    <Line
                      type="monotone"
                      dataKey="myPaidRupees"
                      name="Paid"
                      stroke={darkMode ? '#A9EBC2' : '#171717'}
                      strokeWidth={2.5}
                    />
                    <Line
                      type="monotone"
                      dataKey="myShareRupees"
                      name="My Share"
                      stroke="#FF8FA3"
                      strokeWidth={2.5}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="nb-card p-5">
              <h3 className="font-serif text-lg font-bold mb-4 pb-2 border-b-[1.5px] border-ink dark:border-[#49453E]">
                Category Breakdown (₹)
              </h3>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={data?.categoryBreakdown || []}
                      dataKey="totalRupees"
                      nameKey="category"
                      cx="50%"
                      cy="50%"
                      innerRadius={50}
                      outerRadius={85}
                      stroke="#171717"
                      strokeWidth={1.5}
                    >
                      {(data?.categoryBreakdown || []).map((entry, idx) => (
                        <Cell key={entry.category} fill={COLORS[idx % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip contentStyle={tooltipStyle} formatter={(val) => [`₹${val}`, 'Share']} />
                    <Legend wrapperStyle={{ color: darkMode ? '#E5DED1' : '#171717', fontSize: '12px' }} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="nb-card p-5 lg:col-span-2">
              <h3 className="font-serif text-lg font-bold mb-4 pb-2 border-b-[1.5px] border-ink dark:border-[#49453E]">
                Group Comparison (₹)
              </h3>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data?.groupComparison || []}>
                    <CartesianGrid strokeDasharray="3 3" stroke={gridColor} />
                    <XAxis dataKey="groupName" tick={{ fontSize: 11, fontFamily: 'Space Mono', fill: tickColor }} />
                    <YAxis tick={{ fontSize: 11, fontFamily: 'Space Mono', fill: tickColor }} />
                    <Tooltip contentStyle={tooltipStyle} formatter={(val) => [`₹${val}`, 'Total']} />
                    <Bar dataKey="totalRupees" fill="#CDBBFF" stroke="#171717" strokeWidth={1.5} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
