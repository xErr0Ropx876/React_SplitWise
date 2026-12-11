import React, { useState } from 'react';
import toast from 'react-hot-toast';
import { Camera } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import {
  updateProfileApi,
  changePasswordApi,
  uploadProfileImageApi,
} from '../services/auth.api';

export default function Profile() {
  const { user, updateUser } = useAuth();
  const [name, setName] = useState(user?.name || '');
  const [savingProfile, setSavingProfile] = useState(false);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [savingPassword, setSavingPassword] = useState(false);

  const handleUpdateProfile = async (e) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const res = await updateProfileApi({ name });
      updateUser(res.data.user);
      toast.success('Profile updated');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Update failed');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleImageUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const formData = new FormData();
    formData.append('image', file);
    try {
      const res = await uploadProfileImageApi(formData);
      updateUser(res.data.user);
      toast.success('Profile photo updated');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Image upload failed');
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    setSavingPassword(true);
    try {
      await changePasswordApi({ currentPassword, newPassword });
      toast.success('Password changed successfully');
      setCurrentPassword('');
      setNewPassword('');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Password change failed');
    } finally {
      setSavingPassword(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div>
        <span className="nb-badge bg-lavender text-ink mb-2">ACCOUNT</span>
        <h1 className="font-serif text-3xl sm:text-4xl font-bold">Profile</h1>
      </div>

      <div className="nb-card p-6 flex items-center gap-5">
        <div className="relative">
          {user?.profileImage ? (
            <img
              src={user.profileImage}
              alt={user.name}
              className="w-20 h-20 rounded-[4px] object-cover border-2 border-ink"
            />
          ) : (
            <div className="w-20 h-20 rounded-[4px] bg-butter border-2 border-ink text-ink flex items-center justify-center font-serif text-3xl font-bold">
              {user?.name?.charAt(0)?.toUpperCase()}
            </div>
          )}
          <label className="absolute -bottom-2 -right-2 p-1.5 rounded-[4px] border-2 border-ink bg-coral text-ink cursor-pointer shadow-nb-sm">
            <Camera className="w-3.5 h-3.5" />
            <input type="file" accept="image/*" className="hidden" onChange={handleImageUpload} />
          </label>
        </div>
        <div>
          <h2 className="font-serif text-2xl font-bold">{user?.name}</h2>
          <p className="font-mono text-xs text-muted">{user?.email}</p>
          {user?.isVerified && (
            <span className="nb-badge bg-mint text-ink mt-2">EMAIL VERIFIED</span>
          )}
        </div>
      </div>

      <div className="nb-card p-6">
        <h3 className="font-serif text-xl font-bold mb-4">Personal Details</h3>
        <form onSubmit={handleUpdateProfile} className="space-y-4">
          <div>
            <label className="block font-mono text-xs font-bold uppercase mb-1">Full Name</label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="nb-input"
            />
          </div>
          <button type="submit" disabled={savingProfile} className="nb-btn bg-coral text-ink">
            {savingProfile ? 'Saving...' : 'Save Changes'}
          </button>
        </form>
      </div>

      <div className="nb-card p-6">
        <h3 className="font-serif text-xl font-bold mb-4">Change Password</h3>
        <form onSubmit={handleChangePassword} className="space-y-4">
          <div>
            <label className="block font-mono text-xs font-bold uppercase mb-1">
              Current Password
            </label>
            <input
              type="password"
              required
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className="nb-input"
            />
          </div>
          <div>
            <label className="block font-mono text-xs font-bold uppercase mb-1">New Password</label>
            <input
              type="password"
              required
              minLength={8}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="nb-input"
            />
          </div>
          <button type="submit" disabled={savingPassword} className="nb-btn bg-butter text-ink">
            {savingPassword ? 'Updating...' : 'Update Password'}
          </button>
        </form>
      </div>
    </div>
  );
}
