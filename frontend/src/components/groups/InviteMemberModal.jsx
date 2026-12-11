import React, { useState } from 'react';
import toast from 'react-hot-toast';
import { QRCodeSVG } from 'qrcode.react';
import { Copy, Mail, UserPlus } from 'lucide-react';
import Modal from '../common/Modal';
import { createInvitationApi, addGroupMemberApi } from '../../services/groups.api';

export default function InviteMemberModal({ isOpen, onClose, groupId, onAdded }) {
  const [email, setEmail] = useState('');
  const [mode, setMode] = useState('invite'); // 'invite' | 'direct'
  const [submitting, setSubmitting] = useState(false);
  const [inviteResult, setInviteResult] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email.trim()) return toast.error('Email is required');
    setSubmitting(true);
    try {
      if (mode === 'invite') {
        const res = await createInvitationApi({ groupId, invitedEmail: email.trim() });
        setInviteResult(res.data);
        toast.success('Invitation generated and sent!');
      } else {
        const res = await addGroupMemberApi(groupId, { email: email.trim() });
        toast.success('Member added to group!');
        onAdded?.(res.data.group);
        setEmail('');
        onClose();
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Action failed');
    } finally {
      setSubmitting(false);
    }
  };

  const copyLink = () => {
    if (!inviteResult?.inviteUrl) return;
    navigator.clipboard.writeText(inviteResult.inviteUrl);
    toast.success('Invite link copied');
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={() => {
        setInviteResult(null);
        onClose();
      }}
      title="Invite or Add Member"
    >
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-slate-100 dark:bg-slate-800">
          <button
            type="button"
            onClick={() => setMode('invite')}
            className={`py-2 rounded-lg text-xs font-medium flex items-center justify-center gap-1.5 ${
              mode === 'invite'
                ? 'bg-white dark:bg-slate-700 shadow-sm text-indigo-600 dark:text-indigo-300'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            <Mail className="w-3.5 h-3.5" /> Email &amp; QR Invite
          </button>
          <button
            type="button"
            onClick={() => setMode('direct')}
            className={`py-2 rounded-lg text-xs font-medium flex items-center justify-center gap-1.5 ${
              mode === 'direct'
                ? 'bg-white dark:bg-slate-700 shadow-sm text-indigo-600 dark:text-indigo-300'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            <UserPlus className="w-3.5 h-3.5" /> Add Registered User
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-1">Member Email</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="friend@example.com"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium disabled:opacity-60"
          >
            {submitting
              ? 'Processing...'
              : mode === 'invite'
              ? 'Send Invitation & Generate QR'
              : 'Add Member Immediately'}
          </button>
        </form>

        {inviteResult && (
          <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 flex flex-col items-center gap-3">
            <p className="text-xs font-medium text-slate-600 dark:text-slate-300">
              Scan QR or share this secure invitation link
            </p>
            <div className="p-3 bg-white rounded-xl">
              <QRCodeSVG value={inviteResult.inviteUrl} size={140} />
            </div>
            <div className="w-full flex items-center gap-2">
              <input
                type="text"
                readOnly
                value={inviteResult.inviteUrl}
                className="flex-1 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
              />
              <button
                type="button"
                onClick={copyLink}
                className="p-2 rounded-lg bg-indigo-50 text-indigo-600 hover:bg-indigo-100"
                title="Copy link"
              >
                <Copy className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>
    </Modal>
  );
}
