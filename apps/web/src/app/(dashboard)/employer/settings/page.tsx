'use client';

import { useEffect, useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { motion, AnimatePresence } from 'framer-motion';
import { AlertTriangle, Bell, BriefcaseBusiness, CheckCircle2, CreditCard, Loader2, Lock, Save, Settings, Shield, Trash2, X } from 'lucide-react';
import { useMutation } from '@tanstack/react-query';
import { apiClient } from '@/lib/api';
import { useMyUserProfile, useUpdateMyUserProfile } from '@/hooks/use-user-profile';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { PhoneInput } from '@/components/shared/phone-input';

const TABS = [
  { id: 'account', label: 'Account', icon: Settings },
  { id: 'notifications', label: 'Notifications', icon: Bell },
  { id: 'security', label: 'Security', icon: Shield },
  { id: 'billing', label: 'Billing', icon: CreditCard },
  { id: 'danger', label: 'Danger Zone', icon: AlertTriangle },
] as const;

const PREFS_STORAGE_KEY = 'ia_employer_notif_prefs';
const DEFAULT_PREFS = {
  newApplication: true,
  statusUpdates: true,
  interviewReminders: true,
  driveConfirmations: false,
  weeklyReport: false,
};

type AccountFormValues = {
  fullName: string;
  workEmail: string;
  phone: string;
  designation: string;
  location: string;
};

function loadPrefs() {
  if (typeof window === 'undefined') return DEFAULT_PREFS;
  try {
    const stored = localStorage.getItem(PREFS_STORAGE_KEY);
    return stored ? { ...DEFAULT_PREFS, ...JSON.parse(stored) } : DEFAULT_PREFS;
  } catch {
    return DEFAULT_PREFS;
  }
}

function Toggle({ enabled, onChange }: { enabled: boolean; onChange: () => void }) {
  return (
    <button onClick={onChange} className={cn('relative mt-0.5 h-5 w-10 shrink-0 rounded-full transition-colors', enabled ? 'bg-navy-800' : 'bg-surface-200')}>
      <div className={cn('absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition-transform', enabled ? 'translate-x-5' : 'translate-x-1')} />
    </button>
  );
}

function useChangePassword() {
  return useMutation({
    mutationFn: (data: { currentPassword: string; newPassword: string }) => apiClient.patch('/users/me/password', data),
    onSuccess: () => toast.success('Password changed successfully'),
    onError: (err: any) => toast.error(err?.response?.data?.message ?? 'Failed to change password'),
  });
}

function useRequestAccountDeletion() {
  return useMutation({
    mutationFn: (data: { note?: string }) => apiClient.post('/users/me/account-deletion-request', data),
    onSuccess: (response: any) => toast.success(response?.message ?? response?.data?.message ?? 'Deletion request sent to admin'),
    onError: (err: any) => toast.error(err?.response?.data?.message ?? 'Failed to send deletion request'),
  });
}

export default function EmployerSettingsPage() {
  const [tab, setTab] = useState<(typeof TABS)[number]['id']>('account');
  const [toastMessage, setToastMessage] = useState('');
  const [notifications, setNotifications] = useState(loadPrefs);
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [deleteInput, setDeleteInput] = useState('');
  const [deleteReason, setDeleteReason] = useState('');
  const { data: profileResponse, isLoading } = useMyUserProfile();
  const updateProfile = useUpdateMyUserProfile();
  const changePassword = useChangePassword();
  const requestAccountDeletion = useRequestAccountDeletion();
  const userData = (profileResponse as any)?.data ?? profileResponse ?? {};
  const roleProfile = useMemo(
    () =>
      userData?.employerProfile ??
      userData?.recruiterProfile ??
      userData?.candidateProfile ??
      userData?.instituteProfile ??
      {},
    [userData],
  );

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    watch,
    formState: { errors },
  } = useForm<AccountFormValues>({
    defaultValues: {
      fullName: '',
      workEmail: '',
      phone: '',
      designation: '',
      location: '',
    },
  });

  const {
    register: registerPassword,
    handleSubmit: handlePasswordSubmit,
    reset: resetPassword,
    watch: watchPassword,
    formState: { errors: passwordErrors },
  } = useForm<{ currentPassword: string; newPassword: string; confirmPassword: string }>();

  useEffect(() => {
    const fullName = [userData?.firstName, userData?.lastName].filter(Boolean).join(' ').trim();
    reset({
      fullName,
      workEmail: userData?.email ?? '',
      phone: userData?.phone ?? '',
      designation:
        roleProfile?.headline ??
        roleProfile?.designation ??
        roleProfile?.additionalInfo?.designation ??
        userData?.additionalInfo?.designation ??
        userData?.metadata?.designation ??
        '',
      location:
        roleProfile?.currentLocation ??
        userData?.currentLocation ??
        userData?.metadata?.currentLocation ??
        '',
    });
  }, [reset, roleProfile, userData]);

  const showToast = (message: string) => {
    setToastMessage(message);
    setTimeout(() => setToastMessage(''), 2500);
  };

  const handleSaveNotifications = () => {
    localStorage.setItem(PREFS_STORAGE_KEY, JSON.stringify(notifications));
    showToast('Notification settings saved');
  };

  const onSaveAccount = handleSubmit((values) => {
    const [firstName, ...restName] = values.fullName.trim().split(/\s+/).filter(Boolean);
    const lastName = restName.join(' ');

    updateProfile.mutate(
      {
        firstName: firstName || '',
        lastName: lastName || '',
        email: values.workEmail.trim().toLowerCase(),
        phone: values.phone.trim() || null,
        designation: values.designation.trim() || null,
        headline: values.designation.trim() || null,
        currentLocation: values.location.trim() || null,
        additionalInfo: {
          ...(roleProfile?.additionalInfo ?? userData?.additionalInfo ?? {}),
          designation: values.designation.trim() || null,
        },
      },
      {
        onSuccess: () => showToast('Account settings updated'),
      },
    );
  });

  const watchedPhone = watch('phone');

  const onChangePassword = handlePasswordSubmit((values) => {
    changePassword.mutate(
      {
        currentPassword: values.currentPassword,
        newPassword: values.newPassword,
      },
      {
        onSuccess: () => {
          resetPassword();
          showToast('Password updated successfully');
        },
      },
    );
  });

  const newPassword = watchPassword('newPassword');

  if (isLoading) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-surface-400" />
      </div>
    );
  }

  return (
    <>
      <AnimatePresence>
        {toastMessage && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="fixed right-6 top-6 z-50 flex items-center gap-2 rounded-xl bg-green-600 px-4 py-3 text-sm font-semibold text-white shadow-lg"
          >
            <CheckCircle2 className="h-4 w-4" />
            {toastMessage}
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {deleteConfirmOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
            onClick={() => setDeleteConfirmOpen(false)}
          >
            <motion.div
              initial={{ scale: 0.96, y: 16 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.96, y: 16 }}
              className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl"
              onClick={(event) => event.stopPropagation()}
            >
              <div className="mb-4 flex items-center justify-between">
                <div className="flex items-center gap-2 text-red-600">
                  <AlertTriangle className="h-5 w-5" />
                  <h3 className="text-base font-bold">Request Account Deletion</h3>
                </div>
                <button onClick={() => setDeleteConfirmOpen(false)} className="rounded p-1 hover:bg-surface-100">
                  <X className="h-4 w-4 text-surface-400" />
                </button>
              </div>
              <p className="mb-4 text-sm text-surface-600">
                Employer account direct delete nahi hoga. Ye request admin queue me jayegi, aur admin approve karega tab account deactivate hoga.
              </p>
              <label className="mb-1.5 block text-xs font-medium text-surface-600">Reason for deletion</label>
              <textarea
                value={deleteReason}
                onChange={(event) => setDeleteReason(event.target.value)}
                rows={4}
                className="mb-4 w-full resize-none rounded-lg border border-surface-200 px-3 py-2 text-sm outline-none transition-colors focus:border-navy-400"
                placeholder="Tell admin why this employer account should be deleted"
              />
              <p className="mb-2 text-xs text-surface-500">Type <strong>DELETE</strong> to confirm request:</p>
              <input
                value={deleteInput}
                onChange={(event) => setDeleteInput(event.target.value)}
                className="mb-4 w-full rounded-lg border border-surface-200 px-3 py-2 text-sm outline-none transition-colors focus:border-navy-400"
                placeholder="Type DELETE"
              />
              <div className="flex gap-3">
                <button
                  onClick={() => setDeleteConfirmOpen(false)}
                  className="flex-1 rounded-lg border border-surface-200 py-2 text-sm text-surface-600 hover:bg-surface-50"
                >
                  Cancel
                </button>
                <button
                  onClick={() => {
                    requestAccountDeletion.mutate(
                      { note: deleteReason.trim() || undefined },
                      {
                        onSuccess: () => {
                          setDeleteConfirmOpen(false);
                          setDeleteInput('');
                          setDeleteReason('');
                          showToast('Deletion request sent to admin');
                        },
                      },
                    );
                  }}
                  disabled={deleteInput !== 'DELETE' || requestAccountDeletion.isPending}
                  className="flex flex-1 items-center justify-center gap-2 rounded-lg bg-red-500 py-2 text-sm font-semibold text-white hover:bg-red-600 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  {requestAccountDeletion.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
                  Send Request
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="mb-6">
        <h1 className="text-xl font-bold text-navy-900">Settings</h1>
        <p className="mt-0.5 text-sm text-surface-500">Manage your employer account and hiring preferences</p>
      </div>

      <div className="flex gap-6">
        <div className="w-48 shrink-0">
          <div className="ia-card p-2">
            {TABS.map((item) => (
              <button
                key={item.id}
                onClick={() => setTab(item.id)}
                className={cn(
                  'flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
                  tab === item.id ? 'bg-navy-800 text-white' : 'text-surface-600 hover:bg-surface-100',
                )}
              >
                <item.icon className="h-4 w-4" />
                {item.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex-1">
          {tab === 'account' && (
            <div className="ia-card p-6">
              <div className="mb-5 flex items-center gap-2">
                <BriefcaseBusiness className="h-4 w-4 text-navy-700" />
                <h2 className="section-title text-base">Employer Account</h2>
              </div>
              <form onSubmit={onSaveAccount} className="space-y-4">
                <div>
                  <label className="mb-1.5 block text-sm font-medium text-surface-700">Full Name</label>
                  <input
                    {...register('fullName', { required: 'Full name is required' })}
                    className="w-full rounded-lg border border-surface-200 px-3 py-2 text-sm outline-none transition-colors focus:border-navy-400"
                    placeholder="Enter full name"
                  />
                  {errors.fullName && <p className="mt-1 text-xs text-red-500">{errors.fullName.message}</p>}
                </div>

                <div>
                  <label className="mb-1.5 block text-sm font-medium text-surface-700">Work Email</label>
                  <input
                    {...register('workEmail', {
                      required: 'Work email is required',
                      pattern: {
                        value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
                        message: 'Enter a valid work email',
                      },
                    })}
                    className="w-full rounded-lg border border-surface-200 px-3 py-2 text-sm outline-none transition-colors focus:border-navy-400"
                  />
                  {errors.workEmail && <p className="mt-1 text-xs text-red-500">{errors.workEmail.message}</p>}
                </div>

                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  <div>
                    <label className="mb-1.5 block text-sm font-medium text-surface-700">Phone Number</label>
                    <input type="hidden" {...register('phone')} />
                    <PhoneInput
                      value={watchedPhone}
                      onChange={(value) => setValue('phone', value, { shouldDirty: true })}
                      wrapperClassName="w-full"
                      selectClassName="bg-white"
                      inputClassName="w-full"
                      placeholder="98765 43210"
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-sm font-medium text-surface-700">Designation</label>
                    <input
                      {...register('designation')}
                      className="w-full rounded-lg border border-surface-200 px-3 py-2 text-sm outline-none transition-colors focus:border-navy-400"
                      placeholder="e.g. Talent Acquisition Lead"
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-1.5 block text-sm font-medium text-surface-700">Location</label>
                  <input
                    {...register('location')}
                    className="w-full rounded-lg border border-surface-200 px-3 py-2 text-sm outline-none transition-colors focus:border-navy-400"
                    placeholder="e.g. Bengaluru, Karnataka"
                  />
                </div>

                <button type="submit" disabled={updateProfile.isPending} className="btn-primary flex items-center gap-2 text-sm">
                  {updateProfile.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                  Save Changes
                </button>
              </form>
            </div>
          )}

          {tab === 'notifications' && (
            <div className="ia-card space-y-5 p-6">
              <h2 className="section-title text-base">Notification Preferences</h2>
              {([
                { key: 'newApplication' as const, label: 'New Application Received', desc: 'Get notified when candidates apply to your jobs' },
                { key: 'statusUpdates' as const, label: 'Pipeline Status Updates', desc: 'Keep your hiring team updated on status changes' },
                { key: 'interviewReminders' as const, label: 'Interview Reminders', desc: 'Receive reminders before scheduled interviews' },
                { key: 'driveConfirmations' as const, label: 'Campus Drive Confirmations', desc: 'Institute confirmations and updates' },
                { key: 'weeklyReport' as const, label: 'Weekly Hiring Report', desc: 'A weekly summary of jobs, views, and applications' },
              ]).map((item) => (
                <div key={item.key} className="flex items-start justify-between gap-4">
                  <div>
                    <div className="text-sm font-semibold text-navy-800">{item.label}</div>
                    <div className="mt-0.5 text-xs text-surface-500">{item.desc}</div>
                  </div>
                  <Toggle enabled={notifications[item.key]} onChange={() => setNotifications((prev) => ({ ...prev, [item.key]: !prev[item.key] }))} />
                </div>
              ))}
              <button onClick={handleSaveNotifications} className="btn-primary flex items-center gap-2 text-sm">
                <Save className="h-4 w-4" />
                Save Preferences
              </button>
            </div>
          )}

          {tab === 'security' && (
            <div className="ia-card p-6">
              <div className="mb-5 flex items-center gap-2">
                <Lock className="h-4 w-4 text-navy-700" />
                <h2 className="section-title text-base">Security</h2>
              </div>
              <form onSubmit={onChangePassword} className="space-y-4">
                <div>
                  <label className="mb-1.5 block text-sm font-medium text-surface-700">Current Password</label>
                  <input
                    {...registerPassword('currentPassword', { required: 'Current password is required' })}
                    type="password"
                    className="w-full rounded-lg border border-surface-200 px-3 py-2 text-sm outline-none transition-colors focus:border-navy-400"
                  />
                  {passwordErrors.currentPassword && <p className="mt-1 text-xs text-red-500">{passwordErrors.currentPassword.message}</p>}
                </div>
                <div>
                  <label className="mb-1.5 block text-sm font-medium text-surface-700">New Password</label>
                  <input
                    {...registerPassword('newPassword', {
                      required: 'New password is required',
                      minLength: { value: 8, message: 'Password must be at least 8 characters' },
                    })}
                    type="password"
                    className="w-full rounded-lg border border-surface-200 px-3 py-2 text-sm outline-none transition-colors focus:border-navy-400"
                  />
                  {passwordErrors.newPassword && <p className="mt-1 text-xs text-red-500">{passwordErrors.newPassword.message}</p>}
                </div>
                <div>
                  <label className="mb-1.5 block text-sm font-medium text-surface-700">Confirm New Password</label>
                  <input
                    {...registerPassword('confirmPassword', {
                      required: 'Please confirm your password',
                      validate: (value) => value === newPassword || 'Passwords do not match',
                    })}
                    type="password"
                    className="w-full rounded-lg border border-surface-200 px-3 py-2 text-sm outline-none transition-colors focus:border-navy-400"
                  />
                  {passwordErrors.confirmPassword && <p className="mt-1 text-xs text-red-500">{passwordErrors.confirmPassword.message}</p>}
                </div>
                <button type="submit" disabled={changePassword.isPending} className="btn-primary flex items-center gap-2 text-sm">
                  {changePassword.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                  Update Password
                </button>
              </form>
            </div>
          )}

          {tab === 'billing' && (
            <div className="ia-card space-y-4 p-6">
              <h2 className="section-title text-base">Billing & Plan</h2>
              <div className="rounded-xl bg-navy-800 p-4 text-white">
                <div className="mb-1 text-xs font-bold uppercase tracking-wider text-white/50">Current Plan</div>
                <div className="text-xl font-bold">ENTERPRISE</div>
                <div className="mt-1 text-sm text-white/60">Unlimited job posts, employer team workflows, and hiring analytics</div>
              </div>
              <div className="rounded-lg border border-surface-200 p-4 text-sm text-surface-500">
                Billing actions can stay here. Your employer account details above are now fully editable and synced.
              </div>
            </div>
          )}

          {tab === 'danger' && (
            <div className="ia-card space-y-4 border border-red-100 p-6">
              <div className="flex items-center gap-2">
                <AlertTriangle className="h-4 w-4 text-red-600" />
                <h2 className="section-title text-base text-red-600">Danger Zone</h2>
              </div>
              <div className="rounded-xl bg-red-50 p-4">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <div className="text-sm font-semibold text-navy-900">Delete Employer Account</div>
                    <p className="mt-1 text-xs text-surface-600">
                      Request admin review for account deletion. Admin approve karega tabhi employer account deactivate hoga.
                    </p>
                  </div>
                  <button
                    onClick={() => {
                      setDeleteInput('');
                      setDeleteReason('');
                      setDeleteConfirmOpen(true);
                    }}
                    className="flex shrink-0 items-center gap-2 rounded-lg bg-red-500 px-4 py-2 text-sm font-semibold text-white hover:bg-red-600"
                  >
                    <Trash2 className="h-4 w-4" />
                    Delete
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </>
  );
}
