'use client';

import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Globe, Mail, Shield, Bell, Database, Zap, Save, CheckCircle2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import api from '@/lib/api';
import { toast } from 'sonner';

const TABS = [
  { id: 'general', label: 'General', icon: Globe },
  { id: 'email', label: 'Email / SMTP', icon: Mail },
  { id: 'security', label: 'Security', icon: Shield },
  { id: 'notifications', label: 'Notifications', icon: Bell },
  { id: 'branding', label: 'Branding', icon: Globe },
  { id: 'maintenance', label: 'Maintenance', icon: Database },
];

function Toggle({ enabled, onChange }: { enabled: boolean; onChange: () => void }) {
  return (
    <button
      onClick={onChange}
      className={cn('w-10 h-5 rounded-full shrink-0 mt-0.5 relative transition-colors', enabled ? 'bg-navy-800' : 'bg-surface-200')}
    >
      <div className={cn('absolute top-0.5 w-4 h-4 rounded-full bg-white shadow transition-transform', enabled ? 'translate-x-5' : 'translate-x-1')} />
    </button>
  );
}

const DEFAULT_SETTINGS = {
  general: {
    platformName: 'Interview Axis',
    supportEmail: 'support@interviewaxis.com',
    platformUrl: 'https://interviewaxis.com',
    contactPhone: '+91 98765 43210',
    maintenanceMode: false,
  },
  email: {
    smtpHost: 'mail.interviewaxis.com',
    smtpPort: '465',
    smtpUser: 'admin@interviewaxis.com',
    smtpPass: '',
    email_from_name: 'Interview Axis',
    email_from_address: 'noreply@interviewaxis.com',
    email_reply_to: 'support@interviewaxis.com',
    invite_enabled: true,
    confirmation_enabled: true,
    reminder_enabled: true,
    reminder_hours_before: 24,
    report_ready_enabled: true,
  },
  security: {
    jwtRotation: true,
    emailVerification: true,
    rateLimiting: true,
    twoFactor: false,
    ipAllowlist: false,
  },
  notifications: {
    newUser: true,
    verifications: true,
    supportTickets: true,
    systemErrors: true,
    dailyReports: false,
  },
  branding: {
    primaryColor: '#C41E3A',
  },
  maintenance: {
    clearCache: false,
    runBackup: false,
    flushQueues: false,
  },
};

