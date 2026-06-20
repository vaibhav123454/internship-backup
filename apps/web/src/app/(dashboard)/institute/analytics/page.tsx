'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { BarChart3, TrendingUp, Building2, CheckCircle2, Loader2, CalendarDays } from 'lucide-react';
import { cn } from '@/lib/utils';
import { apiClient } from '@/lib/api';

type PlacementRecord = {
  id: string;
  company: string;
  dept: string;
  packageValue?: number | null;
  offerDate?: string | null;
  status: 'PLACED' | 'SEEKING' | 'ACTIVE';
};

type PlacementStats = {
  total: number;
  placed: number;
  unplaced: number;
  placementRate: number;
  byBranch: Record<string, { total: number; placed: number }>;
  highestPackageLPA: number | null;
  avgPackageLPA: number | null;
  companiesVisited: number;
  records: PlacementRecord[];
};

type DriveRow = {
  id: string;
  title?: string;
  status?: string;
  driveDate?: string;
  company?: {
    name?: string;
    industry?: { name?: string | null } | null;
  } | null;
};

export default function AnalyticsPage() {
  const [stats, setStats] = useState<PlacementStats | null>(null);
  const [drives, setDrives] = useState<DriveRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      setError('');
      try {
        const instituteRes: any = await apiClient.get('/institutes/me');
        const institute = instituteRes?.data ?? instituteRes;

        const [statsRes, drivesRes] = await Promise.all([
          apiClient.get(`/institutes/${institute.id}/placement-stats`),
          apiClient.get(`/campus-drives?instituteId=${institute.id}&limit=200`),
        ]);

        setStats((statsRes as any)?.data ?? statsRes);
        setDrives(Array.isArray((drivesRes as any)?.data) ? (drivesRes as any).data : Array.isArray(drivesRes) ? drivesRes as any : []);
      } catch (err: any) {
        setStats(null);
        setDrives([]);
        setError(err?.response?.data?.message ?? 'Unable to load analytics right now.');
      } finally {
        setLoading(false);
      }
    };

    load();
  }, []);

  const records = stats?.records ?? [];

  const departmentStats = useMemo(
    () =>
      Object.entries(stats?.byBranch ?? {})
        .map(([dept, value]) => ({
          dept,
          placed: value.placed,
          total: value.total,
          rate: value.total > 0 ? Math.round((value.placed / value.total) * 100) : 0,
        }))
        .sort((a, b) => b.rate - a.rate || b.placed - a.placed),
    [stats?.byBranch]
  );

  const topRecruiters = useMemo(
    () =>
      Object.entries(
        records.reduce((acc, record) => {
          if (record.status !== 'PLACED' || !record.company) return acc;
          acc[record.company] = (acc[record.company] ?? 0) + 1;
          return acc;
        }, {} as Record<string, number>)
      )
        .map(([name, hired]) => ({ name, hired }))
        .sort((a, b) => b.hired - a.hired)
        .slice(0, 6),
    [records]
  );

  const sectorStats = useMemo(() => {
    const sectorMap = drives.reduce((acc, drive) => {
      const sector = drive.company?.industry?.name?.trim() || 'Unspecified';
      acc[sector] = (acc[sector] ?? 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    const total = Object.values(sectorMap).reduce((sum, value) => sum + value, 0);
    return Object.entries(sectorMap)
      .map(([sector, count], index) => ({
        sector,
        count,
        pct: total > 0 ? Math.round((count / total) * 100) : 0,
        color: ['bg-blue-500', 'bg-emerald-500', 'bg-amber-500', 'bg-red-500', 'bg-navy-600', 'bg-surface-400'][index % 6],
      }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 6);
  }, [drives]);

  const monthlyPlacements = useMemo(() => {
    const grouped = records.reduce((acc, record) => {
      if (record.status !== 'PLACED' || !record.offerDate) return acc;
      const date = new Date(record.offerDate);
      if (Number.isNaN(date.getTime())) return acc;
      const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
      acc[key] = (acc[key] ?? 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    return Object.entries(grouped)
      .sort(([a], [b]) => a.localeCompare(b))
      .slice(-6)
      .map(([month, placed]) => ({ month, placed }));
  }, [records]);

  const maxBar = Math.max(...monthlyPlacements.map((item) => item.placed), 1);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="w-8 h-8 animate-spin text-crimson-500" />
      </div>
    );
  }

  if (error) {
    return <div className="py-12 text-center text-sm text-red-500">{error}</div>;
  }

  return (
    <>
      <div className="mb-6">
        <h1 className="text-xl font-bold text-navy-900">Placement Analytics</h1>
        <p className="text-sm text-surface-500 mt-0.5">Live placement and campus drive insights from your institute</p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        {[
          { label: 'Placement Rate', href: '/institute/placements', value: `${stats?.placementRate ?? 0}%`, icon: TrendingUp, color: 'text-green-600', bg: 'bg-green-50' },
          { label: 'Highest Package', href: '/institute/placements', value: stats?.highestPackageLPA ? `${stats.highestPackageLPA} LPA` : '-', icon: CheckCircle2, color: 'text-blue-600', bg: 'bg-blue-50' },
          { label: 'Avg Package', href: '/institute/placements', value: stats?.avgPackageLPA ? `${stats.avgPackageLPA} LPA` : '-', icon: BarChart3, color: 'text-purple-600', bg: 'bg-purple-50' },
          { label: 'Companies Visited', href: '/institute/companies', value: String(stats?.companiesVisited ?? 0), icon: Building2, color: 'text-navy-600', bg: 'bg-navy-50' },
        ].map((item, index) => (
          <motion.div key={item.label} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: index * 0.06 }}>
            <Link href={item.href} className="ia-stat-card block transition-transform hover:-translate-y-0.5">
              <div className="flex items-start justify-between">
                <div>
                  <div className="ia-stat-value">{item.value}</div>
                  <div className="ia-stat-label mt-1">{item.label}</div>
                </div>
                <div className={cn('w-10 h-10 rounded-xl flex items-center justify-center', item.bg)}>
                  <item.icon className={cn('w-5 h-5', item.color)} />
                </div>
              </div>
            </Link>
          </motion.div>
        ))}
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-4 mb-4">
        <div className="xl:col-span-2 ia-card p-5">
          <h3 className="text-sm font-bold text-navy-800 mb-4">Placements by Month</h3>
          {monthlyPlacements.length === 0 ? (
            <div className="py-12 text-center text-sm text-surface-400">No placement offers recorded yet.</div>
          ) : (
            <>
              <div className="flex items-end gap-4 h-40">
                {monthlyPlacements.map((item, index) => (
                  <div key={item.month} className="flex-1 flex flex-col items-center gap-1">
                    <div className="text-xs font-bold text-navy-700">{item.placed}</div>
                    <div className="w-full flex flex-col justify-end" style={{ height: '112px' }}>
                      <motion.div
                        initial={{ height: 0 }}
                        animate={{ height: `${(item.placed / maxBar) * 100}%` }}
                        transition={{ delay: index * 0.08, duration: 0.5 }}
                        className="w-full bg-navy-700 rounded-t-md"
                      />
                    </div>
                    <div className="text-xs text-surface-500">{item.month}</div>
                  </div>
                ))}
              </div>
              <div className="flex items-center gap-2 mt-3 text-xs text-surface-500">
                <CalendarDays className="w-3.5 h-3.5" />
                Last {monthlyPlacements.length} months with recorded offers
              </div>
            </>
          )}
        </div>

        <div className="ia-card p-5">
          <h3 className="text-sm font-bold text-navy-800 mb-4">Campus Drive Sectors</h3>
          {sectorStats.length === 0 ? (
            <div className="py-12 text-center text-sm text-surface-400">No campus drives available yet.</div>
          ) : (
            <div className="space-y-3">
              {sectorStats.map((sector, index) => (
                <div key={sector.sector}>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="text-surface-700">{sector.sector}</span>
                    <span className="font-semibold text-navy-800">{sector.count}</span>
                  </div>
                  <div className="h-2 bg-surface-100 rounded-full overflow-hidden">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${sector.pct}%` }}
                      transition={{ delay: index * 0.08, duration: 0.5 }}
                      className={cn('h-full rounded-full', sector.color)}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
        <div className="ia-card p-5">
          <h3 className="text-sm font-bold text-navy-800 mb-4">Department Performance</h3>
          {departmentStats.length === 0 ? (
            <div className="py-12 text-center text-sm text-surface-400">No department placement data available.</div>
          ) : (
            <div className="space-y-4">
              {departmentStats.map((department, index) => (
                <motion.div key={department.dept} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: index * 0.05 }}>
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="text-sm font-semibold text-navy-800">{department.dept}</span>
                    <span className="text-xs font-bold text-navy-700">{department.placed}/{department.total} placed</span>
                  </div>
                  <div className="h-2 bg-surface-100 rounded-full overflow-hidden">
                    <div className={cn('h-full rounded-full', department.rate >= 80 ? 'bg-green-500' : department.rate >= 60 ? 'bg-amber-500' : 'bg-red-400')} style={{ width: `${department.rate}%` }} />
                  </div>
                </motion.div>
              ))}
            </div>
          )}
        </div>

        <div className="ia-card p-5">
          <h3 className="text-sm font-bold text-navy-800 mb-4">Top Recruiters</h3>
          {topRecruiters.length === 0 ? (
            <div className="py-12 text-center text-sm text-surface-400">No recruiters with placed students yet.</div>
          ) : (
            <div className="space-y-3">
              {topRecruiters.map((recruiter, index) => (
                <motion.div key={recruiter.name} initial={{ opacity: 0, x: 8 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: index * 0.05 }} className="flex items-center justify-between rounded-xl bg-surface-50 px-4 py-3">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-xl bg-navy-700 text-white text-xs font-bold flex items-center justify-center">
                      {recruiter.name.slice(0, 2).toUpperCase()}
                    </div>
                    <span className="text-sm font-semibold text-navy-800">{recruiter.name}</span>
                  </div>
                  <span className="text-sm font-bold text-green-700">{recruiter.hired} hired</span>
                </motion.div>
              ))}
            </div>
          )}
        </div>
      </div>
    </>
  );
}
