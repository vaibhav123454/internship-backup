'use client';

import { motion } from 'framer-motion';
import Link from 'next/link';
import {
  Users, BriefcaseBusiness, Send, Eye, TrendingUp, ArrowRight,
  Plus, Filter, ChevronRight, CalendarDays,
  Clock, CheckCircle2, Sparkles, Loader2
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';
import { useEmployerAnalytics } from '@/hooks/use-analytics';
import { getOpportunityEditLockReason, isOpportunityEditLocked } from '@/lib/opportunity-edit-window';

const STATUS_COLORS: Record<string, string> = {
  APPLIED: 'bg-blue-50 text-blue-700',
  UNDER_REVIEW: 'bg-amber-50 text-amber-700',
  SHORTLISTED: 'bg-purple-50 text-purple-700',
  INTERVIEW_SCHEDULED: 'bg-indigo-50 text-indigo-700',
  OFFER_EXTENDED: 'bg-green-50 text-green-700',
  OFFER_ACCEPTED: 'bg-emerald-50 text-emerald-700',
  REJECTED: 'bg-red-50 text-red-600',
};

const PIPELINE_COLORS = ['bg-blue-500', 'bg-indigo-500', 'bg-purple-500', 'bg-amber-500', 'bg-green-500', 'bg-emerald-600'];

export default function EmployerDashboard() {
  const { data, isLoading } = useEmployerAnalytics();
  const analytics = (data as any)?.data ?? data ?? {};
  const currentTimeMs = Date.now();

  const totalApps = analytics.totalApplications ?? 0;
  const byStatus: Record<string, number> = analytics.applicationsByStatus ?? {};
  const topJobs: any[] = analytics.topOpportunities ?? [];
  const dayMap: Record<string, number> = analytics.applicationsByDay ?? {};

  const chartData = Object.entries(dayMap)
    .slice(-7)
    .map(([date, count]) => ({
      day: new Date(date).toLocaleDateString('en-IN', { weekday: 'short' }),
      applications: count,
    }));

  const pipeline = Object.entries(byStatus).map(([stage, count], i) => ({
    stage,
    count,
    color: PIPELINE_COLORS[i % PIPELINE_COLORS.length],
    pct: totalApps > 0 ? Math.round((count / totalApps) * 100) : 0,
  }));

  const stats = [
    { label: 'Active Jobs', value: analytics.activeOpportunities ?? 0, icon: BriefcaseBusiness, color: 'text-blue-600', bg: 'bg-blue-50', href: '/employer/jobs' },
    { label: 'Total Applicants', value: totalApps, icon: Users, color: 'text-purple-600', bg: 'bg-purple-50', href: '/employer/applications' },
    { label: 'Shortlisted', value: byStatus['SHORTLISTED'] ?? 0, icon: CheckCircle2, color: 'text-green-600', bg: 'bg-green-50', href: '/employer/applications?status=SHORTLISTED' },
    { label: 'Interviews', value: byStatus['INTERVIEW_SCHEDULED'] ?? 0, icon: CalendarDays, color: 'text-crimson-600', bg: 'bg-crimson-50', href: '/employer/interviews' },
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
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        {stats.map((stat, i) => (
          <motion.div key={stat.label} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.08 }}>
            <Link href={stat.href} className="ia-stat-card block transition-transform hover:-translate-y-0.5">
              <div className="flex items-start justify-between">
                <div>
                  <div className="ia-stat-value">{stat.value.toLocaleString('en-IN')}</div>
                  <div className="ia-stat-label mt-1">{stat.label}</div>
                </div>
                <div className={cn('w-10 h-10 rounded-xl flex items-center justify-center', stat.bg)}>
                  <stat.icon className={cn('w-5 h-5', stat.color)} />
                </div>
              </div>
            </Link>
          </motion.div>
        ))}
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <div className="xl:col-span-2 space-y-6">

          <div className="ia-card p-5">
            <div className="flex items-center justify-between mb-5">
              <div>
                <h2 className="section-title">Application Trends</h2>
                <p className="section-subtitle">Last 7 days</p>
              </div>
            </div>
            {chartData.length > 0 ? (
              <ResponsiveContainer width="100%" height={220}>
                <AreaChart data={chartData}>
                  <defs>
                    <linearGradient id="appGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#C41E3A" stopOpacity={0.15} />
                      <stop offset="95%" stopColor="#C41E3A" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <XAxis dataKey="day" tick={{ fontSize: 12, fill: '#9CA3AF' }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 12, fill: '#9CA3AF' }} axisLine={false} tickLine={false} />
                  <Tooltip contentStyle={{ background: '#0D1B2A', border: 'none', borderRadius: 8, fontSize: 12, color: '#fff' }} />
                  <Area type="monotone" dataKey="applications" stroke="#C41E3A" strokeWidth={2} fill="url(#appGrad)" />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex items-center justify-center h-[220px] text-sm text-surface-400">No application data yet</div>
            )}
          </div>

          {pipeline.length > 0 && (
            <div className="ia-card p-5">
              <div className="flex items-center justify-between mb-5">
                <div>
                  <h2 className="section-title">Hiring Pipeline</h2>
                  <p className="section-subtitle">Across all active roles</p>
                </div>
                <Link href="/employer/analytics" className="text-xs font-semibold text-crimson-500 hover:text-crimson-600 flex items-center gap-1">
                  Full Analytics <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
              <div className="space-y-3">
                {pipeline.map((stage) => (
                  <div key={stage.stage}>
                    <div className="flex items-center justify-between text-sm mb-1.5">
                      <span className="font-medium text-surface-700">{stage.stage.replace(/_/g, ' ')}</span>
                      <span className="font-bold text-navy-800">{stage.count}</span>
                    </div>
                    <div className="h-2.5 bg-surface-100 rounded-full overflow-hidden">
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: `${Math.max(stage.pct, 2)}%` }}
                        transition={{ duration: 0.8, delay: 0.2 }}
                        className={cn('h-full rounded-full', stage.color)}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="ia-card">
            <div className="flex items-center justify-between p-5 border-b border-surface-100">
              <div>
                <h2 className="section-title">Top Performing Roles</h2>
                <p className="section-subtitle">By application count</p>
              </div>
              <Link href="/employer/applications" className="text-xs font-semibold text-crimson-500 flex items-center gap-1">
                View all <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
            {topJobs.length === 0 ? (
              <div className="py-8 text-center text-sm text-surface-400">No job postings yet</div>
            ) : (
              <div className="divide-y divide-surface-100">
                {topJobs.map((job: any) => (
                  <Link
                    key={job.id}
                    href={job.slug && !isOpportunityEditLocked(job, currentTimeMs) ? `/employer/jobs/${job.slug}/edit` : '/employer/jobs'}
                    className="flex items-center gap-4 p-4 hover:bg-surface-50 transition-colors"
                  >
                    <div className="flex-1 min-w-0">
                      <div className="text-sm font-semibold text-navy-800">{job.title}</div>
                      <div className="text-xs text-surface-500">{job.type} · {job.status}</div>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="text-xs text-surface-500">{job.applicationCount ?? 0} applicants</span>
                      <span className="text-xs text-surface-400">{job.viewCount ?? 0} views</span>
                      <ChevronRight className="w-4 h-4 text-surface-300 hover:text-surface-500" />
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="space-y-6">
          <div className="ia-card p-5 bg-gradient-navy text-white">
            <div className="flex items-center gap-2 mb-3">
              <Plus className="w-4 h-4 text-crimson-400" />
              <span className="text-sm font-bold">Post a New Role</span>
            </div>
            <p className="text-xs text-white/60 mb-4">Reach qualified candidates instantly</p>
            <Link href="/employer/jobs/new" className="w-full btn-primary flex items-center justify-center gap-2 text-sm h-9">
              Post a Job <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="ia-card">
            <div className="flex items-center justify-between p-4 border-b border-surface-100">
              <h2 className="section-title text-base">Active Roles</h2>
              <Link href="/employer/jobs" className="text-xs text-crimson-500 font-semibold flex items-center gap-1">
                Manage <ArrowRight className="w-3 h-3" />
              </Link>
            </div>
            {topJobs.filter((j: any) => j.status === 'ACTIVE').length === 0 ? (
              <div className="py-6 text-center text-sm text-surface-400">No active roles</div>
            ) : (
              <div className="divide-y divide-surface-100">
                {topJobs.filter((j: any) => j.status === 'ACTIVE').map((job: any) => (
                  <div key={job.id} className="p-4 hover:bg-surface-50 transition-colors">
                    <Link
                      href={job.slug && !isOpportunityEditLocked(job, currentTimeMs) ? `/employer/jobs/${job.slug}/edit` : '/employer/jobs'}
                      className="block"
                    >
                      <div className="text-sm font-semibold text-navy-800">{job.title}</div>
                    </Link>
                    <div className="mt-1.5 flex items-center justify-between">
                      <Link
                        href={`/employer/applications?opportunityId=${encodeURIComponent(job.id)}`}
                        className="text-xs font-medium text-crimson-500 hover:text-crimson-600 hover:underline"
                      >
                        {job.applicationCount ?? 0} applicants
                      </Link>
                      {job.applicationDeadline && (
                        <span className="text-xs text-surface-400 flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          {new Date(job.applicationDeadline).toLocaleDateString()}
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="ia-card p-5">
            <div className="flex items-center gap-2 mb-4">
              <Sparkles className="w-4 h-4 text-crimson-500" />
              <h2 className="section-title text-base">Quick Actions</h2>
            </div>
            <div className="space-y-2">
              {[
                { label: 'View All Applications', href: '/employer/applications', icon: Users },
                { label: 'Analytics', href: '/employer/analytics', icon: TrendingUp },
                { label: 'Schedule Interview', href: '/employer/interviews', icon: CalendarDays },
                { label: 'Team Members', href: '/employer/team', icon: Filter },
              ].map((a) => (
                <Link key={a.href} href={a.href} className="flex items-center gap-2.5 p-2 rounded-lg hover:bg-surface-50 text-sm text-surface-700 group transition-colors">
                  <a.icon className="w-4 h-4 text-surface-400 group-hover:text-crimson-500 transition-colors" />
                  {a.label}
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
