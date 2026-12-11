import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Upload, ArrowLeft } from 'lucide-react';
import { getGroupsApi } from '../services/groups.api';
import { createExpenseApi } from '../services/expenses.api';
import { useAuth } from '../hooks/useAuth';
import SplitPreview from '../components/expenses/SplitPreview';
import Loader from '../components/common/Loader';
import { rupeesToPaise } from '../utils/formatCurrency';

const EXPENSE_CATEGORIES = [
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

export default function AddExpense() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const initialGroupId = searchParams.get('groupId') || '';

  const [groups, setGroups] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [groupId, setGroupId] = useState(initialGroupId);
  const [title, setTitle] = useState('');
  const [amountRupees, setAmountRupees] = useState('');
  const [paidBy, setPaidBy] = useState(user?._id || '');
  const [category, setCategory] = useState('Food');
  const [expenseDate, setExpenseDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [splitType, setSplitType] = useState('equal');
  const [description, setDescription] = useState('');
  const [receiptFile, setReceiptFile] = useState(null);

  const [selectedIds, setSelectedIds] = useState([]);
  const [exactValues, setExactValues] = useState({});
  const [percentValues, setPercentValues] = useState({});
  const [shareValues, setShareValues] = useState({});

  useEffect(() => {
    getGroupsApi()
      .then((res) => {
        const list = res.data.groups || [];
        setGroups(list);
        const chosen = list.find((g) => g._id === initialGroupId) || list[0];
        if (chosen) {
          setGroupId(chosen._id);
          setSelectedIds(chosen.members.map((m) => m.userId._id));
          const initialShares = {};
          chosen.members.forEach((m) => {
            initialShares[m.userId._id] = '1';
          });
          setShareValues(initialShares);
        }
      })
      .catch(() => toast.error('Failed to load groups'))
      .finally(() => setLoading(false));
  }, [initialGroupId]);

  const activeGroup = groups.find((g) => g._id === groupId);
  const members = activeGroup?.members || [];

  const handleGroupChange = (newGroupId) => {
    setGroupId(newGroupId);
    const grp = groups.find((g) => g._id === newGroupId);
    if (grp) {
      setSelectedIds(grp.members.map((m) => m.userId._id));
      const initialShares = {};
      grp.members.forEach((m) => {
        initialShares[m.userId._id] = '1';
      });
      setShareValues(initialShares);
    }
  };

  const toggleParticipant = (uid) => {
    setSelectedIds((prev) =>
      prev.includes(uid) ? prev.filter((id) => id !== uid) : [...prev, uid]
    );
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const totalAmountPaise = rupeesToPaise(amountRupees);
    if (totalAmountPaise <= 0) return toast.error('Amount must be greater than zero');
    if (selectedIds.length === 0) return toast.error('Select at least one participant');

    const participants = selectedIds.map((uid) => {
      if (splitType === 'exact') {
        return { userId: uid, shareAmountPaise: rupeesToPaise(exactValues[uid] || 0) };
      }
      if (splitType === 'percentage') {
        return { userId: uid, percentage: Number(percentValues[uid] || 0) };
      }
      if (splitType === 'shares') {
        return { userId: uid, shareUnits: Number(shareValues[uid] || 0) };
      }
      return { userId: uid };
    });

    setSubmitting(true);
    try {
      const formData = new FormData();
      formData.append('groupId', groupId);
      formData.append('title', title.trim());
      formData.append('totalAmountPaise', String(totalAmountPaise));
      formData.append('paidBy', paidBy || user._id);
      formData.append('splitType', splitType);
      formData.append('category', category);
      formData.append('expenseDate', expenseDate);
      formData.append('description', description);
      formData.append('participants', JSON.stringify(participants));
      if (receiptFile) {
        formData.append('receipt', receiptFile);
      }

      await createExpenseApi(formData);
      toast.success('Expense added!');
      navigate(`/groups/${groupId}`);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to add expense');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <Loader label="Preparing expense form..." />;

  if (groups.length === 0) {
    return (
      <div className="nb-card p-8 text-center">
        <p className="font-serif text-xl font-bold">You need to join or create a group first.</p>
        <button type="button" onClick={() => navigate('/groups')} className="nb-btn bg-coral text-ink mt-4">
          Go to Groups
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <button
        type="button"
        onClick={() => navigate(-1)}
        className="font-mono text-xs font-bold uppercase inline-flex items-center gap-1.5 hover:underline"
      >
        <ArrowLeft className="w-4 h-4" /> Back
      </button>

      <div className="nb-card p-6 sm:p-8">
        <span className="nb-badge bg-butter text-ink mb-2">NEW ENTRY</span>
        <h1 className="font-serif text-3xl font-bold mb-6">Add a shared expense.</h1>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block font-mono text-xs font-bold uppercase mb-1">Group</label>
              <select
                value={groupId}
                onChange={(e) => handleGroupChange(e.target.value)}
                className="nb-input"
              >
                {groups.map((g) => (
                  <option key={g._id} value={g._id}>
                    {g.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-mono text-xs font-bold uppercase mb-1">Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="nb-input"
              >
                {EXPENSE_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block font-mono text-xs font-bold uppercase mb-1">Expense Title</label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Dinner at Mainland China"
              className="nb-input"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block font-mono text-xs font-bold uppercase mb-1">Amount (₹)</label>
              <input
                type="number"
                step="0.01"
                min="0.01"
                required
                value={amountRupees}
                onChange={(e) => setAmountRupees(e.target.value)}
                placeholder="1200.00"
                className="nb-input tabular-nums font-bold"
              />
            </div>
            <div>
              <label className="block font-mono text-xs font-bold uppercase mb-1">Paid By</label>
              <select value={paidBy} onChange={(e) => setPaidBy(e.target.value)} className="nb-input">
                {members.map((m) => (
                  <option key={m.userId._id} value={m.userId._id}>
                    {m.userId.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-mono text-xs font-bold uppercase mb-1">Date</label>
              <input
                type="date"
                value={expenseDate}
                onChange={(e) => setExpenseDate(e.target.value)}
                className="nb-input"
              />
            </div>
          </div>

          <div>
            <label className="block font-mono text-xs font-bold uppercase mb-1.5">Split Method</label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {['equal', 'exact', 'percentage', 'shares'].map((type) => (
                <button
                  key={type}
                  type="button"
                  onClick={() => setSplitType(type)}
                  className={`py-2 rounded-[4px] border-2 border-ink dark:border-[#777166] font-mono text-xs font-bold uppercase transition-colors ${
                    splitType === type
                      ? 'bg-coral text-ink shadow-nb-sm'
                      : 'bg-paper dark:bg-[#34312C] text-ink dark:text-[#E5DED1] hover:bg-butter dark:hover:bg-[#403C35]'
                  }`}
                >
                  {type}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block font-mono text-xs font-bold uppercase mb-1.5">Participants</label>
            <div className="space-y-2">
              {members.map((m) => {
                const uid = m.userId._id;
                const checked = selectedIds.includes(uid);
                return (
                  <div
                    key={uid}
                    className="flex items-center justify-between gap-3 p-2.5 rounded-[4px] border-[1.5px] border-ink bg-cream dark:bg-[#1B1A17]"
                  >
                    <label className="flex items-center gap-2.5 text-sm font-medium cursor-pointer">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleParticipant(uid)}
                        className="w-4 h-4 accent-coral"
                      />
                      <span>{m.userId.name}</span>
                    </label>

                    {checked && splitType === 'exact' && (
                      <input
                        type="number"
                        step="0.01"
                        min="0"
                        placeholder="₹ 0.00"
                        value={exactValues[uid] || ''}
                        onChange={(e) =>
                          setExactValues((p) => ({ ...p, [uid]: e.target.value }))
                        }
                        className="w-28 px-2.5 py-1 rounded-[4px] border-[1.5px] border-ink bg-paper text-ink text-sm text-right tabular-nums"
                      />
                    )}
                    {checked && splitType === 'percentage' && (
                      <input
                        type="number"
                        step="0.01"
                        min="0"
                        max="100"
                        placeholder="%"
                        value={percentValues[uid] || ''}
                        onChange={(e) =>
                          setPercentValues((p) => ({ ...p, [uid]: e.target.value }))
                        }
                        className="w-24 px-2.5 py-1 rounded-[4px] border-[1.5px] border-ink bg-paper text-ink text-sm text-right tabular-nums"
                      />
                    )}
                    {checked && splitType === 'shares' && (
                      <input
                        type="number"
                        step="1"
                        min="0"
                        placeholder="Shares"
                        value={shareValues[uid] || ''}
                        onChange={(e) =>
                          setShareValues((p) => ({ ...p, [uid]: e.target.value }))
                        }
                        className="w-24 px-2.5 py-1 rounded-[4px] border-[1.5px] border-ink bg-paper text-ink text-sm text-right tabular-nums"
                      />
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          <SplitPreview
            totalPaise={rupeesToPaise(amountRupees)}
            splitType={splitType}
            members={members}
            selectedIds={selectedIds}
            exactValues={exactValues}
            percentValues={percentValues}
            shareValues={shareValues}
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block font-mono text-xs font-bold uppercase mb-1">
                Notes (Optional)
              </label>
              <input
                type="text"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Any extra details"
                className="nb-input"
              />
            </div>
            <div>
              <label className="block font-mono text-xs font-bold uppercase mb-1">
                Receipt (Optional)
              </label>
              <label className="flex items-center gap-2 px-3.5 py-2.5 rounded-[4px] border-2 border-dashed border-ink bg-cream dark:bg-[#1B1A17] cursor-pointer text-sm">
                <Upload className="w-4 h-4" />
                <span className="truncate font-mono text-xs">
                  {receiptFile ? receiptFile.name : 'Upload image/PDF'}
                </span>
                <input
                  type="file"
                  accept="image/*,application/pdf"
                  className="hidden"
                  onChange={(e) => setReceiptFile(e.target.files?.[0] || null)}
                />
              </label>
            </div>
          </div>

          <button type="submit" disabled={submitting} className="nb-btn w-full bg-coral text-ink py-3 text-sm">
            {submitting ? 'Saving Expense...' : 'Save Expense'}
          </button>
        </form>
      </div>
    </div>
  );
}
