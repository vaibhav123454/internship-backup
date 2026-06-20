'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import { Bell, Shield, Mail, Globe, Save, Check } from 'lucide-react';
import { cn } from '@/lib/utils';

const STORAGE_KEY = 'ia_institute_settings';

const DEFAULT_SETTINGS = {
  emailDriveAlert: true,
  emailNewApplication: true,
  emailWeeklyReport: false,
  smsAlerts: false,
  publicProfile: true,
  showPlacementStats: true,
  allowCompanyContact: true,
  twoFactorAuth: false,
  sessionTimeout: '30',
  language: 'English',
  timezone: 'IST (UTC+5:30)',
};

function loadSettings() {
  if (typeof window === 'undefined') return DEFAULT_SETTINGS;
  try { const s = localStorage.getItem(STORAGE_KEY); return s ? { ...DEFAULT_SETTINGS, ...JSON.parse(s) } : DEFAULT_SETTINGS; } catch { return DEFAULT_SETTINGS; }
}

export default function SettingsPage() {
  const [settings, setSettings] = useState(loadSettings);
  const [saved, setSaved] = useState(false);

  const toggle = (k: keyof typeof DEFAULT_SETTINGS) => setSettings((p) => ({ ...p, [k]: !p[k] }));
  const set = (k: keyof typeof DEFAULT_SETTINGS, v: string) => setSettings((p) => ({ ...p, [k]: v }));

  const handleSave = () => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  const Toggle = ({ field }: { field: keyof typeof DEFAULT_SETTINGS }) => (
    <button onClick={() => toggle(field)}
      className={cn('relative w-10 h-5 rounded-full transition-colors shrink-0', settings[field] ? 'bg-navy-700' : 'bg-surface-200')}>
      <span className={cn('absolute top-0.5 w-4 h-4 rounded-full bg-white shadow transition-all', settings[field] ? 'left-5' : 'left-0.5')} />
    </button>
  );

  const Section = ({ title, icon: Icon, children }: { title: string; icon: any; children: React.ReactNode }) => (
    <div className="ia-card p-5">
      <h3 className="text-sm font-bold text-navy-800 mb-4 flex items-center gap-2">
        <Icon className="w-4 h-4 text-navy-600" /> {title}
      </h3>
      <div className="space-y-4">{children}</div>
    </div>
  );

  const Row = ({ label, desc, field }: { label: string; desc?: string; field: keyof typeof DEFAULT_SETTINGS }) => (
    <div className="flex items-center justify-between gap-4">
      <div>
        <div className="text-sm font-medium text-navy-800">{label}</div>
        {desc && <div className="text-xs text-surface-400 mt-0.5">{desc}</div>}
      </div>
      <Toggle field={field} />
    </div>
  );

  return (
    <>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl font-bold text-navy-900">Settings</h1>
          <p className="text-sm text-surface-500 mt-0.5">Manage your institute account preferences</p>
        </div>
        <button onClick={handleSave} className={cn('btn-primary flex items-center gap-2 text-sm transition-colors', saved && 'bg-green-600 hover:bg-green-700')}>
          {saved ? <><Check className="w-4 h-4" /> Saved!</> : <><Save className="w-4 h-4" /> Save Settings</>}
        </button>
      </div>

      <div className="max-w-2xl space-y-5">
        <Section title="Notifications" icon={Bell}>
          <Row label="Campus Drive Alerts" desc="Get notified when a company confirms a drive" field="emailDriveAlert" />
          <Row label="New Application Alerts" desc="Email when students apply through your institute" field="emailNewApplication" />
          <Row label="Weekly Placement Report" desc="Receive a summary email every Monday" field="emailWeeklyReport" />
          <Row label="SMS Alerts" desc="Critical alerts via SMS to registered number" field="smsAlerts" />
        </Section>

        <Section title="Privacy & Visibility" icon={Globe}>
          <Row label="Public Institute Profile" desc="Allow companies to discover your institute" field="publicProfile" />
          <Row label="Show Placement Statistics" desc="Display placement data on public profile" field="showPlacementStats" />
          <Row label="Allow Company Contact" desc="Companies can reach your TPO directly" field="allowCompanyContact" />
        </Section>

        <Section title="Security" icon={Shield}>
          <Row label="Two-Factor Authentication" desc="Extra security for TPO account login" field="twoFactorAuth" />
          <div className="flex items-center justify-between gap-4">
            <div>
              <div className="text-sm font-medium text-navy-800">Session Timeout</div>
              <div className="text-xs text-surface-400 mt-0.5">Auto-logout after inactivity</div>
            </div>
            <select className="border border-surface-200 rounded-lg px-3 py-1.5 text-sm outline-none focus:border-navy-400 transition-colors bg-white"
              value={settings.sessionTimeout} onChange={(e) => set('sessionTimeout', e.target.value)}>
              <option value="15">15 minutes</option>
              <option value="30">30 minutes</option>
              <option value="60">1 hour</option>
              <option value="120">2 hours</option>
            </select>
          </div>
        </Section>

        <Section title="Preferences" icon={Globe}>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-surface-600 mb-1">Language</label>
              <select className="w-full border border-surface-200 rounded-lg px-3 py-1.5 text-sm outline-none focus:border-navy-400 transition-colors bg-white"
                value={settings.language} onChange={(e) => set('language', e.target.value)}>
                <option>English</option>
                <option>Hindi</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-surface-600 mb-1">Timezone</label>
              <select className="w-full border border-surface-200 rounded-lg px-3 py-1.5 text-sm outline-none focus:border-navy-400 transition-colors bg-white"
                value={settings.timezone} onChange={(e) => set('timezone', e.target.value)}>
                <option>IST (UTC+5:30)</option>
                <option>UTC</option>
              </select>
            </div>
          </div>
        </Section>

        <div className="ia-card p-5 border border-red-100 bg-red-50">
          <h3 className="text-sm font-bold text-red-700 mb-2">Danger Zone</h3>
          <p className="text-xs text-red-500 mb-3">These actions are irreversible. Please proceed with caution.</p>
          <div className="flex items-center gap-3">
            <button className="text-sm font-semibold text-red-600 border border-red-300 px-4 py-2 rounded-lg hover:bg-red-100 transition-colors">
              Reset All Data
            </button>
            <button className="text-sm font-semibold text-red-600 border border-red-300 px-4 py-2 rounded-lg hover:bg-red-100 transition-colors">
              Delete Institute Account
            </button>
          </div>
        </div>
      </div>
    </>
  );
}
