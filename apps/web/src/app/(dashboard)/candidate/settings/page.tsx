'use client';

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { motion, AnimatePresence } from 'framer-motion';
import { Lock, Loader2, Save, Shield, Bell, Trash2, Check, AlertTriangle, X } from 'lucide-react';
import { useMutation } from '@tanstack/react-query';
import { apiClient } from '@/lib/api';
import { toast } from 'sonner';
import { useAuthStore } from '@/store/auth.store';
import { useLogout } from '@/hooks/use-auth';
import { cn } from '@/lib/utils';

const NOTIF_STORAGE_KEY = 'ia_candidate_notif_prefs';

const DEFAULT_PREFS = {
  applicationUpdates: true,
  interviewAlerts: true,
  newMatches: true,
  offerReceived: true,
};

function loadPrefs() {
  if (typeof window === 'undefined') return DEFAULT_PREFS;
  try {
    const s = localStorage.getItem(NOTIF_STORAGE_KEY);
    return s ? { ...DEFAULT_PREFS, ...JSON.parse(s) } : DEFAULT_PREFS;
  } catch {
    return DEFAULT_PREFS;
  }
}

function useChangePassword() {
  return useMutation({
    mutationFn: (data: { currentPassword: string; newPassword: string }) =>
      apiClient.patch('/users/me/password', data),
    onSuccess: () => toast.success('Password changed successfully'),
    onError: (err: any) => toast.error(err.response?.data?.message ?? 'Failed to change password'),
  });
}

function useDeleteAccount() {
  return useMutation({
    mutationFn: () => apiClient.delete('/users/me'),
  });
}

const TABS = ['Security', 'Notifications', 'Danger Zone'] as const;

