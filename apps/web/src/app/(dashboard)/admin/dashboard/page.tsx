'use client';

import { motion } from 'framer-motion';
import Link from 'next/link';
import {
  Users, Building2, GraduationCap, BriefcaseBusiness, TrendingUp,
  ShieldCheck, ArrowRight, Activity, DollarSign,
  Eye, ChevronRight, Check, Loader2,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useAdminStats, useAdminGrowthMetrics, useAdminVerifications, useAdminAuditLogs } from '@/hooks/use-analytics';
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';

const GROWTH_CHART = [
  { month: 'Nov', users: 98000, jobs: 112000 },
  { month: 'Dec', users: 104000, jobs: 118000 },
  { month: 'Jan', users: 112000, jobs: 124000 },
  { month: 'Feb', users: 118000, jobs: 130000 },
  { month: 'Mar', users: 121000, jobs: 133000 },
  { month: 'Apr', users: 123000, jobs: 136000 },
  { month: 'May', users: 124839, jobs: 138291 },
];

const SEVERITY_COLORS: Record<string, string> = {
  APPROVE: 'text-green-600',
  REJECT: 'text-red-600',
  UPDATE: 'text-blue-600',
  DELETE: 'text-red-600',
  CREATE: 'text-purple-600',
  SUSPEND: 'text-amber-600',
};

