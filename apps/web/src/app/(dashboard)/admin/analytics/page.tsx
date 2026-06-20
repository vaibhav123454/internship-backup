'use client';

import Link from 'next/link';
import { motion } from 'framer-motion';
import { Users, Building2, Send, TrendingUp, ShieldCheck, Loader2, Clock } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useAdminGrowthMetrics, useAdminStats, useAdminVerifications } from '@/hooks/use-analytics';
import {
  LineChart, Line, BarChart, Bar, XAxis, YAxis, Tooltip,
  ResponsiveContainer, CartesianGrid, Cell, PieChart, Pie,
} from 'recharts';

const VERIFICATION_COLORS: Record<string, string> = {
  PENDING: '#3B82F6',
  UNVERIFIED: '#F59E0B',
  VERIFIED: '#10B981',
  REJECTED: '#EF4444',
};

function formatNumber(value: number) {
  return new Intl.NumberFormat('en-IN').format(value);
}

function buildGrowthData(growth: any, stats: any) {
  const latestUsers = stats.totalUsers ?? 0;
  const latestJobs = stats.totalOpportunities ?? 0;
  const latestApps = stats.totalApplications ?? 0;

  return [
    {
      label: 'Before Period',
      users: Math.max(0, latestUsers - (growth.newUsers ?? 0)),
      jobs: Math.max(0, latestJobs - (growth.newOpportunities ?? 0)),
      applications: Math.max(0, latestApps - (growth.newApplications ?? 0)),
    },
    {
      label: `Last ${growth.period ?? 30} Days`,
      users: latestUsers,
      jobs: latestJobs,
      applications: latestApps,
    },
  ];
}