export default function SettingsPage() {
  const [tab, setTab] = useState<typeof TABS[number]>('Security');
  const [prefs, setPrefs] = useState(loadPrefs);
  const [prefsSaved, setPrefsSaved] = useState(false);
  const { clearAuth } = useAuthStore();

  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [deleteInput, setDeleteInput] = useState('');
  const changePassword = useChangePassword();
  const deleteAccount = useDeleteAccount();
  const logout = useLogout();
  const {
    register,
    handleSubmit,
    reset,
    watch,
    formState: { errors },
  } = useForm<{ currentPassword: string; newPassword: string; confirmPassword: string }>();

  const newPwd = watch('newPassword');

  const onChangePassword = handleSubmit((data) => {
    changePassword.mutate(
      { currentPassword: data.currentPassword, newPassword: data.newPassword },
      { onSuccess: () => reset() }
    );
  });

  const togglePref = (key: keyof typeof DEFAULT_PREFS) =>
    setPrefs((p) => ({ ...p, [key]: !p[key] }));

  const savePrefs = () => {
    localStorage.setItem(NOTIF_STORAGE_KEY, JSON.stringify(prefs));
    setPrefsSaved(true);
    toast.success('Notification preferences saved');
    setTimeout(() => setPrefsSaved(false), 2000);
  };

  const handleDeleteAccount = () => {
    deleteAccount.mutate(undefined, {
      onSuccess: () => {
        toast.success('Account deactivated. Signing you out…');
        setDeleteConfirmOpen(false);
        setTimeout(() => logout(), 1200);
      },
      onError: (err: any) => toast.error(err.response?.data?.message ?? 'Failed to delete account'),
    });
  };

  return (
    <>
    <AnimatePresence>
      {deleteConfirmOpen && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
          onClick={() => setDeleteConfirmOpen(false)}>
          <motion.div initial={{ scale: 0.95, y: 16 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.95, y: 16 }}
            className="bg-white rounded-2xl shadow-xl w-full max-w-md p-6"
            onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2 text-red-600">
                <AlertTriangle className="w-5 h-5" />
                <h3 className="text-base font-bold">Delete Account</h3>
              </div>
              <button onClick={() => setDeleteConfirmOpen(false)} className="p-1 rounded hover:bg-surface-100">
                <X className="w-4 h-4 text-surface-400" />
              </button>
            </div>
            <p className="text-sm text-surface-600 mb-4">
              This will permanently deactivate your account and all data. This action <strong>cannot be undone</strong>.
            </p>
            <p className="text-xs text-surface-500 mb-2">Type <strong>DELETE</strong> to confirm:</p>
            <input
              className="ia-input w-full mb-4"
              placeholder="Type DELETE"
              value={deleteInput}
              onChange={(e) => setDeleteInput(e.target.value)}
            />
            <div className="flex gap-3">
              <button onClick={() => setDeleteConfirmOpen(false)} className="flex-1 py-2 text-sm text-surface-600 border border-surface-200 rounded-lg hover:bg-surface-50">
                Cancel
              </button>
              <button
                onClick={handleDeleteAccount}
                disabled={deleteInput !== 'DELETE' || deleteAccount.isPending}
                className="flex-1 py-2 text-sm font-semibold bg-red-500 text-white rounded-lg hover:bg-red-600 disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center gap-2"
              >
                {deleteAccount.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Trash2 className="w-4 h-4" />}
                Delete Account
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
    <div className="max-w-2xl">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-navy-800">Settings</h1>
        <p className="text-surface-500 mt-1">Manage your account security and preferences</p>
      </div>

      <div className="flex gap-1 bg-surface-100 rounded-xl p-1 mb-6 w-fit">
        {TABS.map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={cn(
              'px-4 py-2 rounded-lg text-sm font-medium transition-all',
              tab === t ? 'bg-white text-navy-800 shadow-sm' : 'text-surface-500 hover:text-surface-700'
            )}
          >
            {t}
          </button>
        ))}
      </div>

      {tab === 'Security' && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
          <div className="ia-card p-6">
            <div className="flex items-center gap-2 mb-5">
              <Lock className="w-5 h-5 text-navy-700" />
              <h2 className="text-base font-bold text-navy-800">Change Password</h2>
            </div>
            <form onSubmit={onChangePassword} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-surface-600 mb-1">Current Password</label>
                <input
                  {...register('currentPassword', { required: 'Current password is required' })}
                  type="password"
                  className="ia-input w-full"
                  placeholder="Enter current password"
                />
                {errors.currentPassword && <p className="text-xs text-red-500 mt-1">{errors.currentPassword.message}</p>}
              </div>
              <div>
                <label className="block text-xs font-medium text-surface-600 mb-1">New Password</label>
                <input
                  {...register('newPassword', {
                    required: 'New password is required',
                    minLength: { value: 8, message: 'Password must be at least 8 characters' },
                  })}
                  type="password"
                  className="ia-input w-full"
                  placeholder="Enter new password"
                />
                {errors.newPassword && <p className="text-xs text-red-500 mt-1">{errors.newPassword.message}</p>}
              </div>
              <div>
                <label className="block text-xs font-medium text-surface-600 mb-1">Confirm New Password</label>
                <input
                  {...register('confirmPassword', {
                    required: 'Please confirm your password',
                    validate: (v) => v === newPwd || 'Passwords do not match',
                  })}
                  type="password"
                  className="ia-input w-full"
                  placeholder="Confirm new password"
                />
                {errors.confirmPassword && <p className="text-xs text-red-500 mt-1">{errors.confirmPassword.message}</p>}
              </div>
              <button type="submit" disabled={changePassword.isPending} className="btn-primary flex items-center gap-2 px-6 py-2.5">
                {changePassword.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                Update Password
              </button>
            </form>
          </div>
        </motion.div>
      )}

      {tab === 'Notifications' && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
          <div className="ia-card p-6">
            <div className="flex items-center gap-2 mb-5">
              <Bell className="w-5 h-5 text-navy-700" />
              <h2 className="text-base font-bold text-navy-800">Notification Preferences</h2>
            </div>
            <div className="space-y-4">
              {([
                { key: 'applicationUpdates' as const, label: 'Application status updates', description: 'Get notified when your application status changes' },
                { key: 'interviewAlerts' as const, label: 'New interview scheduled', description: 'Receive alerts when an employer schedules an interview' },
                { key: 'newMatches' as const, label: 'New job matches', description: 'Weekly digest of new opportunities matching your profile' },
                { key: 'offerReceived' as const, label: 'Offer received', description: 'Immediate notification when you receive an offer' },
              ]).map((item) => (
                <div key={item.key} className="flex items-start justify-between gap-4 py-3 border-b border-surface-100 last:border-0">
                  <div>
                    <div className="text-sm font-medium text-navy-800">{item.label}</div>
                    <div className="text-xs text-surface-500 mt-0.5">{item.description}</div>
                  </div>
                  <button
                    onClick={() => togglePref(item.key)}
                    className={cn(
                      'relative inline-flex items-center w-9 h-5 rounded-full shrink-0 transition-colors',
                      prefs[item.key] ? 'bg-crimson-500' : 'bg-surface-200'
                    )}
                  >
                    <span className={cn(
                      'absolute top-0.5 w-4 h-4 rounded-full bg-white shadow transition-transform',
                      prefs[item.key] ? 'translate-x-4' : 'translate-x-0.5'
                    )} />
                  </button>
                </div>
              ))}
            </div>
            <button
              onClick={savePrefs}
              className={cn('btn-primary flex items-center gap-2 px-6 py-2.5 mt-5 transition-colors', prefsSaved && 'bg-green-600 hover:bg-green-700')}
            >
              {prefsSaved ? <><Check className="w-4 h-4" /> Saved!</> : <><Save className="w-4 h-4" /> Save Preferences</>}
            </button>
          </div>
        </motion.div>
      )}

      {tab === 'Danger Zone' && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
          <div className="ia-card p-6 border border-red-100">
            <div className="flex items-center gap-2 mb-5">
              <Shield className="w-5 h-5 text-red-500" />
              <h2 className="text-base font-bold text-red-600">Danger Zone</h2>
            </div>
            <div className="space-y-4">
              <div className="flex items-start justify-between gap-4 p-4 bg-red-50 rounded-xl">
                <div>
                  <div className="text-sm font-semibold text-navy-800">Delete Account</div>
                  <p className="text-xs text-surface-500 mt-1">
                    Permanently delete your account and all associated data. This action cannot be undone.
                  </p>
                </div>
                <button
                  onClick={() => { setDeleteInput(''); setDeleteConfirmOpen(true); }}
                  className="shrink-0 flex items-center gap-2 px-4 py-2 bg-red-500 text-white text-sm font-semibold rounded-lg hover:bg-red-600 transition-colors"
                >
                  <Trash2 className="w-4 h-4" />
                  Delete
                </button>
              </div>
            </div>
          </div>
        </motion.div>
      )}
    </div>
    </>
  );
}
