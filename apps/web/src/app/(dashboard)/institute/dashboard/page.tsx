'use client';

import { motion } from 'framer-motion';
import Link from 'next/link';
import {
  Users, Building2, Trophy, TrendingUp, ArrowRight,
  CalendarDays, Plus, Download, Upload, ChevronRight, Sparkles, Loader2
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useInstituteAnalytics } from '@/hooks/use-analytics';

export default function InstituteDashboard() {
  const { data, isLoading } = useInstituteAnalytics();
  const analytics = (data as any)?.data ?? data ?? {};

  const totalStudents = analytics.totalStudents ?? 0;
  const placedStudents = analytics.placedStudents ?? 0;
  const campusDrivesCount = analytics.campusDrives ?? 0;
  const upcomingDrives: any[] = analytics.upcomingDrives ?? [];
  const placementRate = totalStudents > 0
    ? ((placedStudents / totalStudents) * 100).toFixed(1)
    : '0';

  const stats = [
    { label: 'Total Students', value: totalStudents.toLocaleString('en-IN'), change: '', href: '/institute/students', icon: Users, color: 'text-blue-600', bg: 'bg-blue-50' },
    { label: 'Placed', value: placedStudents.toLocaleString('en-IN'), change: `${placementRate}% rate`, href: '/institute/placements?status=PLACED', icon: Trophy, color: 'text-green-600', bg: 'bg-green-50' },
    { label: 'Campus Drives', value: campusDrivesCount.toLocaleString('en-IN'), change: `${upcomingDrives.length} upcoming`, href: '/institute/drives', icon: CalendarDays, color: 'text-purple-600', bg: 'bg-purple-50' },
    { label: 'Upcoming', value: upcomingDrives.length.toString(), change: '', href: '/institute/drives?filter=UPCOMING', icon: Building2, color: 'text-amber-600', bg: 'bg-amber-50' },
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
      <div className="flex items-center gap-3 mb-6 flex-wrap">
        <Link href="/institute/students" className="btn-primary flex items-center gap-2 text-sm">
          <Plus className="w-4 h-4" /> Add Student
        </Link>
        <Link href="/institute/drives/new" className="btn-primary flex items-center gap-2 text-sm">
          <Plus className="w-4 h-4" /> Invite Company for Drive
        </Link>
        <Link href="/institute/students/upload" className="btn-secondary flex items-center gap-2 text-sm">
          <Upload className="w-4 h-4" /> Bulk Upload Students
        </Link>
        <Link href="/institute/reports/export" className="btn-outline flex items-center gap-2 text-sm">
          <Download className="w-4 h-4" /> Export Placement Report
        </Link>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        {stats.map((stat, i) => (
          <motion.div key={stat.label} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.08 }}>
            <Link href={stat.href} className="ia-stat-card block transition-transform hover:-translate-y-0.5">
              <div className="flex items-start justify-between">
                <div>
                  <div className="ia-stat-value">{stat.value}</div>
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

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <div className="xl:col-span-2 space-y-6">

          <div className="ia-card">
            <div className="flex items-center justify-between p-5 border-b border-surface-100">
              <div>
                <h2 className="section-title">Upcoming Campus Drives</h2>
                <p className="section-subtitle">{upcomingDrives.length} drives scheduled</p>
              </div>
              <Link href="/institute/drives" className="text-xs font-semibold text-crimson-500 flex items-center gap-1">
                Manage Drives <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            {upcomingDrives.length === 0 ? (
              <div className="py-10 text-center text-sm text-surface-400">No upcoming drives. Invite a company to get started.</div>
            ) : (
              <div className="divide-y divide-surface-100">
                {upcomingDrives.map((drive: any) => (
                  <div key={drive.id} className="p-4 flex items-center gap-4">
                    <div className="w-10 h-10 rounded-xl bg-navy-800 text-white flex items-center justify-center font-bold text-sm shrink-0 overflow-hidden">
                      {drive.company?.logoUrl ? (
                        <img src={drive.company.logoUrl} alt="" className="w-full h-full object-cover" />
                      ) : (
                        drive.company?.name?.charAt(0) ?? 'C'
                      )}
                    </div>
                    <div className="flex-1">
                      <div className="text-sm font-semibold text-navy-800">{drive.company?.name ?? drive.title}</div>
                      <div className="text-xs text-surface-500 mt-0.5">
                        {drive.driveDate ? new Date(drive.driveDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : ''} · {drive.status}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className={cn(
                        'text-xs font-medium px-2.5 py-0.5 rounded-full',
                        drive.status === 'UPCOMING' ? 'badge-navy' : 'bg-amber-50 text-amber-700',
                      )}>
                        {drive.status}
                      </span>
                      <Link href={`/institute/drives/${drive.id}`}>
                        <ChevronRight className="w-4 h-4 text-surface-300" />
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="space-y-6">
          <div className="ia-card p-5">
            <h2 className="section-title text-base mb-4">Quick Reports</h2>
            <div className="space-y-2">
              {[
                { label: 'NAAC Placement Report', icon: '📊' },
                { label: 'NIRF Data Export', icon: '📋' },
                { label: 'Dept-wise Summary', icon: '🏫' },
                { label: 'Offer Letter Tracker', icon: '📄' },
                { label: 'PPO Tracking Sheet', icon: '⭐' },
              ].map((r) => (
                <button
                  key={r.label}
                  className="w-full flex items-center gap-3 p-2.5 rounded-lg hover:bg-surface-50 transition-colors group text-left"
                >
                  <span className="text-base">{r.icon}</span>
                  <span className="text-sm font-medium text-surface-700 flex-1">{r.label}</span>
                  <Download className="w-3.5 h-3.5 text-surface-300 group-hover:text-crimson-500 transition-colors" />
                </button>
              ))}
            </div>
          </div>

          <div className="ia-card p-5 bg-crimson-50 border-crimson-200">
            <div className="flex items-start gap-3">
              <Sparkles className="w-5 h-5 text-crimson-500 shrink-0 mt-0.5" />
              <div>
                <div className="text-sm font-bold text-crimson-700 mb-1">Placement Tip</div>
                <p className="text-xs text-crimson-600 leading-relaxed">
                  Students with complete profiles including GitHub and LinkedIn links have a 28% higher placement rate.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
