'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { motion } from 'framer-motion';
import { TrendingUp, Building2, Users, CheckCircle2, Search, Loader2 } from 'lucide-react';
import { cn, matchesSearchText, sanitizeSearchInput } from '@/lib/utils';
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

export default function PlacementsPage() {
  const searchParams = useSearchParams();
  const [stats, setStats] = useState<PlacementStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState(searchParams.get('status') ?? 'All');

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      setError('');
      try {
        const instituteRes: any = await apiClient.get('/institutes/me');
        const institute = instituteRes?.data ?? instituteRes;
        const statsRes: any = await apiClient.get(`/institutes/${institute.id}/placement-stats`);
        setStats((statsRes?.data ?? statsRes) as PlacementStats);
      } catch (err: any) {
        setStats(null);
        setError(err?.response?.data?.message ?? 'Unable to load placement data right now.');
      } finally {
        setLoading(false);
      }
    };

    load();
  }, []);

  useEffect(() => {
    setStatusFilter(searchParams.get('status') ?? 'All');
  }, [searchParams]);

  const records = stats?.records ?? [];
  const filtered = useMemo(() => records.filter((record) => {
    const matchSearch = matchesSearchText(
      [record.name, record.rollNo, record.dept, record.company, record.role].join(' '),
      search
    );
    const matchStatus = statusFilter === 'All' || record.status === statusFilter;
    return matchSearch && matchStatus;
  }), [records, search, statusFilter]);

  const departmentStats = Object.entries(stats?.byBranch ?? {}).map(([dept, value]) => ({
    dept,
    placed: value.placed,
    total: value.total,
    rate: value.total > 0 ? Math.round((value.placed / value.total) * 100) : 0,
  }));

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="w-8 h-8 animate-spin text-crimson-500" />
      </div>
    );
  }

  return (
    <>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl font-bold text-navy-900">Placements</h1>
          <p className="text-sm text-surface-500 mt-0.5">Live placement data from your institute</p>
        </div>
      </div>

      <div className="grid grid-cols-4 gap-4 mb-6">
        {[
          { label: 'Total Placed', href: '/institute/placements?status=PLACED', value: stats?.placed ?? 0, icon: CheckCircle2, color: 'text-green-600', bg: 'bg-green-50' },
          { label: 'Still Seeking', href: '/institute/placements?status=SEEKING', value: stats?.unplaced ?? 0, icon: Users, color: 'text-amber-600', bg: 'bg-amber-50' },
          { label: 'Avg Package', href: '/institute/placements', value: stats?.avgPackageLPA ? `${stats.avgPackageLPA} LPA` : '-', icon: TrendingUp, color: 'text-blue-600', bg: 'bg-blue-50' },
          { label: 'Companies Visited', href: '/institute/companies', value: stats?.companiesVisited ?? 0, icon: Building2, color: 'text-navy-600', bg: 'bg-navy-50' },
        ].map((stat, index) => (
          <motion.div key={stat.label} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: index * 0.06 }}>
            <Link href={stat.href} className="ia-stat-card block transition-transform hover:-translate-y-0.5">
              <div className="flex items-start justify-between">
                <div><div className="ia-stat-value">{stat.value}</div><div className="ia-stat-label mt-1">{stat.label}</div></div>
                <div className={cn('w-10 h-10 rounded-xl flex items-center justify-center', stat.bg)}>
                  <stat.icon className={cn('w-5 h-5', stat.color)} />
                </div>
              </div>
            </Link>
          </motion.div>
        ))}
      </div>

      <div className="grid grid-cols-2 gap-4 mb-6">
        {departmentStats.map((department, index) => (
          <motion.div key={department.dept} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: index * 0.06 }} className="ia-card p-4">
            <div className="flex items-center justify-between mb-3">
              <span className="text-sm font-bold text-navy-800">{department.dept}</span>
              <span className="text-xs font-bold text-navy-700">{department.rate}% placed</span>
            </div>
            <div className="h-2 bg-surface-100 rounded-full overflow-hidden mb-3">
              <motion.div initial={{ width: 0 }} animate={{ width: `${department.rate}%` }} transition={{ delay: index * 0.06 + 0.3, duration: 0.6 }}
                className={cn('h-full rounded-full', department.rate >= 80 ? 'bg-green-500' : department.rate >= 60 ? 'bg-amber-500' : 'bg-red-400')} />
            </div>
            <div className="flex justify-between text-xs text-surface-500">
              <span>{department.placed}/{department.total} students</span>
            </div>
          </motion.div>
        ))}
      </div>

      <div className="ia-card">
        <div className="flex items-center gap-3 p-4 border-b border-surface-100 flex-wrap">
          <div className="flex items-center gap-2 flex-1 min-w-[200px] bg-surface-50 border border-surface-200 rounded-lg px-3 py-2">
            <Search className="w-4 h-4 text-surface-400" />
            <input className="flex-1 bg-transparent text-sm outline-none placeholder:text-surface-400" placeholder="Search students..." value={search} onChange={(event) => setSearch(sanitizeSearchInput(event.target.value))} />
          </div>
          {['All', 'PLACED', 'SEEKING', 'ACTIVE'].map((filter) => (
            <button key={filter} onClick={() => setStatusFilter(filter)}
              className={cn('text-xs font-semibold px-3 py-1.5 rounded-full transition-colors',
                statusFilter === filter ? 'bg-navy-800 text-white' : 'bg-surface-100 text-surface-600 hover:bg-surface-200'
              )}>
              {filter === 'All' ? 'All' : filter === 'PLACED' ? 'Placed' : filter === 'SEEKING' ? 'Seeking' : 'Active'}
            </button>
          ))}
        </div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead><tr className="border-b border-surface-100">
              {['Student', 'Roll No', 'Dept', 'Company', 'Role', 'Package', 'Offer Date', 'Status'].map((heading) => (
                <th key={heading} className="text-left text-xs font-semibold text-surface-500 uppercase tracking-wider px-4 py-3">{heading}</th>
              ))}
            </tr></thead>
            <tbody className="divide-y divide-surface-50">
              {filtered.map((record, index) => (
                <motion.tr key={record.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: index * 0.03 }} className="hover:bg-surface-50 transition-colors">
                  <td className="px-4 py-3 text-sm font-semibold text-navy-800">{record.name}</td>
                  <td className="px-4 py-3 text-sm text-surface-600">{record.rollNo || '-'}</td>
                  <td className="px-4 py-3 text-sm text-surface-600">{record.dept || '-'}</td>
                  <td className="px-4 py-3 text-sm text-surface-600">{record.company || '-'}</td>
                  <td className="px-4 py-3 text-sm text-surface-600">{record.role || '-'}</td>
                  <td className="px-4 py-3 text-sm font-semibold text-green-700">{record.package || '-'}</td>
                  <td className="px-4 py-3 text-sm text-surface-500">{record.offerDate ? new Date(record.offerDate).toLocaleDateString('en-IN') : '-'}</td>
                  <td className="px-4 py-3">
                    <span className={cn('text-xs font-medium px-2.5 py-0.5 rounded-full',
                      record.status === 'PLACED'
                        ? 'bg-green-50 text-green-700'
                        : record.status === 'SEEKING'
                          ? 'bg-amber-50 text-amber-700'
                          : 'bg-blue-50 text-blue-700'
                    )}>
                      {record.status}
                    </span>
                  </td>
                </motion.tr>
              ))}
            </tbody>
          </table>
          {error && <div className="py-10 text-center text-sm text-red-500">{error}</div>}
          {!error && filtered.length === 0 && <div className="py-16 text-center text-sm text-surface-400">No records match your filters.</div>}
        </div>
      </div>
    </>
  );
}
