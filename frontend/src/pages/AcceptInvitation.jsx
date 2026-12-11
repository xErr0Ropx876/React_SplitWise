import React, { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Check, X, Users } from 'lucide-react';
import { acceptInvitationApi, rejectInvitationApi } from '../services/groups.api';

export default function AcceptInvitation() {
  const { token } = useParams();
  const navigate = useNavigate();
  const [submitting, setSubmitting] = useState(false);

  const handleAction = async (action) => {
    setSubmitting(true);
    try {
      if (action === 'accept') {
        const res = await acceptInvitationApi(token);
        toast.success(res.message || 'Joined group!');
        navigate(`/groups/${res.data.groupId}`);
      } else {
        await rejectInvitationApi(token);
        toast.success('Invitation declined');
        navigate('/groups');
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to process invitation');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-md mx-auto mt-12 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-8 text-center shadow-sm">
      <div className="w-12 h-12 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center mx-auto mb-4">
        <Users className="w-6 h-6" />
      </div>
      <h1 className="text-xl font-bold">Group Invitation</h1>
      <p className="text-sm text-slate-500 mt-2">
        You have been invited to join a SplitWise+ expense group.
      </p>

      <div className="flex gap-3 mt-6">
        <button
          type="button"
          disabled={submitting}
          onClick={() => handleAction('accept')}
          className="flex-1 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-medium inline-flex items-center justify-center gap-1.5"
        >
          <Check className="w-4 h-4" /> Accept
        </button>
        <button
          type="button"
          disabled={submitting}
          onClick={() => handleAction('reject')}
          className="flex-1 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-medium inline-flex items-center justify-center gap-1.5"
        >
          <X className="w-4 h-4" /> Decline
        </button>
      </div>
    </div>
  );
}