export default function AdminAnalyticsPage() {
  const { data: statsData, isLoading: statsLoading } = useAdminStats();
  const { data: growthDataRaw, isLoading: growthLoading } = useAdminGrowthMetrics(30);
  const { data: verificationsData, isLoading: verificationsLoading } = useAdminVerifications();

  const stats = (statsData as any) ?? {};
  const growth = (growthDataRaw as any) ?? {};
  const verifications: any[] = Array.isArray(verificationsData) ? verificationsData : [];

  const growthData = buildGrowthData(growth, stats);

  const verificationCounts = verifications.reduce<Record<string, number>>((acc, item) => {
    const key = item?.verificationStatus ?? 'UNVERIFIED';
    acc[key] = (acc[key] ?? 0) + 1;
    return acc;
  }, {});

  const verificationChartData = Object.entries(verificationCounts).map(([status, value]) => ({
    name: status.replace(/_/g, ' '),
    value,
    color: VERIFICATION_COLORS[status] ?? '#9CA3AF',
  }));

  const platformMix = [
    { name: 'Users', value: stats.totalUsers ?? 0, color: '#3B82F6' },
    { name: 'Companies', value: stats.totalCompanies ?? 0, color: '#8B5CF6' },
    { name: 'Institutes', value: stats.totalInstitutes ?? 0, color: '#10B981' },
    { name: 'Applications', value: stats.totalApplications ?? 0, color: '#C41E3A' },
  ].filter((item) => item.value > 0);

  const newEntityData = [
    { name: 'Users', value: growth.newUsers ?? 0, color: '#3B82F6' },
    { name: 'Opportunities', value: growth.newOpportunities ?? 0, color: '#8B5CF6' },
    { name: 'Applications', value: growth.newApplications ?? 0, color: '#10B981' },
    { name: 'Companies', value: growth.newCompanies ?? 0, color: '#F59E0B' },
  ];

  const statCards = [
    {
      label: 'Total Users',
      href: '/admin/users',
      value: formatNumber(stats.totalUsers ?? 0),
      change: `+${formatNumber(growth.newUsers ?? 0)} in last ${growth.period ?? 30} days`,
      icon: Users,
      color: 'text-blue-600',
      bg: 'bg-blue-50',
    },
    {
      label: 'Total Opportunities',
      href: '/admin/opportunities',
      value: formatNumber(stats.totalOpportunities ?? 0),
      change: `+${formatNumber(growth.newOpportunities ?? 0)} in last ${growth.period ?? 30} days`,
      icon: Building2,
      color: 'text-purple-600',
      bg: 'bg-purple-50',
    },
    {
      label: 'Applications',
      href: '/admin/applications',
      value: formatNumber(stats.totalApplications ?? 0),
      change: `+${formatNumber(growth.newApplications ?? 0)} in last ${growth.period ?? 30} days`,
      icon: Send,
      color: 'text-green-600',
      bg: 'bg-green-50',
    },
    {
      label: 'Pending Verifications',
      href: '/admin/verifications?status=PENDING',
      value: formatNumber(stats.pendingVerifications ?? 0),
      change: `${formatNumber(verificationCounts.VERIFIED ?? 0)} verified so far`,
      icon: ShieldCheck,
      color: 'text-crimson-600',
      bg: 'bg-crimson-50',
    },
  ];

  if (statsLoading || growthLoading || verificationsLoading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="w-8 h-8 animate-spin text-crimson-500" />
      </div>
    );
  }

  return (
    <>
      <div className="mb-6">
        <h1 className="text-xl font-bold text-navy-900">Platform Analytics</h1>
        <p className="text-sm text-surface-500 mt-0.5">Live platform metrics from the admin API</p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        {statCards.map((s, i) => (
          <Link key={s.label} href={s.href} className="block">
            <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.06 }} className="ia-stat-card cursor-pointer transition-transform hover:-translate-y-0.5">
              <div className="flex items-start justify-between">
                <div>
                  <div className="ia-stat-value">{s.value}</div>
                  <div className="ia-stat-label mt-1">{s.label}</div>
                </div>
                <div className={cn('w-10 h-10 rounded-xl flex items-center justify-center', s.bg)}>
                  <s.icon className={cn('w-5 h-5', s.color)} />
                </div>
              </div>
              <div className="ia-stat-change positive text-xs mt-2">
                <TrendingUp className="w-3 h-3" /> {s.change}
              </div>
            </motion.div>
          </Link>
        ))}
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6 mb-6">
        <div className="ia-card p-5">
          <div className="mb-4">
            <h2 className="section-title">Platform Growth</h2>
            <p className="section-subtitle">Current totals vs start of the last {growth.period ?? 30} days</p>
          </div>
          <ResponsiveContainer width="100%" height={240}>
            <LineChart data={growthData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" />
              <XAxis dataKey="label" tick={{ fontSize: 12, fill: '#9CA3AF' }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 11, fill: '#9CA3AF' }} axisLine={false} tickLine={false} tickFormatter={(v) => formatNumber(Number(v))} />
              <Tooltip
                contentStyle={{ background: '#0D1B2A', border: 'none', borderRadius: 8, fontSize: 12, color: '#fff' }}
                formatter={(v: number) => [formatNumber(v)]}
              />
              <Line type="monotone" dataKey="users" stroke="#C41E3A" strokeWidth={2.5} dot={{ r: 3 }} name="Users" />
              <Line type="monotone" dataKey="jobs" stroke="#0D1B2A" strokeWidth={2.5} dot={{ r: 3 }} name="Opportunities" />
              <Line type="monotone" dataKey="applications" stroke="#10B981" strokeWidth={2.5} dot={{ r: 3 }} name="Applications" />
            </LineChart>
          </ResponsiveContainer>
        </div>

        <div className="ia-card p-5">
          <div className="mb-4">
            <h2 className="section-title">New Records</h2>
            <p className="section-subtitle">Entities created in the last {growth.period ?? 30} days</p>
          </div>
          <ResponsiveContainer width="100%" height={240}>
            <BarChart data={newEntityData} barSize={34}>
              <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" vertical={false} />
              <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#9CA3AF' }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 11, fill: '#9CA3AF' }} axisLine={false} tickLine={false} />
              <Tooltip
                contentStyle={{ background: '#0D1B2A', border: 'none', borderRadius: 8, fontSize: 12, color: '#fff' }}
                formatter={(v: number) => [formatNumber(v)]}
              />
              <Bar dataKey="value" radius={[4, 4, 0, 0]}>
                {newEntityData.map((entry, i) => (
                  <Cell key={i} fill={entry.color} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        <div className="ia-card p-5">
          <div className="mb-4">
            <h2 className="section-title">Verification Breakdown</h2>
            <p className="section-subtitle">Live status distribution from admin verifications</p>
          </div>
          {verificationChartData.length > 0 ? (
            <div className="flex items-center gap-6">
              <ResponsiveContainer width="50%" height={200}>
                <PieChart>
                  <Pie data={verificationChartData} cx="50%" cy="50%" innerRadius={50} outerRadius={82} dataKey="value" paddingAngle={3}>
                    {verificationChartData.map((entry, i) => <Cell key={i} fill={entry.color} />)}
                  </Pie>
                  <Tooltip formatter={(v: number) => [formatNumber(v)]} />
                </PieChart>
              </ResponsiveContainer>
              <div className="space-y-2 flex-1">
                {verificationChartData.map((d) => (
                  <div key={d.name} className="flex items-center justify-between text-sm">
                    <div className="flex items-center gap-2">
                      <div className="w-2.5 h-2.5 rounded-full" style={{ background: d.color }} />
                      <span className="text-surface-600">{d.name}</span>
                    </div>
                    <span className="font-semibold text-navy-800">{formatNumber(d.value)}</span>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="flex items-center justify-center h-[200px] text-sm text-surface-400">No verification data yet</div>
          )}
        </div>

        <div className="ia-card p-5">
          <div className="mb-4">
            <h2 className="section-title">Platform Mix</h2>
            <p className="section-subtitle">Current live totals across major entities</p>
          </div>
          {platformMix.length > 0 ? (
            <div className="space-y-3">
              {platformMix.map((item) => {
                const maxValue = platformMix[0]?.value || 1;
                return (
                  <div key={item.name}>
                    <div className="flex items-center justify-between text-sm mb-1.5">
                      <span className="font-medium text-surface-700">{item.name}</span>
                      <span className="font-bold text-navy-800">{formatNumber(item.value)}</span>
                    </div>
                    <div className="h-2 bg-surface-100 rounded-full overflow-hidden">
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: `${(item.value / maxValue) * 100}%` }}
                        transition={{ duration: 0.8, delay: 0.2 }}
                        className="h-full rounded-full"
                        style={{ background: item.color }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="flex items-center justify-center h-[200px] text-sm text-surface-400">No platform data available</div>
          )}

          <div className="mt-5 pt-4 border-t border-surface-100 flex items-center gap-2 text-xs text-surface-500">
            <Clock className="w-3.5 h-3.5" />
            Updated from live admin endpoints
          </div>
        </div>
      </div>
    </>
  );
}
