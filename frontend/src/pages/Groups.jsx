import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Plus, Users, ArrowRight } from 'lucide-react';
import { getGroupsApi } from '../services/groups.api';
import CreateGroupModal from '../components/groups/CreateGroupModal';
import Loader from '../components/common/Loader';
import EmptyState from '../components/common/EmptyState';
import { formatINR } from '../utils/formatCurrency';

const HEADER_COLORS = ['bg-mint', 'bg-butter', 'bg-lavender', 'bg-peach'];

export default function Groups() {
  const [groups, setGroups] = useState([]);
  const [loading, setLoading] = useState(true);
  const [createOpen, setCreateOpen] = useState(false);
  const [search, setSearch] = useState('');

  const fetchData = useCallback(async () => {
    try {
      const grpRes = await getGroupsApi();
      setGroups(grpRes.data.groups || []);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to load groups');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const filteredGroups = groups.filter((g) =>
    g.name.toLowerCase().includes(search.trim().toLowerCase())
  );

  if (loading) return <Loader label="Loading your groups..." />;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <span className="nb-badge bg-peach text-ink mb-2">SHARED LEDGERS</span>
          <h1 className="font-serif text-3xl sm:text-4xl font-bold">
            The people you split life with.
          </h1>
          <p className="text-sm text-muted mt-1">
            Manage expense-sharing groups and member roles.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setCreateOpen(true)}
          className="nb-btn bg-coral text-ink"
        >
          <Plus className="w-4 h-4" /> Create Group
        </button>
      </div>

      {groups.length > 0 && (
        <div className="nb-card p-3 flex items-center gap-3">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search groups by name..."
            className="nb-input"
          />
        </div>
      )}

      {filteredGroups.length === 0 ? (
        <EmptyState
          icon={Users}
          title="No groups found"
          description="Create a group for your trip, apartment, or friends to start splitting expenses."
          action={
            <button
              type="button"
              onClick={() => setCreateOpen(true)}
              className="nb-btn bg-coral text-ink"
            >
              Create Your First Group
            </button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredGroups.map((grp, idx) => {
            const net = grp.myNetBalancePaise || 0;
            const headerBg = HEADER_COLORS[idx % HEADER_COLORS.length];
            return (
              <Link
                key={grp._id}
                to={`/groups/${grp._id}`}
                className="nb-card overflow-hidden flex flex-col justify-between hover:-translate-x-[1px] hover:-translate-y-[1px] transition-transform"
              >
                <div>
                  <div className={`${headerBg} px-5 py-3 border-b-2 border-ink flex items-center justify-between text-ink`}>
                    <span className="nb-badge bg-paper text-ink">{grp.category}</span>
                    <span className="font-mono text-xs font-bold uppercase">
                      {grp.memberCount} {grp.memberCount === 1 ? 'member' : 'members'}
                    </span>
                  </div>
                  <div className="p-5">
                    <h3 className="font-serif text-xl font-bold">{grp.name}</h3>
                    {grp.description && (
                      <p className="text-xs text-muted mt-1 line-clamp-2">{grp.description}</p>
                    )}
                    <p className="font-mono text-xs text-muted mt-3 uppercase">
                      Total Spend:{' '}
                      <strong className="text-ink dark:text-[#F3F0E6] tabular-nums">
                        {formatINR(grp.totalExpensePaise || 0)}
                      </strong>
                    </p>
                  </div>
                </div>

                <div className="px-5 py-3.5 border-t-[1.5px] border-ink/20 dark:border-[#E5E0D5]/20 flex items-center justify-between">
                  <div>
                    <p className="font-mono text-[10px] uppercase text-muted">Your Balance</p>
                    <span
                      className={`nb-badge mt-1 tabular-nums ${
                        net > 0
                          ? 'bg-mint text-ink'
                          : net < 0
                          ? 'bg-coral text-ink'
                          : 'bg-cream text-ink'
                      }`}
                    >
                      {net > 0 ? `+${formatINR(net)}` : formatINR(net)}
                    </span>
                  </div>
                  <span className="font-mono text-xs font-bold uppercase inline-flex items-center gap-1">
                    Open <ArrowRight className="w-3.5 h-3.5" />
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
      )}

      <CreateGroupModal
        isOpen={createOpen}
        onClose={() => setCreateOpen(false)}
        onCreated={fetchData}
      />
    </div>
  );
}
