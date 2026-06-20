'use client';

import { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { Download, Building2, BriefcaseBusiness, GraduationCap, Loader2 } from 'lucide-react';
import Link from 'next/link';
import { cn } from '@/lib/utils';
import { apiClient } from '@/lib/api';

type PlacementRecord = {
  id: string;
  name: string;
  rollNo: string;
  dept: string;
  company: string;
  role: string;
  package: string;
  offerDate: string | null;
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
  company?: { name?: string | null } | null;
};

export default function ReportsPage() {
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
        setError(err?.response?.data?.message ?? 'Unable to load reports right now.');
      } finally {
        setLoading(false);
      }
    };

    load();
  }, []);

  const activeDrives = useMemo(
    () => drives.filter((drive) => String(drive.status ?? '').toUpperCase() !== 'CLOSED').length,
    [drives]
  );
  const activeDepartments = useMemo(
    () => Object.keys(stats?.byBranch ?? {}).filter(Boolean).length,
    [stats]
  );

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
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl font-bold text-navy-900">Reports</h1>
          <p className="text-sm text-surface-500 mt-0.5">Live placement data and export tools</p>
        </div>
        <Link href="/institute/reports/export" className="btn-primary flex items-center gap-2 text-sm">
          <Download className="w-4 h-4" /> Export Report
        </Link>
      </div>

      <div className="grid grid-cols-1 gap-4 mb-6 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { label: 'Total Students', value: stats?.total ?? 0, icon: GraduationCap, color: 'text-blue-600', bg: 'bg-blue-50' },
          { label: 'Placed Students', value: stats?.placed ?? 0, icon: BriefcaseBusiness, color: 'text-green-600', bg: 'bg-green-50' },
          { label: 'Departments', value: activeDepartments, icon: Building2, color: 'text-amber-600', bg: 'bg-amber-50' },
          { label: 'Active Drives', value: activeDrives, icon: Download, color: 'text-purple-600', bg: 'bg-purple-50' },
        ].map((item, index) => (
          <motion.div
            key={item.label}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.05 }}
            className="ia-stat-card"
          >
            <div className="flex items-start justify-between">
              <div>
                <div className="ia-stat-value">{item.value}</div>
                <div className="ia-stat-label mt-1">{item.label}</div>
              </div>
              <div className={cn('w-10 h-10 rounded-xl flex items-center justify-center', item.bg)}>
                <item.icon className={cn('w-5 h-5', item.color)} />
              </div>
            </div>
          </motion.div>
        ))}
      </div>

      <div className="ia-card p-6">
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="rounded-2xl border border-surface-100 bg-surface-50 p-4">
            <div className="text-sm font-semibold text-navy-900">Placement Overview</div>
            <div className="mt-3 space-y-2 text-sm text-surface-600">
              <div className="flex items-center justify-between">
                <span>Placement Rate</span>
                <span className="font-semibold text-navy-900">{stats?.placementRate ?? 0}%</span>
              </div>
              <div className="flex items-center justify-between">
                <span>Highest Package</span>
                <span className="font-semibold text-navy-900">
                  {stats?.highestPackageLPA ? `${stats.highestPackageLPA} LPA` : '-'}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span>Average Package</span>
                <span className="font-semibold text-navy-900">
                  {stats?.avgPackageLPA ? `${stats.avgPackageLPA} LPA` : '-'}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span>Companies Visited</span>
                <span className="font-semibold text-navy-900">{stats?.companiesVisited ?? 0}</span>
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-surface-100 bg-white p-4">
            <div className="text-sm font-semibold text-navy-900">Export Live Data</div>
            <p className="mt-2 text-sm text-surface-500">
              Hardcoded reports hata diye gaye hain. Ab aap sirf live institute data ko export screen se generate kar sakte ho.
            </p>
            <div className="mt-4">
              <Link href="/institute/reports/export" className="btn-primary inline-flex items-center gap-2 text-sm">
                <Download className="w-4 h-4" /> Open Export Tools
              </Link>
            </div>
          </div>
        </div>

        {!!stats && Object.keys(stats.byBranch ?? {}).length > 0 && (
          <div className="mt-6 border-t border-surface-100 pt-6">
            <div className="mb-3 text-sm font-semibold text-navy-900">Department Snapshot</div>
            <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
              {Object.entries(stats.byBranch).map(([department, value], index) => {
                const rate = value.total > 0 ? Number(((value.placed / value.total) * 100).toFixed(1)) : 0;
                return (
                  <motion.div
                    key={department}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.04 }}
                    className="rounded-2xl border border-surface-100 p-4"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div className="text-sm font-semibold text-navy-800">{department}</div>
                      <div className="text-xs font-bold text-navy-700">{rate}%</div>
                    </div>
                    <div className="mt-2 text-xs text-surface-500">
                      {value.placed}/{value.total} students placed
                    </div>
                  </motion.div>
                );
              })}
            </div>
          </div>
        )}

        {!stats && (
          <div className="py-12 text-center text-sm text-surface-400">
            No live report data available right now.
          </div>
        )}
      </div>
    </>
  );
}
