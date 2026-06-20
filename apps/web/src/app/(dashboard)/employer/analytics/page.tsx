'use client';

import Link from 'next/link';
import { motion } from 'framer-motion';
import { TrendingUp, Users, Eye, Send, Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import { AreaChart, Area, BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, Cell } from 'recharts';
import { useEmployerAnalytics } from '@/hooks/use-analytics';

const PIPELINE_COLORS: Record<string, string> = {
  APPLIED: '#3B82F6',
  UNDER_REVIEW: '#8B5CF6',
  SHORTLISTED: '#10B981',
  INTERVIEW_SCHEDULED: '#F59E0B',
  OFFER_EXTENDED: '#C41E3A',
  OFFER_ACCEPTED: '#059669',
  REJECTED: '#EF4444',
  WITHDRAWN: '#9CA3AF',
};

export default function EmployerAnalyticsPage() {
  const { data, isLoading } = useEmployerAnalytics();
  const analytics = (data as any) ?? {};

  const totalApps = analytics.totalApplications ?? 0;
  const byStatus: Record<string, number> = analytics.applicationsByStatus ?? {};
  const dayMap: Record<string, number> = analytics.applicationsByDay ?? {};
  const topJobs: any[] = analytics.topOpportunities ?? [];

  const trendData = Object.entries(dayMap)
    .slice(-7)
    .map(([date, count]) => ({
      day: new Date(date).toLocaleDateString('en-IN', { weekday: 'short' }),
      applications: count,
    }));

  const pipeline = Object.entries(byStatus).map(([stage, count]) => ({
    stage: stage.replace(/_/g, ' '),
    count,
    color: PIPELINE_COLORS[stage] ?? '#9CA3AF',
  }));

  const shortlisted = byStatus['SHORTLISTED'] ?? 0;
  const offered = byStatus['OFFER_EXTENDED'] ?? 0;

  const stats = [
    { label: 'Total Applicants', value: totalApps.toLocaleString('en-IN'), href: '/employer/applications', icon: Users, color: 'text-blue-600', bg: 'bg-blue-50' },
    { label: 'Active Jobs', value: (analytics.activeOpportunities ?? 0).toString(), href: '/employer/jobs?status=ACTIVE', icon: Send, color: 'text-purple-600', bg: 'bg-purple-50' },
    { label: 'Shortlisted', value: shortlisted.toString(), href: '/employer/applications?status=SHORTLISTED', change: totalApps > 0 ? `${((shortlisted / totalApps) * 100).toFixed(1)}% rate` : '', icon: TrendingUp, color: 'text-green-600', bg: 'bg-green-50' },
    { label: 'Offer Rate', value: totalApps > 0 ? `${((offered / totalApps) * 100).toFixed(1)}%` : '0%', href: '/employer/applications', icon: Eye, color: 'text-amber-500', bg: 'bg-amber-50' },
  ];

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="w-8 h-8 animate-spin text-crimson-500" />
      </div>
    );
  }

  return (
    <>
      <div className="mb-6">
        <h1 className="text-xl font-bold text-navy-900">Analytics</h1>
        <p className="text-sm text-surface-500 mt-0.5">Performance metrics for your job postings</p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        {stats.map((s, i) => (
          <Link key={s.label} href={s.href} className="block">
            <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.06 }} className="ia-stat-card h-full cursor-pointer">
              <div className="flex items-start justify-between">
                <div><div className="ia-stat-value">{s.value}</div><div className="ia-stat-label mt-1">{s.label}</div></div>
                <div className={cn('w-10 h-10 rounded-xl flex items-center justify-center', s.bg)}><s.icon className={cn('w-5 h-5', s.color)} /></div>
              </div>
              {s.change && <div className="text-xs text-surface-400 mt-2">{s.change}</div>}
            </motion.div>
          </Link>
        ))}
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6 mb-6">
        <div className="ia-card p-5">
          <div className="mb-4">
            <h2 className="section-title">Application Trends</h2>
            <p className="section-subtitle">Last 7 days</p>
          </div>
          {trendData.length > 0 ? (
            <ResponsiveContainer width="100%" height={220}>
              <AreaChart data={trendData}>
                <defs>
                  <linearGradient id="appGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#C41E3A" stopOpacity={0.15} />
                    <stop offset="95%" stopColor="#C41E3A" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" vertical={false} />
                <XAxis dataKey="day" tick={{ fontSize: 12, fill: '#9CA3AF' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 12, fill: '#9CA3AF' }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ background: '#0D1B2A', border: 'none', borderRadius: 8, fontSize: 12, color: '#fff' }} />
                <Area type="monotone" dataKey="applications" stroke="#C41E3A" strokeWidth={2} fill="url(#appGrad)" name="Applications" />
              </AreaChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex items-center justify-center h-[220px] text-sm text-surface-400">No data yet</div>
          )}
        </div>

        <div className="ia-card p-5">
          <div className="mb-4">
            <h2 className="section-title">Hiring Pipeline</h2>
            <p className="section-subtitle">Candidates by stage</p>
          </div>
          {pipeline.length > 0 ? (
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={pipeline} layout="vertical" barSize={20}>
                <XAxis type="number" tick={{ fontSize: 11, fill: '#9CA3AF' }} axisLine={false} tickLine={false} />
                <YAxis type="category" dataKey="stage" tick={{ fontSize: 11, fill: '#6B7280' }} axisLine={false} tickLine={false} width={120} />
                <Tooltip contentStyle={{ background: '#0D1B2A', border: 'none', borderRadius: 8, fontSize: 12, color: '#fff' }} />
                <Bar dataKey="count" radius={[0, 4, 4, 0]}>
                  {pipeline.map((entry, i) => <Cell key={i} fill={entry.color} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex items-center justify-center h-[220px] text-sm text-surface-400">No applications yet</div>
          )}
        </div>
      </div>

      {topJobs.length > 0 && (
        <div className="ia-card">
          <div className="p-5 border-b border-surface-100">
            <h2 className="section-title">Top Performing Roles</h2>
            <p className="section-subtitle">By application count</p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-surface-100">
                  {['Job Title', 'Type', 'Status', 'Applications', 'Views'].map((h) => (
                    <th key={h} className="text-left text-xs font-semibold text-surface-500 uppercase tracking-wider px-4 py-3">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-surface-50">
                {topJobs.map((job: any) => (
                  <tr key={job.id} className="hover:bg-surface-50 transition-colors">
                    <td className="px-4 py-3 text-sm font-semibold text-navy-800">{job.title}</td>
                    <td className="px-4 py-3 text-xs text-surface-600">{job.type}</td>
                    <td className="px-4 py-3">
                      <span className={cn('text-xs font-medium px-2.5 py-0.5 rounded-full', job.status === 'ACTIVE' ? 'bg-green-50 text-green-700' : 'bg-surface-100 text-surface-500')}>
                        {job.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-sm font-bold text-navy-800">{job.applicationCount ?? 0}</td>
                    <td className="px-4 py-3 text-sm text-surface-600">{job.viewCount ?? 0}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </>
  );
}