export default function AdminDashboard() {
  const { data: stats, isLoading: statsLoading } = useAdminStats();
  const { data: growth } = useAdminGrowthMetrics(30);
  const { data: verifications, isLoading: verLoading } = useAdminVerifications({ status: 'PENDING', limit: 4 });
  const { data: auditData, isLoading: auditLoading } = useAdminAuditLogs({ limit: 5 });

  const s = (stats as any) ?? {};
  const g = (growth as any) ?? {};
  const pendingVer: any[] = Array.isArray((verifications as any)?.data) ? (verifications as any).data : [];
  const auditLogsSource = (auditData as any)?.data ?? auditData;
  const auditLogs: any[] = Array.isArray(auditLogsSource)
    ? auditLogsSource
    : Array.isArray(auditLogsSource?.data)
      ? auditLogsSource.data
      : [];

  const platformStats = [
    { label: 'Total Users', value: statsLoading ? '—' : (s.totalUsers ?? 0).toLocaleString('en-IN'), change: g.newUsers ? `+${g.newUsers} this month` : '', icon: Users, color: 'text-blue-600', bg: 'bg-blue-50', href: '/admin/users' },
    { label: 'Active Companies', value: statsLoading ? '—' : (s.totalCompanies ?? 0).toLocaleString('en-IN'), change: g.newCompanies ? `+${g.newCompanies} this month` : '', icon: Building2, color: 'text-green-600', bg: 'bg-green-50', href: '/admin/companies' },
    { label: 'Partner Institutes', value: statsLoading ? '—' : (s.totalInstitutes ?? 0).toLocaleString('en-IN'), change: '', icon: GraduationCap, color: 'text-purple-600', bg: 'bg-purple-50', href: '/admin/institutes' },
    { label: 'Active Jobs', value: statsLoading ? '—' : (s.activeOpportunities ?? 0).toLocaleString('en-IN'), change: g.newOpportunities ? `+${g.newOpportunities} this month` : '', icon: BriefcaseBusiness, color: 'text-amber-600', bg: 'bg-amber-50', href: '/admin/opportunities' },
  ];

  const liveSystemLinks = [
    { label: 'Total Applications', value: statsLoading ? '…' : (s.totalApplications ?? 0).toLocaleString('en-IN'), href: '/admin/applications' },
    { label: 'Pending Verifications', value: statsLoading ? '…' : String(s.pendingVerifications ?? 0), href: '/admin/verifications?status=PENDING' },
    { label: 'Active Opportunities', value: statsLoading ? '…' : (s.activeOpportunities ?? 0).toLocaleString('en-IN'), href: '/admin/opportunities' },
  ];

  const platformSummaryLinks = [
    { label: 'Applications', value: statsLoading ? '…' : (s.totalApplications ?? 0).toLocaleString('en-IN'), href: '/admin/applications' },
    { label: 'Active Jobs', value: statsLoading ? '…' : (s.activeOpportunities ?? 0).toLocaleString('en-IN'), href: '/admin/opportunities' },
  ];

  return (
    <>
      <div className="grid grid-cols-2 gap-4 mb-6 lg:grid-cols-4">
        {platformStats.map((stat, i) => (
          <motion.div
            key={stat.label}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.08 }}
          >
            <Link href={stat.href} className="ia-stat-card block transition-transform hover:-translate-y-0.5">
              <div className="flex items-start justify-between">
                <div>
                  <div className="ia-stat-value text-2xl">{stat.value}</div>
                  <div className="ia-stat-label mt-1">{stat.label}</div>
                </div>
                <div className={cn('w-10 h-10 rounded-xl flex items-center justify-center', stat.bg)}>
                  <stat.icon className={cn('w-5 h-5', stat.color)} />
                </div>
              </div>
              {stat.change && (
                <div className="ia-stat-change positive text-xs">
                  <TrendingUp className="w-3 h-3" />
                  {stat.change}
                </div>
              )}
            </Link>
          </motion.div>
        ))}
      </div>

      <div className="ia-card p-4 mb-6 flex items-center justify-between flex-wrap gap-4">
        <div className="flex items-center gap-2">
          <div className="w-2.5 h-2.5 rounded-full bg-green-500 animate-pulse" />
          <span className="text-sm font-semibold text-green-700">All Systems Operational</span>
        </div>
        <div className="flex items-center gap-3 flex-wrap text-xs text-surface-500">
          {liveSystemLinks.map((item) => (
            <Link
              key={item.label}
              href={item.href}
              className="flex items-center gap-1 rounded-md px-1.5 py-1 transition-colors hover:bg-green-50 hover:text-green-700"
            >
              <div className="w-1.5 h-1.5 rounded-full bg-green-500" />
              <span>{item.label}: <strong>{item.value}</strong></span>
            </Link>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <div className="xl:col-span-2 space-y-6">
          <div className="ia-card p-5">
            <div className="flex items-center justify-between mb-5">
              <div>
                <h2 className="section-title">Platform Growth</h2>
                <p className="section-subtitle">Users &amp; Jobs - last 7 months</p>
              </div>
              <div className="flex items-center gap-4 text-xs text-surface-500">
                {[{ label: 'Users', color: '#C41E3A' }, { label: 'Jobs', color: '#0D1B2A' }].map((item) => (
                  <div key={item.label} className="flex items-center gap-1">
                    <div className="w-3 h-0.5 rounded" style={{ background: item.color }} />
                    {item.label}
                  </div>
                ))}
              </div>
            </div>
            <ResponsiveContainer width="100%" height={230}>
              <LineChart data={GROWTH_CHART}>
                <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" />
                <XAxis dataKey="month" tick={{ fontSize: 12, fill: '#9CA3AF' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#9CA3AF' }} axisLine={false} tickLine={false} tickFormatter={(v) => `${(v / 1000).toFixed(0)}K`} />
                <Tooltip
                  contentStyle={{ background: '#0D1B2A', border: 'none', borderRadius: 8, fontSize: 12, color: '#fff' }}
                  formatter={(value: any) => [new Intl.NumberFormat('en-IN').format(value)]}
                />
                <Line type="monotone" dataKey="users" stroke="#C41E3A" strokeWidth={2.5} dot={{ r: 3, fill: '#C41E3A' }} />
                <Line type="monotone" dataKey="jobs" stroke="#0D1B2A" strokeWidth={2.5} dot={{ r: 3, fill: '#0D1B2A' }} />
              </LineChart>
            </ResponsiveContainer>
          </div>

          <div className="ia-card">
            <div className="flex items-center justify-between p-5 border-b border-surface-100">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-amber-500" />
                <div>
                  <h2 className="section-title text-base">Pending Verifications</h2>
                  <p className="section-subtitle text-xs">{pendingVer.length} awaiting review</p>
                </div>
              </div>
              <Link href="/admin/verifications" className="text-xs font-semibold text-crimson-500 flex items-center gap-1">
                View all <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
            {verLoading ? (
              <div className="flex items-center justify-center py-10">
                <Loader2 className="w-5 h-5 animate-spin text-surface-400" />
              </div>
            ) : pendingVer.length === 0 ? (
              <div className="py-8 text-center text-sm text-surface-400">No pending verifications</div>
            ) : (
              <div className="divide-y divide-surface-100">
                {pendingVer.slice(0, 4).map((v: any) => (
                  <Link
                    key={v.id}
                    href={`/admin/verifications?entityType=${encodeURIComponent(v.entityType ?? 'Company')}&entityId=${encodeURIComponent(v.id)}`}
                    className="flex items-center gap-4 p-4 hover:bg-surface-50 transition-colors"
                  >
                    <div className="w-9 h-9 rounded-lg bg-navy-700 flex items-center justify-center text-white text-xs font-bold shrink-0">
                      {v.name?.slice(0, 1) ?? 'C'}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="text-sm font-semibold text-navy-800 truncate">{v.name}</div>
                      <div className="text-xs text-surface-500">{v.entityType ?? 'Company'} - {v.verificationStatus}</div>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="p-1.5 rounded-lg bg-green-50 text-green-600">
                        <Check className="w-3.5 h-3.5" />
                      </span>
                      <span>
                        <Eye className="w-4 h-4 text-surface-300 hover:text-surface-500" />
                      </span>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </div>

          <div className="ia-card">
            <div className="flex items-center justify-between p-5 border-b border-surface-100">
              <div>
                <h2 className="section-title text-base">Recent Audit Logs</h2>
                <p className="section-subtitle text-xs">Admin actions &amp; security events</p>
              </div>
              <Link href="/admin/audit-logs" className="text-xs font-semibold text-crimson-500 flex items-center gap-1">
                Full logs <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
            {auditLoading ? (
              <div className="flex items-center justify-center py-10">
                <Loader2 className="w-5 h-5 animate-spin text-surface-400" />
              </div>
            ) : auditLogs.length === 0 ? (
              <div className="py-8 text-center text-sm text-surface-400">No audit logs yet</div>
            ) : (
              <div className="divide-y divide-surface-100">
                {auditLogs.map((log: any) => (
                  <div key={log.id} className="flex items-center gap-4 p-4">
                    <Activity className={cn('w-4 h-4 shrink-0', SEVERITY_COLORS[log.action] ?? 'text-surface-500')} />
                    <div className="flex-1 min-w-0">
                      <div className="text-sm text-navy-800">
                        <span className="font-semibold">{log.action}</span>{' '}
                        <span className="text-surface-500">on</span>{' '}
                        {log.entityType}: {log.entityId?.slice(0, 8)}
                      </div>
                      <div className="text-xs text-surface-400">{log.user?.email ?? 'system'} - {new Date(log.createdAt).toLocaleString()}</div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="space-y-6">
          <div className="ia-card p-5 bg-gradient-navy text-white">
            <div className="flex items-center gap-2 mb-1">
              <DollarSign className="w-4 h-4 text-crimson-400" />
              <span className="text-xs font-bold uppercase tracking-wider text-white/50">Platform Summary</span>
            </div>
            <div className="text-3xl font-bold mb-1">{statsLoading ? '…' : (s.totalOpportunities ?? 0).toLocaleString('en-IN')}</div>
            <div className="text-sm text-white/60 mb-4">Total Opportunities Listed</div>
            <div className="mt-4 pt-4 border-t border-white/10 grid grid-cols-2 gap-3">
              {platformSummaryLinks.map((item) => (
                <Link key={item.label} href={item.href} className="rounded-lg px-2 py-1 transition-colors hover:bg-white/10">
                  <div className="text-lg font-bold">{item.value}</div>
                  <div className="text-xs text-white/40">{item.label}</div>
                </Link>
              ))}
            </div>
          </div>

          <div className="ia-card p-4">
            <h2 className="section-title text-base mb-3">Admin Quick Actions</h2>
            <div className="space-y-1.5">
              {[
                { label: 'User Management', href: '/admin/users', icon: Users },
                { label: 'Company Verifications', href: '/admin/verifications', icon: ShieldCheck },
                { label: 'Job Approvals', href: '/admin/opportunities', icon: BriefcaseBusiness },
                { label: 'Platform Settings', href: '/admin/settings', icon: Activity },
              ].map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className="flex items-center gap-2.5 p-2 rounded-lg hover:bg-surface-50 transition-colors text-sm text-surface-700 group"
                >
                  <item.icon className="w-4 h-4 text-surface-400 group-hover:text-crimson-500 transition-colors" />
                  {item.label}
                  <ChevronRight className="w-3.5 h-3.5 ml-auto text-surface-300" />
                </Link>
              ))}
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
