import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Plus, Search, Trash2, Receipt, ExternalLink } from 'lucide-react';
import { getExpensesApi, deleteExpenseApi } from '../services/expenses.api';
import { getGroupsApi } from '../services/groups.api';
import { useAuth } from '../hooks/useAuth';
import Loader from '../components/common/Loader';
import EmptyState from '../components/common/EmptyState';
import { formatINR } from '../utils/formatCurrency';
import { formatDate } from '../utils/formatDate';

const CATEGORIES = [
  '',
  'Food',
  'Restaurants',
  'Groceries',
  'Transportation',
  'Accommodation',
  'Shopping',
  'Entertainment',
  'Healthcare',
  'Education',
  'Utilities',
  'Travel',
  'Sports',
  'Other',
];

export default function Expenses() {
  const { user } = useAuth();
  const [expenses, setExpenses] = useState([]);
  const [groups, setGroups] = useState([]);
  const [loading, setLoading] = useState(true);
  const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0 });

  const [search, setSearch] = useState('');
  const [groupId, setGroupId] = useState('');
  const [category, setCategory] = useState('');
  const [sortBy, setSortBy] = useState('expenseDate');
  const [sortOrder, setSortOrder] = useState('desc');
  const [page, setPage] = useState(1);

  const fetchExpenses = useCallback(async () => {
    setLoading(true);
    try {
      const res = await getExpensesApi({
        search: search || undefined,
        groupId: groupId || undefined,
        category: category || undefined,
        sortBy,
        sortOrder,
        page,
        limit: 15,
      });
      setExpenses(res.data.expenses || []);
      setPagination(res.data.pagination || { page: 1, pages: 1, total: 0 });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to load expenses');
    } finally {
      setLoading(false);
    }
  }, [search, groupId, category, sortBy, sortOrder, page]);

  useEffect(() => {
    getGroupsApi()
      .then((res) => setGroups(res.data.groups || []))
      .catch(() => {});
  }, []);

  useEffect(() => {
    fetchExpenses();
  }, [fetchExpenses]);

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this expense? Balances will be recalculated.')) return;
    try {
      await deleteExpenseApi(id);
      toast.success('Expense deleted');
      fetchExpenses();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not delete expense');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <span className="nb-badge bg-peach text-ink mb-2">EXPENSE LEDGER</span>
          <h1 className="font-serif text-3xl sm:text-4xl font-bold">All Expenses</h1>
          <p className="text-sm text-muted mt-1">Search, filter, and manage shared expenses.</p>
        </div>
        <Link to="/expenses/new" className="nb-btn bg-coral text-ink">
          <Plus className="w-4 h-4" /> Add Expense
        </Link>
      </div>

      {/* Filters */}
      <div className="nb-card p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="relative">
          <Search className="w-4 h-4 text-muted absolute left-3 top-3" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setPage(1);
              setSearch(e.target.value);
            }}
            placeholder="Search by title..."
            className="nb-input pl-9"
          />
        </div>

        <select
          value={groupId}
          onChange={(e) => {
            setPage(1);
            setGroupId(e.target.value);
          }}
          className="nb-input"
        >
          <option value="">All Groups</option>
          {groups.map((g) => (
            <option key={g._id} value={g._id}>
              {g.name}
            </option>
          ))}
        </select>

        <select
          value={category}
          onChange={(e) => {
            setPage(1);
            setCategory(e.target.value);
          }}
          className="nb-input"
        >
          <option value="">All Categories</option>
          {CATEGORIES.filter(Boolean).map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>

        <select
          value={`${sortBy}:${sortOrder}`}
          onChange={(e) => {
            const [field, order] = e.target.value.split(':');
            setSortBy(field);
            setSortOrder(order);
          }}
          className="nb-input"
        >
          <option value="expenseDate:desc">Newest First</option>
          <option value="expenseDate:asc">Oldest First</option>
          <option value="totalAmountPaise:desc">Highest Amount</option>
          <option value="totalAmountPaise:asc">Lowest Amount</option>
        </select>
      </div>

      {loading ? (
        <Loader label="Loading expenses..." />
      ) : expenses.length === 0 ? (
        <EmptyState
          icon={Receipt}
          title="No expenses found"
          description="Try adjusting your filters or add a new shared expense."
        />
      ) : (
        <div className="nb-card divide-y-[1.5px] divide-ink/20 dark:divide-[#E5E0D5]/20">
          {expenses.map((exp) => (
            <div key={exp._id} className="p-4 flex items-center justify-between gap-4">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="font-bold text-sm truncate">{exp.title}</p>
                  <span className="nb-badge bg-peach text-ink">{exp.category}</span>
                </div>
                <p className="font-mono text-[11px] text-muted uppercase mt-1">
                  {exp.groupId?.name} • Paid by {exp.paidBy?.name} • {exp.splitType} split •{' '}
                  {formatDate(exp.expenseDate)}
                </p>
              </div>
              <div className="flex items-center gap-3 shrink-0">
                {exp.receiptUrl && (
                  <a
                    href={exp.receiptUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="nb-badge bg-lavender text-ink gap-1 hover:underline"
                  >
                    Receipt <ExternalLink className="w-3 h-3" />
                  </a>
                )}
                <span className="font-mono font-bold text-sm tabular-nums">
                  {formatINR(exp.totalAmountPaise)}
                </span>
                {String(exp.createdBy) === String(user?._id) && (
                  <button
                    type="button"
                    onClick={() => handleDelete(exp._id)}
                    className="p-1.5 rounded-[4px] border border-ink bg-paper text-ink hover:bg-coral"
                    title="Delete"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {pagination.pages > 1 && (
        <div className="flex items-center justify-center gap-3">
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => setPage((p) => p - 1)}
            className="nb-btn bg-paper text-ink py-1.5 px-3"
          >
            Previous
          </button>
          <span className="font-mono text-xs font-bold uppercase">
            Page {pagination.page} of {pagination.pages}
          </span>
          <button
            type="button"
            disabled={page >= pagination.pages}
            onClick={() => setPage((p) => p + 1)}
            className="nb-btn bg-paper text-ink py-1.5 px-3"
          >
            Next
          </button>
        </div>
      )}
    </div>
  );
}