export default function AdminSettingsPage() {
  const [tab, setTab] = useState('general');
  const [toastMessage, setToastMessage] = useState('');
  const [saving, setSaving] = useState(false);
  const [maintenanceLoading, setMaintenanceLoading] = useState<string | null>(null);
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);

  useEffect(() => {
    api.get('/admin/settings')
      .then((res) => {
        const data = res.data?.data ?? res.data ?? {};
        setSettings((prev) => ({
          ...prev,
          ...(data || {}),
          general: { ...prev.general, ...(data.general || {}) },
          email: { ...prev.email, ...(data.email || {}) },
          security: { ...prev.security, ...(data.security || {}) },
          notifications: { ...prev.notifications, ...(data.notifications || {}) },
          branding: { ...prev.branding, ...(data.branding || {}) },
        }));
      })
      .catch(() => toast.error('Failed to load platform settings'));
  }, []);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(''), 2500);
  };

  const setSection = (section: keyof typeof DEFAULT_SETTINGS, key: string, value: any) => {
    setSettings((prev) => ({
      ...prev,
      [section]: { ...(prev as any)[section], [key]: value },
    }));
  };

  const save = async () => {
    setSaving(true);
    try {
      await api.put('/admin/settings', settings);
      showToast('Settings saved successfully');
    } catch (err: any) {
      toast.error(err?.response?.data?.message ?? 'Failed to save settings');
    } finally {
      setSaving(false);
    }
  };

  const handleMaintenanceAction = (action: string) => {
    setMaintenanceLoading(action);
    setTimeout(() => {
      setMaintenanceLoading(null);
      showToast(`${action} completed`);
    }, 1200);
  };

  return (
    <>
      <AnimatePresence>
        {toastMessage && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="fixed top-6 right-6 z-50 flex items-center gap-2 px-4 py-3 rounded-xl shadow-lg text-sm font-semibold bg-green-600 text-white"
          >
            <CheckCircle2 className="w-4 h-4" />
            {toastMessage}
          </motion.div>
        )}
      </AnimatePresence>

      <div className="mb-6">
        <h1 className="text-xl font-bold text-navy-900">Platform Settings</h1>
        <p className="text-sm text-surface-500 mt-0.5">Manage system-wide configuration</p>
      </div>

      <div className="flex gap-6">
        <div className="w-48 shrink-0">
          <div className="ia-card p-2">
            {TABS.map((t) => (
              <button
                key={t.id}
                onClick={() => setTab(t.id)}
                className={cn('w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium transition-colors', tab === t.id ? 'bg-navy-800 text-white' : 'text-surface-600 hover:bg-surface-100')}
              >
                <t.icon className="w-4 h-4" />
                {t.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex-1">
          {tab === 'general' && (
            <div className="ia-card p-6 space-y-6">
              <div>
                <h2 className="section-title text-base mb-4">General Settings</h2>
                <div className="space-y-4">
                  {[
                    { label: 'Platform Name', key: 'platformName', type: 'text' },
                    { label: 'Support Email', key: 'supportEmail', type: 'email' },
                    { label: 'Platform URL', key: 'platformUrl', type: 'url' },
                    { label: 'Contact Phone', key: 'contactPhone', type: 'tel' },
                  ].map((f) => (
                    <div key={f.key}>
                      <label className="block text-sm font-medium text-surface-700 mb-1.5">{f.label}</label>
                      <input
                        type={f.type}
                        value={(settings.general as any)[f.key]}
                        onChange={(e) => setSection('general', f.key, e.target.value)}
                        className="w-full border border-surface-200 rounded-lg px-3 py-2 text-sm outline-none focus:border-navy-400 transition-colors"
                      />
                    </div>
                  ))}
                  <div>
                    <label className="block text-sm font-medium text-surface-700 mb-1.5">Maintenance Mode</label>
                    <div className="flex items-center gap-3">
                      <Toggle enabled={settings.general.maintenanceMode} onChange={() => setSection('general', 'maintenanceMode', !settings.general.maintenanceMode)} />
                      <span className="text-sm text-surface-600">{settings.general.maintenanceMode ? 'Enabled' : 'Disabled'}</span>
                    </div>
                  </div>
                </div>
              </div>
              <button onClick={save} disabled={saving} className="btn-primary flex items-center gap-2 text-sm">
                <Save className="w-4 h-4" /> {saving ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          )}

          {tab === 'email' && (
            <div className="ia-card p-6 space-y-4">
              <h2 className="section-title text-base mb-2">Email / SMTP Configuration</h2>
              {[
                { label: 'SMTP Host', key: 'smtpHost', value: 'mail.interviewaxis.com' },
                { label: 'SMTP Port', key: 'smtpPort', value: '465' },
                { label: 'SMTP Username', key: 'smtpUser', value: 'admin@interviewaxis.com' },
                { label: 'SMTP Password', key: 'smtpPass', value: '••••••••••••', type: 'password' },
                { label: 'From Name', key: 'email_from_name', value: settings.email.email_from_name },
                { label: 'From Address', key: 'email_from_address', value: settings.email.email_from_address },
                { label: 'Reply-To', key: 'email_reply_to', value: settings.email.email_reply_to },
              ].map((f) => (
                <div key={f.label}>
                  <label className="block text-sm font-medium text-surface-700 mb-1.5">{f.label}</label>
                  <input
                    type={f.type || 'text'}
                    value={(settings.email as any)[f.key] ?? ''}
                    onChange={(e) => setSection('email', f.key, e.target.value)}
                    className="w-full border border-surface-200 rounded-lg px-3 py-2 text-sm outline-none focus:border-navy-400 transition-colors"
                  />
                </div>
              ))}
              <div className="space-y-4 pt-2">
                {[
                  { key: 'invite_enabled', label: 'Candidate Invitations', desc: 'Send invitation emails when candidates are shortlisted' },
                  { key: 'confirmation_enabled', label: 'Interview Confirmations', desc: 'Send confirmation when a slot is booked' },
                  { key: 'reminder_enabled', label: 'Interview Reminders', desc: 'Send reminders before scheduled interviews' },
                  { key: 'report_ready_enabled', label: 'Report Ready Alerts', desc: 'Notify HR team when interview report is generated' },
                ].map(({ key, label, desc }) => (
                  <div key={key} className="flex items-start justify-between gap-4 p-4 rounded-xl border border-surface-100 hover:bg-surface-50 transition-colors">
                    <div>
                      <p className="text-sm font-medium text-slate-800">{label}</p>
                      <p className="text-xs text-slate-400 mt-0.5">{desc}</p>
                    </div>
                    <Toggle
                      enabled={(settings.email as any)[key]}
                      onChange={() => setSection('email', key, !(settings.email as any)[key])}
                    />
                  </div>
                ))}
                {settings.email.reminder_enabled && (
                  <div className="ml-4 mt-2">
                    <label className="form-label">Reminder hours before</label>
                    <select value={settings.email.reminder_hours_before} onChange={(e) => setSection('email', 'reminder_hours_before', parseInt(e.target.value))} className="form-input text-sm w-40">
                      {[1, 2, 4, 6, 12, 24, 48].map((h) => <option key={h} value={h}>{h}h before</option>)}
                    </select>
                  </div>
                )}
              </div>
              <button onClick={save} disabled={saving} className="btn-primary flex items-center gap-2 text-sm">
                <Save className="w-4 h-4" /> {saving ? 'Saving...' : 'Save Email Settings'}
              </button>
            </div>
          )}

          {tab === 'security' && (
            <div className="ia-card p-6 space-y-6">
              <h2 className="section-title text-base mb-2">Security Settings</h2>
              {[
                { key: 'jwtRotation', label: 'JWT Secret Rotation', desc: 'Automatically rotate JWT secrets every 90 days' },
                { key: 'emailVerification', label: 'Force Email Verification', desc: 'Users must verify email before accessing the platform' },
                { key: 'rateLimiting', label: 'Rate Limiting', desc: 'Limit API requests to prevent abuse' },
                { key: 'twoFactor', label: 'Two-Factor Auth (Admin)', desc: 'Require 2FA for admin accounts' },
                { key: 'ipAllowlist', label: 'IP Allowlist', desc: 'Restrict admin access to specific IP ranges' },
              ].map((s) => (
                <div key={s.key} className="flex items-start justify-between gap-4">
                  <div>
                    <div className="text-sm font-semibold text-navy-800">{s.label}</div>
                    <div className="text-xs text-surface-500 mt-0.5">{s.desc}</div>
                  </div>
                  <Toggle enabled={(settings.security as any)[s.key]} onChange={() => setSection('security', s.key, !(settings.security as any)[s.key])} />
                </div>
              ))}
              <button onClick={save} disabled={saving} className="btn-primary flex items-center gap-2 text-sm">
                <Save className="w-4 h-4" /> {saving ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          )}

          {tab === 'notifications' && (
            <div className="ia-card p-6 space-y-6">
              <h2 className="section-title text-base mb-2">Notification Settings</h2>
              {[
                { key: 'newUser', label: 'New User Registration', desc: 'Alert when new users register' },
                { key: 'verifications', label: 'Verification Requests', desc: 'Alert when companies/institutes request verification' },
                { key: 'supportTickets', label: 'Support Tickets', desc: 'Alert on new high-priority support tickets' },
                { key: 'systemErrors', label: 'System Errors', desc: 'Alert on critical system errors' },
                { key: 'dailyReports', label: 'Daily Reports', desc: 'Send daily platform summary report' },
              ].map((s) => (
                <div key={s.key} className="flex items-start justify-between gap-4">
                  <div>
                    <div className="text-sm font-semibold text-navy-800">{s.label}</div>
                    <div className="text-xs text-surface-500 mt-0.5">{s.desc}</div>
                  </div>
                  <Toggle enabled={(settings.notifications as any)[s.key]} onChange={() => setSection('notifications', s.key, !(settings.notifications as any)[s.key])} />
                </div>
              ))}
              <button onClick={save} disabled={saving} className="btn-primary flex items-center gap-2 text-sm">
                <Save className="w-4 h-4" /> {saving ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          )}

          {tab === 'branding' && (
            <div className="ia-card p-6 space-y-4">
              <h2 className="section-title text-base mb-2">Branding</h2>
              <div>
                <label className="form-label">Primary Color</label>
                <div className="flex items-center gap-3">
                  <input
                    type="color"
                    value={settings.branding.primaryColor}
                    onChange={(e) => setSection('branding', 'primaryColor', e.target.value)}
                    className="h-9 w-16 rounded-lg border border-surface-200 cursor-pointer p-1"
                  />
                  <input
                    value={settings.branding.primaryColor}
                    onChange={(e) => setSection('branding', 'primaryColor', e.target.value)}
                    className="form-input text-sm w-36"
                  />
                </div>
              </div>
              <button onClick={save} disabled={saving} className="btn-primary flex items-center gap-2 text-sm">
                <Save className="w-4 h-4" /> {saving ? 'Saving...' : 'Save Branding'}
              </button>
            </div>
          )}

          {tab === 'maintenance' && (
            <div className="ia-card p-6 space-y-5">
              <h2 className="section-title text-base mb-2">Maintenance & Database</h2>
              <div className="grid grid-cols-1 gap-4">
                {([
                  { label: 'Clear Cache', desc: 'Clear Redis cache (sessions, query cache)', action: 'Clear Cache', color: 'btn-secondary' },
                  { label: 'Database Backup', desc: 'Trigger a manual PostgreSQL backup', action: 'Run Backup', color: 'btn-primary' },
                  { label: 'Flush Job Queues', desc: 'Clear all pending Bull queue jobs', action: 'Flush Queues', color: 'btn-secondary' },
                ] as const).map((a) => (
                  <div key={a.label} className="flex items-center justify-between p-4 border border-surface-200 rounded-xl">
                    <div>
                      <div className="text-sm font-semibold text-navy-800">{a.label}</div>
                      <div className="text-xs text-surface-500 mt-0.5">{a.desc}</div>
                    </div>
                    <button
                      onClick={() => handleMaintenanceAction(a.label)}
                      disabled={maintenanceLoading === a.label}
                      className={cn(a.color, 'text-sm min-w-[96px]')}
                    >
                      {maintenanceLoading === a.label ? 'Running...' : a.action}
                    </button>
                  </div>
                ))}

                <div className="p-4 border border-red-200 rounded-xl bg-red-50">
                  <div className="text-sm font-semibold text-red-700 mb-1">Danger Zone</div>
                  <div className="text-xs text-red-600 mb-3">These actions are irreversible. Use with extreme caution.</div>
                  <button
                    onClick={() => {
                      if (window.confirm('Are you sure? This will reset all platform data and cannot be undone.')) {
                        showToast('Platform data reset initiated');
                      }
                    }}
                    className="text-sm font-semibold text-red-600 border border-red-300 px-4 py-1.5 rounded-lg hover:bg-red-100 transition-colors"
                  >
                    Reset Platform Data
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
