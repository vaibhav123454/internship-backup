'use client';

import { useState, useRef, useEffect } from 'react';
import Link from 'next/link';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { motion, AnimatePresence } from 'framer-motion';
import {
  BriefcaseBusiness, Search, Filter, MoreHorizontal, TrendingUp, Eye, Users,
  CheckCircle2, Clock, XCircle, EyeOff, Flag, Trash2, Loader2, X,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import api from '@/lib/api';
import toast from 'react-hot-toast';
import { AdminPagination } from '@/components/admin/admin-pagination';

const PAGE_SIZE = 20;

type OppStatus = 'ACTIVE' | 'CLOSED' | 'PAUSED' | 'PENDING_APPROVAL' | 'DRAFT' | 'EXPIRED' | 'REJECTED';

const STATUS_CONFIG: Record<string, { label: string; icon: React.ReactNode; cls: string }> = {
  ACTIVE: { label: 'Active', icon: <CheckCircle2 className="w-3.5 h-3.5" />, cls: 'text-green-700 bg-green-50' },
  CLOSED: { label: 'Closed', icon: <XCircle className="w-3.5 h-3.5" />, cls: 'text-surface-500 bg-surface-100' },
  PAUSED: { label: 'Flagged', icon: <Clock className="w-3.5 h-3.5" />, cls: 'text-red-600 bg-red-50' },
  PENDING_APPROVAL: { label: 'Pending', icon: <Clock className="w-3.5 h-3.5" />, cls: 'text-amber-600 bg-amber-50' },
  DRAFT: { label: 'Draft', icon: <EyeOff className="w-3.5 h-3.5" />, cls: 'text-surface-500 bg-surface-100' },
  EXPIRED: { label: 'Expired', icon: <XCircle className="w-3.5 h-3.5" />, cls: 'text-surface-400 bg-surface-50' },
  REJECTED: { label: 'Rejected', icon: <XCircle className="w-3.5 h-3.5" />, cls: 'text-red-700 bg-red-50' },
};

const TYPE_COLORS: Record<string, string> = {
  INTERNSHIP: 'bg-blue-50 text-blue-700',
  FRESHER_JOB: 'bg-purple-50 text-purple-700',
  FULL_TIME: 'bg-indigo-50 text-indigo-700',
  PART_TIME: 'bg-amber-50 text-amber-700',
  CONTRACT: 'bg-surface-100 text-surface-600',
  CAMPUS_DRIVE: 'bg-green-50 text-green-700',
};

function ActionMenu({ opp, onStatusChange, onRemove }: {
  opp: any;
  onStatusChange: (id: string, status: string) => void;
  onRemove: (id: string) => void;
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
      <button onClick={() => setOpen((v) => !v)} className="p-1.5 rounded-lg hover:bg-surface-100 transition-colors">
        <MoreHorizontal className="w-4 h-4 text-surface-400" />
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: -4 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: -4 }}
            transition={{ duration: 0.1 }}
            className="absolute right-0 top-full mt-1 z-20 w-44 bg-white border border-surface-200 rounded-xl shadow-lg py-1"
          >
            {opp.metadata?.deleteRequest?.status === 'PENDING' && (
              <>
                <div className="px-3 py-2 text-xs font-semibold uppercase tracking-wide text-amber-600">
                  Delete Request Pending
                </div>
                <hr className="my-1 border-surface-100" />
              </>
            )}
            {opp.status !== 'ACTIVE' && (
              <button
                onClick={() => { onStatusChange(opp.id, 'ACTIVE'); setOpen(false); }}
                className="w-full flex items-center gap-2 px-3 py-2 text-sm text-green-700 hover:bg-green-50 transition-colors"
              >
                <CheckCircle2 className="w-3.5 h-3.5" /> Mark Active
              </button>
            )}
            {opp.status !== 'CLOSED' && (
              <button
                onClick={() => { onStatusChange(opp.id, 'CLOSED'); setOpen(false); }}
                className="w-full flex items-center gap-2 px-3 py-2 text-sm text-surface-600 hover:bg-surface-50 transition-colors"
              >
                <EyeOff className="w-3.5 h-3.5" /> Close Posting
              </button>
            )}
            {opp.status !== 'PAUSED' && (
              <button
                onClick={() => { onStatusChange(opp.id, 'PAUSED'); setOpen(false); }}
                className="w-full flex items-center gap-2 px-3 py-2 text-sm text-amber-600 hover:bg-amber-50 transition-colors"
              >
                <Flag className="w-3.5 h-3.5" /> Flag for Review
              </button>
            )}
            <hr className="my-1 border-surface-100" />
            <button
              onClick={() => { onRemove(opp.id); setOpen(false); }}
              className="w-full flex items-center gap-2 px-3 py-2 text-sm text-red-600 hover:bg-red-50 transition-colors"
            >
              <Trash2 className="w-3.5 h-3.5" /> Remove
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function FilterPanel({ open, typeFilter, statusFilter, onType, onStatus, onClose }: {
  open: boolean;
  typeFilter: string;
  statusFilter: string;
  onType: (v: string) => void;
  onStatus: (v: string) => void;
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
          <label className="text-xs font-medium text-surface-500 mb-1 block">Type</label>
          <select value={typeFilter} onChange={(e) => onType(e.target.value)}
            className="w-full text-sm border border-surface-200 rounded-lg px-3 py-2 bg-white outline-none">
            <option value="">All Types</option>
            <option value="INTERNSHIP">Internship</option>
            <option value="FRESHER_JOB">Fresher Job</option>
            <option value="FULL_TIME">Full Time</option>
            <option value="PART_TIME">Part Time</option>
            <option value="CAMPUS_DRIVE">Campus Drive</option>
          </select>
        </div>
        <div>
          <label className="text-xs font-medium text-surface-500 mb-1 block">Status</label>
          <select value={statusFilter} onChange={(e) => onStatus(e.target.value)}
            className="w-full text-sm border border-surface-200 rounded-lg px-3 py-2 bg-white outline-none">
            <option value="">All Statuses</option>
            <option value="ACTIVE">Active</option>
            <option value="PENDING_APPROVAL">Pending Approval</option>
            <option value="PAUSED">Paused/Flagged</option>
            <option value="CLOSED">Closed</option>
            <option value="EXPIRED">Expired</option>
            <option value="REJECTED">Rejected</option>
          </select>
        </div>
      </div>
      <button onClick={() => { onType(''); onStatus(''); onClose(); }} className="mt-2 w-full text-xs text-surface-500 hover:text-navy-700 py-1">
        Clear
      </button>
    </motion.div>
  );
}

export default function AdminOpportunitiesPage() {
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [filterOpen, setFilterOpen] = useState(false);
  const [page, setPage] = useState(1);
  const filterRef = useRef<HTMLDivElement>(null);
  const queryClient = useQueryClient();

  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(search), 400);
    return () => clearTimeout(t);
  }, [search]);

  useEffect(() => {
    setPage(1);
  }, [debouncedSearch, statusFilter, typeFilter]);

  const { data: res, isLoading } = useQuery({
    queryKey: ['admin-opportunities', debouncedSearch, statusFilter, typeFilter, page],
    queryFn: () =>
      api.get(`/admin/opportunities?page=${page}&limit=${PAGE_SIZE}&search=${debouncedSearch}&status=${statusFilter}&type=${typeFilter}`),
  });

  const { data: statsRes } = useQuery({
    queryKey: ['admin-stats'],
    queryFn: () => api.get('/admin/stats'),
  });

  const opportunities: any[] = res?.data ?? [];
  const total = res?.meta?.total ?? 0;
  const totalPages = Math.max(1, res?.meta?.totalPages ?? 1);
  const stats = statsRes?.data ?? statsRes ?? {};

  const updateStatus = useMutation({
    mutationFn: ({ id, status }: { id: string; status: string }) =>
      api.patch(`/admin/opportunities/${id}/status`, { status }),
    onSuccess: (_, { status }) => {
      queryClient.invalidateQueries({ queryKey: ['admin-opportunities'] });
      queryClient.invalidateQueries({ queryKey: ['admin-stats'] });
      queryClient.invalidateQueries({ queryKey: ['admin', 'stats'] });
      toast.success(`Opportunity marked as ${status.toLowerCase()}`);
    },
    onError: (err: any) => toast.error(err?.response?.data?.message ?? 'Action failed'),
  });

  const removeOpp = useMutation({
    mutationFn: (id: string) => api.delete(`/admin/opportunities/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-opportunities'] });
      queryClient.invalidateQueries({ queryKey: ['admin-stats'] });
      queryClient.invalidateQueries({ queryKey: ['admin', 'stats'] });
      toast.success('Opportunity removed');
    },
    onError: (err: any) => toast.error(err?.response?.data?.message ?? 'Action failed'),
  });
  const reviewDeleteRequest = useMutation({
    mutationFn: ({ id, action }: { id: string; action: 'APPROVE' | 'DECLINE' }) =>
      api.patch(`/admin/opportunities/${id}/delete-request`, { action }),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['admin-opportunities'] });
      queryClient.invalidateQueries({ queryKey: ['admin-stats'] });
      queryClient.invalidateQueries({ queryKey: ['admin', 'stats'] });
      toast.success(variables.action === 'APPROVE' ? 'Delete request approved' : 'Delete request declined');
    },
    onError: (err: any) => toast.error(err?.response?.data?.message ?? 'Action failed'),
  });

  const hasFilters = !!typeFilter || !!statusFilter;

  return (
    <>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl font-bold text-navy-900">Opportunities</h1>
          <p className="text-sm text-surface-500 mt-0.5">
            {total > 0 ? `${total.toLocaleString('en-IN')} job postings` : 'Loading...'}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        {[
          { label: 'Active Jobs', href: '/admin/opportunities', value: stats.activeOpportunities?.toLocaleString('en-IN') ?? '—', icon: BriefcaseBusiness, color: 'text-blue-600', bg: 'bg-blue-50' },
          { label: 'Pending Approval', href: '/admin/opportunities', value: stats.pendingOpportunities?.toLocaleString('en-IN') ?? '—', icon: TrendingUp, color: 'text-green-600', bg: 'bg-green-50' },
          { label: 'Applications', href: '/admin/applications', value: stats.pendingApplications?.toLocaleString('en-IN') ?? stats.totalApplications?.toLocaleString('en-IN') ?? '—', icon: Users, color: 'text-purple-600', bg: 'bg-purple-50' },
          { label: 'Delete Requests', href: '/admin/opportunities', value: opportunities.filter((o) => o?.metadata?.deleteRequest?.status === 'PENDING').length.toString(), icon: Eye, color: 'text-amber-500', bg: 'bg-amber-50' },
        ].map((s, i) => (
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
              placeholder="Search opportunities..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <div ref={filterRef} className="relative">
            <button
              onClick={() => setFilterOpen((v) => !v)}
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
                typeFilter={typeFilter}
                statusFilter={statusFilter}
                onType={setTypeFilter}
                onStatus={setStatusFilter}
                onClose={() => setFilterOpen(false)}
              />
            </AnimatePresence>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-surface-100">
                {['Job Title', 'Company', 'Type', 'Applications', 'Status', 'Posted', 'Actions'].map((h) => (
                  <th key={h} className="text-left text-xs font-semibold text-surface-500 uppercase tracking-wider px-4 py-3">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-surface-50">
              {isLoading ? (
                <tr><td colSpan={7} className="px-4 py-10 text-center"><Loader2 className="w-6 h-6 animate-spin text-navy-600 mx-auto" /></td></tr>
              ) : opportunities.length === 0 ? (
                <tr><td colSpan={7} className="px-4 py-10 text-center text-sm text-surface-400">No opportunities found</td></tr>
              ) : opportunities.map((opp) => {
                const statusCfg = STATUS_CONFIG[opp.status] ?? STATUS_CONFIG.CLOSED;
                return (
                  <tr key={opp.id} className="hover:bg-surface-50 transition-colors">
                    <td className="px-4 py-3">
                      <div className="text-sm font-semibold text-navy-800">{opp.title}</div>
                    </td>
                    <td className="px-4 py-3 text-sm text-surface-600">{opp.company?.name ?? '—'}</td>
                    <td className="px-4 py-3">
                      <span className={cn('text-xs font-medium px-2.5 py-0.5 rounded-full', TYPE_COLORS[opp.type] || 'bg-surface-100 text-surface-600')}>
                        {opp.type}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-sm font-semibold text-navy-800">
                      {(opp.applicationCount ?? 0).toLocaleString('en-IN')}
                    </td>
                    <td className="px-4 py-3">
                      <div className={cn('flex items-center gap-1.5 text-xs font-medium w-fit px-2.5 py-0.5 rounded-full', statusCfg.cls)}>
                        {statusCfg.icon} {statusCfg.label}
                      </div>
                      {opp?.metadata?.deleteRequest?.status === 'PENDING' && (
                        <div className="mt-1 flex w-fit items-center gap-1.5 rounded-full bg-red-50 px-2.5 py-0.5 text-xs font-medium text-red-600">
                          <Trash2 className="w-3.5 h-3.5" /> Delete Approval Pending
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-3 text-sm text-surface-500">
                      {opp.createdAt?.slice(0, 10)}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-2">
                        {opp.status === 'PENDING_APPROVAL' && (
                          <>
                            <button
                              type="button"
                              disabled={updateStatus.isPending}
                              onClick={() => updateStatus.mutate({ id: opp.id, status: 'ACTIVE' })}
                              className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-green-600 text-white transition-colors hover:bg-green-700 disabled:opacity-60"
                              title="Approve opportunity"
                            >
                              <CheckCircle2 className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              disabled={updateStatus.isPending}
                              onClick={() => updateStatus.mutate({ id: opp.id, status: 'REJECTED' })}
                              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-red-200 text-red-600 transition-colors hover:bg-red-50 disabled:opacity-60"
                              title="Decline opportunity"
                            >
                              <XCircle className="w-4 h-4" />
                            </button>
                          </>
                        )}
                        {opp?.metadata?.deleteRequest?.status === 'PENDING' && (
                          <>
                            <button
                              type="button"
                              disabled={reviewDeleteRequest.isPending}
                              onClick={() => reviewDeleteRequest.mutate({ id: opp.id, action: 'APPROVE' })}
                              className="rounded-lg bg-green-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-green-700 disabled:opacity-60"
                            >
                              Approve Delete
                            </button>
                            <button
                              type="button"
                              disabled={reviewDeleteRequest.isPending}
                              onClick={() => reviewDeleteRequest.mutate({ id: opp.id, action: 'DECLINE' })}
                              className="rounded-lg border border-red-200 px-3 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-50 disabled:opacity-60"
                            >
                              Decline Delete
                            </button>
                          </>
                        )}
                        <ActionMenu
                          opp={opp}
                          onStatusChange={(id, status) => updateStatus.mutate({ id, status })}
                          onRemove={(id) => removeOpp.mutate(id)}
                        />
                      </div>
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
          currentCount={opportunities.length}
          itemLabel="opportunities"
          onPrevious={() => setPage((current) => Math.max(1, current - 1))}
          onNext={() => setPage((current) => Math.min(totalPages, current + 1))}
        />
      </div>
    </>
  );
}
