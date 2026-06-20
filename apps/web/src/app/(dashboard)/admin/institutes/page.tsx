'use client';

import { useState, useRef, useEffect } from 'react';
import Link from 'next/link';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { motion, AnimatePresence } from 'framer-motion';
import {
  GraduationCap, Search, Filter, MoreHorizontal, CheckCircle2, Clock,
  Users, Trophy, Download, Loader2, X, ShieldCheck, ShieldX, XCircle,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import api from '@/lib/api';
import toast from 'react-hot-toast';
import { AdminPagination } from '@/components/admin/admin-pagination';

const PAGE_SIZE = 20;

const STATUS_ICONS: Record<string, React.ReactNode> = {
  VERIFIED: <CheckCircle2 className="w-4 h-4 text-green-500" />,
  PENDING: <Clock className="w-4 h-4 text-amber-400" />,
  UNVERIFIED: <Clock className="w-4 h-4 text-surface-400" />,
  REJECTED: <XCircle className="w-4 h-4 text-red-500" />,
};

function ActionMenu({ institute, onVerify, onReject }: {
  institute: any;
  onVerify: (id: string) => void;
  onReject: (id: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => setOpen((v) => !v)}
        className="p-1.5 rounded-lg hover:bg-surface-100 transition-colors"
      >
        <MoreHorizontal className="w-4 h-4 text-surface-400" />
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: -4 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: -4 }}
            transition={{ duration: 0.1 }}
            className="absolute right-0 top-full mt-1 z-20 w-48 bg-white border border-surface-200 rounded-xl shadow-lg py-1"
          >
            {institute.verificationStatus !== 'VERIFIED' && (
              <button
                onClick={() => { onVerify(institute.id); setOpen(false); }}
                className="w-full flex items-center gap-2 px-3 py-2 text-sm text-green-700 hover:bg-green-50 transition-colors"
              >
                <ShieldCheck className="w-3.5 h-3.5" /> Verify Institute
              </button>
            )}
            {institute.verificationStatus !== 'REJECTED' && (
              <button
                onClick={() => { onReject(institute.id); setOpen(false); }}
                className="w-full flex items-center gap-2 px-3 py-2 text-sm text-red-600 hover:bg-red-50 transition-colors"
              >
                <ShieldX className="w-3.5 h-3.5" /> Reject
              </button>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function FilterPanel({ open, statusFilter, typeFilter, onStatus, onType, onClose }: {
  open: boolean;
  statusFilter: string;
  typeFilter: string;
  onStatus: (v: string) => void;
  onType: (v: string) => void;
  onClose: () => void;
}) {
  if (!open) return null;
  return (
    <motion.div
      initial={{ opacity: 0, y: -8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -8 }}
      className="absolute right-0 top-full mt-1 z-30 bg-white border border-surface-200 rounded-xl shadow-lg p-4 w-60"
    >
      <div className="flex items-center justify-between mb-3">
        <span className="text-xs font-bold text-surface-600 uppercase tracking-wider">Filter</span>
        <button onClick={onClose}><X className="w-3.5 h-3.5 text-surface-400" /></button>
      </div>
      <div className="space-y-3">
        <div>
          <label className="text-xs font-medium text-surface-500 mb-1 block">Status</label>
          <select
            value={statusFilter}
            onChange={(e) => onStatus(e.target.value)}
            className="w-full text-sm border border-surface-200 rounded-lg px-3 py-2 bg-white outline-none"
          >
            <option value="">All</option>
            <option value="PENDING">Pending</option>
            <option value="VERIFIED">Verified</option>
            <option value="REJECTED">Rejected</option>
            <option value="UNVERIFIED">Unverified</option>
          </select>
        </div>
      </div>
      <button onClick={() => { onStatus(''); onType(''); onClose(); }} className="mt-2 w-full text-xs text-surface-500 hover:text-navy-700 py-1">
        Clear
      </button>
    </motion.div>
  );
}

function downloadCSV(rows: any[]) {
  const headers = ['Name', 'Type', 'City', 'TPO Email', 'Students', 'Placement Rate', 'Status', 'Joined'];
  const lines = [
    headers.join(','),
    ...rows.map((item) => [
      item.name,
      item.instituteType ?? '',
      item.city ?? '',
      item.instituteProfile?.user?.email ?? item.contactEmail ?? '',
      item.totalStudents ?? item._count?.students ?? '',
      item.placementRate ?? '',
      item.verificationStatus,
      item.createdAt?.slice(0, 10),
    ].join(',')),
  ];
  const blob = new Blob([lines.join('\n')], { type: 'text/csv' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = `institutes_export_${new Date().toISOString().slice(0, 10)}.csv`;
  anchor.click();
  URL.revokeObjectURL(url);
}

export default function AdminInstitutesPage() {
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [filterOpen, setFilterOpen] = useState(false);
  const [exported, setExported] = useState(false);
  const [page, setPage] = useState(1);
  const filterRef = useRef<HTMLDivElement>(null);
  const queryClient = useQueryClient();

  useEffect(() => {
    const timeoutId = setTimeout(() => setDebouncedSearch(search), 400);
    return () => clearTimeout(timeoutId);
  }, [search]);

  useEffect(() => {
    setPage(1);
  }, [debouncedSearch, statusFilter, typeFilter]);

  const { data: res, isLoading } = useQuery({
    queryKey: ['admin-institutes', debouncedSearch, statusFilter, page],
    queryFn: () =>
      api.get(`/admin/institutes?page=${page}&limit=${PAGE_SIZE}&search=${debouncedSearch}&status=${statusFilter}`),
  });

  const institutes: any[] = res?.data ?? [];
  const total = res?.meta?.total ?? 0;
  const totalPages = Math.max(1, res?.meta?.totalPages ?? 1);
  const totalStudents = institutes.reduce((sum, item) => sum + Number(item.totalStudents ?? item._count?.students ?? 0), 0);

  const verify = useMutation({
    mutationFn: ({ id, approved }: { id: string; approved: boolean }) =>
      api.patch(`/admin/verifications/institute/${id}`, { approved }),
    onSuccess: (_, { approved }) => {
      queryClient.invalidateQueries({ queryKey: ['admin-institutes'] });
      toast.success(approved ? 'Institute verified' : 'Institute rejected');
    },
    onError: (err: any) => toast.error(err?.response?.data?.message ?? 'Action failed'),
  });

  const handleExport = () => {
    downloadCSV(institutes);
    setExported(true);
    setTimeout(() => setExported(false), 2500);
  };

  const hasFilters = !!statusFilter || !!typeFilter;

  return (
    <>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl font-bold text-navy-900">Partner Institutes</h1>
          <p className="text-sm text-surface-500 mt-0.5">
            {total > 0 ? `${total.toLocaleString('en-IN')} partner institutes` : 'Loading...'}
          </p>
        </div>
        <button
          onClick={handleExport}
          className={cn('flex items-center gap-2 text-sm transition-colors', exported ? 'btn-secondary text-green-700' : 'btn-primary')}
        >
          {exported ? <><CheckCircle2 className="w-4 h-4 text-green-600" /> Exported!</> : <><Download className="w-4 h-4" /> Export</>}
        </button>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        {[
          { label: 'Partner Institutes', href: '/admin/institutes', value: total.toLocaleString('en-IN'), icon: GraduationCap, color: 'text-purple-600', bg: 'bg-purple-50' },
          { label: 'Total Students', href: '/admin/institutes', value: totalStudents.toLocaleString('en-IN'), icon: Users, color: 'text-blue-600', bg: 'bg-blue-50' },
          { label: 'Verified', href: '/admin/verifications?status=VERIFIED', value: institutes.filter((item) => item.verificationStatus === 'VERIFIED').length.toString(), icon: Trophy, color: 'text-green-600', bg: 'bg-green-50' },
          { label: 'Pending', href: '/admin/verifications?status=PENDING', value: institutes.filter((item) => item.verificationStatus === 'PENDING').length.toString(), icon: Clock, color: 'text-amber-500', bg: 'bg-amber-50' },
        ].map((stat, index) => (
          <Link key={stat.label} href={stat.href} className="block">
            <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: index * 0.06 }} className="ia-stat-card cursor-pointer transition-transform hover:-translate-y-0.5">
              <div className="flex items-start justify-between">
                <div>
                  <div className="ia-stat-value">{stat.value}</div>
                  <div className="ia-stat-label mt-1">{stat.label}</div>
                </div>
                <div className={cn('w-10 h-10 rounded-xl flex items-center justify-center', stat.bg)}>
                  <stat.icon className={cn('w-5 h-5', stat.color)} />
                </div>
              </div>
            </motion.div>
          </Link>
        ))}
      </div>

      <div className="ia-card">
        <div className="flex items-center gap-3 p-4 border-b border-surface-100">
          <div className="flex items-center gap-2 flex-1 bg-surface-50 border border-surface-200 rounded-lg px-3 py-2">
            <Search className="w-4 h-4 text-surface-400" />
            <input
              className="flex-1 bg-transparent text-sm outline-none placeholder:text-surface-400"
              placeholder="Search institutes, city, email..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <div ref={filterRef} className="relative">
            <button
              onClick={() => setFilterOpen((value) => !value)}
              className={cn(
                'p-2 rounded-lg border transition-colors flex items-center gap-1',
                hasFilters ? 'border-navy-600 bg-navy-50 text-navy-700' : 'border-surface-200 hover:bg-surface-50 text-surface-500',
              )}
            >
              <Filter className="w-4 h-4" />
              {hasFilters && <span className="text-xs font-semibold">Filtered</span>}
            </button>
            <AnimatePresence>
              <FilterPanel
                open={filterOpen}
                statusFilter={statusFilter}
                typeFilter={typeFilter}
                onStatus={setStatusFilter}
                onType={setTypeFilter}
                onClose={() => setFilterOpen(false)}
              />
            </AnimatePresence>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-surface-100">
                {['Institute', 'Type', 'City', 'TPO / Contact', 'Students', 'Placement %', 'Status', 'Actions'].map((heading) => (
                  <th key={heading} className="text-left text-xs font-semibold text-surface-500 uppercase tracking-wider px-4 py-3">{heading}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-surface-50">
              {isLoading ? (
                <tr><td colSpan={8} className="px-4 py-10 text-center"><Loader2 className="w-6 h-6 animate-spin text-navy-600 mx-auto" /></td></tr>
              ) : institutes.length === 0 ? (
                <tr><td colSpan={8} className="px-4 py-10 text-center text-sm text-surface-400">No institutes found</td></tr>
              ) : institutes.map((institute) => {
                const placementRate = institute.placementRate ? Number(institute.placementRate).toFixed(0) : null;
                const tpoName = [institute.instituteProfile?.user?.firstName, institute.instituteProfile?.user?.lastName].filter(Boolean).join(' ');
                const tpoEmail = institute.instituteProfile?.user?.email ?? institute.contactEmail ?? '—';

                return (
                  <tr key={institute.id} className="hover:bg-surface-50 transition-colors">
                    <td className="px-4 py-3">
                      <Link href={`/admin/institutes/${institute.id}`} className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-lg bg-green-600 text-white text-xs font-bold flex items-center justify-center shrink-0">
                          {institute.name?.charAt(0) ?? 'I'}
                        </div>
                        <div className="text-sm font-semibold text-navy-800 hover:text-crimson-600">{institute.name}</div>
                      </Link>
                    </td>
                    <td className="px-4 py-3">
                      <span className="text-xs font-medium bg-surface-100 text-surface-600 px-2.5 py-0.5 rounded-full">
                        {institute.instituteType ?? '—'}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-sm text-surface-600">{institute.city ?? '—'}</td>
                    <td className="px-4 py-3">
                      <div className="text-sm text-navy-800">{tpoName || 'Primary contact'}</div>
                      <div className="text-xs text-surface-500">{tpoEmail}</div>
                    </td>
                    <td className="px-4 py-3 text-sm font-semibold text-navy-800">
                      <Link href={`/admin/institutes/${institute.id}`} className="hover:text-crimson-600">
                        {Number(institute.totalStudents ?? institute._count?.students ?? 0).toLocaleString('en-IN')}
                      </Link>
                    </td>
                    <td className="px-4 py-3">
                      {placementRate ? (
                        <div className="flex items-center gap-2">
                          <div className="flex-1 h-1.5 bg-surface-100 rounded-full max-w-[60px]">
                            <div className="h-full bg-green-500 rounded-full" style={{ width: `${placementRate}%` }} />
                          </div>
                          <span className="text-xs font-bold text-green-700">{placementRate}%</span>
                        </div>
                      ) : '—'}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1.5">
                        {STATUS_ICONS[institute.verificationStatus] ?? <Clock className="w-4 h-4 text-surface-400" />}
                        <span className="text-xs text-surface-600">{institute.verificationStatus}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <ActionMenu
                        institute={institute}
                        onVerify={(id) => verify.mutate({ id, approved: true })}
                        onReject={(id) => verify.mutate({ id, approved: false })}
                      />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <AdminPagination
          page={page}
          totalPages={totalPages}
          totalRecords={total}
          pageSize={PAGE_SIZE}
          currentCount={institutes.length}
          itemLabel="institutes"
          onPrevious={() => setPage((current) => Math.max(1, current - 1))}
          onNext={() => setPage((current) => Math.min(totalPages, current + 1))}
        />
      </div>
    </>
  );
}
