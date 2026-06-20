'use client';

import { useState, useRef, useEffect } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Users, Search, Filter, MoreHorizontal, UserCheck, UserX, Shield, Mail,
  Download, CheckCircle2, X, Loader2, Ban, UserPlus, MessageSquare, CalendarDays,
  BriefcaseBusiness,
} from 'lucide-react';
import { cn, sanitizeSearchInput } from '@/lib/utils';
import api from '@/lib/api';
import toast from 'react-hot-toast';
import { AdminPagination } from '@/components/admin/admin-pagination';

const PAGE_SIZE = 20;

const ROLE_COLORS: Record<string, string> = {
  CANDIDATE: 'bg-blue-50 text-blue-700',
  STUDENT: 'bg-blue-50 text-blue-700',
  EMPLOYER: 'bg-purple-50 text-purple-700',
  EMPLOYER_ADMIN: 'bg-indigo-50 text-indigo-700',
  HIRING_MANAGER: 'bg-indigo-50 text-indigo-700',
  RECRUITER: 'bg-violet-50 text-violet-700',
  TPO: 'bg-green-50 text-green-700',
  INSTITUTE_ADMIN: 'bg-green-50 text-green-700',
  MENTOR: 'bg-amber-50 text-amber-700',
  TRAINER: 'bg-amber-50 text-amber-700',
  ADMIN: 'bg-rose-50 text-rose-700',
  SUPER_ADMIN: 'bg-red-50 text-red-700',
  SUPPORT: 'bg-orange-50 text-orange-700',
};

function ActionMenu({ user, onSuspend, onActivate, onDelete }: {
  user: any;
  onSuspend: (id: string) => void;
  onActivate: (id: string) => void;
  onDelete: (id: string) => void;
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
            className="absolute right-0 top-full mt-1 z-20 w-44 bg-white border border-surface-200 rounded-xl shadow-lg py-1"
          >
            {user.status !== 'ACTIVE' && (
              <button
                onClick={() => { onActivate(user.id); setOpen(false); }}
                className="w-full flex items-center gap-2 px-3 py-2 text-sm text-green-700 hover:bg-green-50 transition-colors"
              >
                <CheckCircle2 className="w-3.5 h-3.5" /> Activate
              </button>
            )}
            {user.status !== 'SUSPENDED' && (
              <button
                onClick={() => { onSuspend(user.id); setOpen(false); }}
                className="w-full flex items-center gap-2 px-3 py-2 text-sm text-amber-600 hover:bg-amber-50 transition-colors"
              >
                <Ban className="w-3.5 h-3.5" /> Suspend
              </button>
            )}
            <hr className="my-1 border-surface-100" />
            <button
              onClick={() => { onDelete(user.id); setOpen(false); }}
              className="w-full flex items-center gap-2 px-3 py-2 text-sm text-red-600 hover:bg-red-50 transition-colors"
            >
              <X className="w-3.5 h-3.5" /> Delete User
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function FilterPanel({
  open, roleFilter, statusFilter, companyFilter, instituteFilter, onRole, onStatus, onCompany, onInstitute, onClose,
}: {
  open: boolean;
  roleFilter: string;
  statusFilter: string;
  companyFilter: string;
  instituteFilter: string;
  onRole: (v: string) => void;
  onStatus: (v: string) => void;
  onCompany: (v: string) => void;
  onInstitute: (v: string) => void;
  onClose: () => void;
}) {
  if (!open) return null;
  return (
    <motion.div
      initial={{ opacity: 0, y: -8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -8 }}
      className="fixed inset-x-4 top-24 z-30 max-h-[calc(100vh-8rem)] overflow-y-auto rounded-xl border border-surface-200 bg-white p-4 shadow-lg md:absolute md:right-0 md:left-auto md:top-full md:mt-1 md:max-h-none md:w-72 md:overflow-visible"
    >
      <div className="flex items-center justify-between mb-3">
        <span className="text-xs font-bold text-surface-600 uppercase tracking-wider">Filters</span>
        <button onClick={onClose} className="text-surface-400 hover:text-surface-600">
          <X className="w-3.5 h-3.5" />
        </button>
      </div>
      <div className="space-y-3">
        <div>
          <label className="text-xs font-medium text-surface-500 mb-1 block">Role</label>
          <select
            value={roleFilter}
            onChange={(e) => onRole(e.target.value)}
            className="w-full text-sm border border-surface-200 rounded-lg px-3 py-2 bg-white outline-none"
          >
            <option value="">All Roles</option>
            <option value="CANDIDATE">Candidate</option>
            <option value="EMPLOYER">Employer</option>
            <option value="TPO">TPO</option>
            <option value="INSTITUTE_ADMIN">Institute Admin</option>
            <option value="MENTOR">Mentor</option>
            <option value="ADMIN">Admin</option>
            <option value="SUPER_ADMIN">Super Admin</option>
          </select>
        </div>
        <div>
          <label className="text-xs font-medium text-surface-500 mb-1 block">Status</label>
          <select
            value={statusFilter}
            onChange={(e) => onStatus(e.target.value)}
            className="w-full text-sm border border-surface-200 rounded-lg px-3 py-2 bg-white outline-none"
          >
            <option value="">All Statuses</option>
            <option value="ACTIVE">Active</option>
            <option value="PENDING_VERIFICATION">Pending Verification</option>
            <option value="SUSPENDED">Suspended</option>
            <option value="DEACTIVATED">Deactivated</option>
            <option value="BANNED">Banned</option>
          </select>
        </div>
        <div>
          <label className="text-xs font-medium text-surface-500 mb-1 block">Employer Company</label>
          <input
            value={companyFilter}
            onChange={(e) => onCompany(sanitizeSearchInput(e.target.value))}
            placeholder="Filter by company..."
            className="w-full text-sm border border-surface-200 rounded-lg px-3 py-2 bg-white outline-none"
          />
        </div>
        <div>
          <label className="text-xs font-medium text-surface-500 mb-1 block">Student / Institute</label>
          <input
            value={instituteFilter}
            onChange={(e) => onInstitute(sanitizeSearchInput(e.target.value))}
            placeholder="Filter by institute..."
            className="w-full text-sm border border-surface-200 rounded-lg px-3 py-2 bg-white outline-none"
          />
        </div>
        <button
          onClick={() => { onRole(''); onStatus(''); onCompany(''); onInstitute(''); onClose(); }}
          className="w-full text-xs text-surface-500 hover:text-navy-700 py-1"
        >
          Clear filters
        </button>
      </div>
    </motion.div>
  );
}

function downloadCSV(users: any[]) {
  const headers = ['Name', 'Email', 'Role', 'Status', 'Verified', 'Joined'];
  const rows = users.map((u) => {
    const profile = u.candidateProfile;
    const name =
      (profile ? `${profile.firstName ?? ''} ${profile.lastName ?? ''}`.trim() : '') ||
      `${u.firstName ?? ''} ${u.lastName ?? ''}`.trim() ||
      u.email;
    return [name, u.email, u.role, u.status, u.emailVerified ? 'Yes' : 'No', u.createdAt?.slice(0, 10)].join(',');
  });
  const blob = new Blob([[headers.join(','), ...rows].join('\n')], { type: 'text/csv' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `users_export_${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

function getUserOrganizationDetails(user: any) {
  const employerCompanyName = user.employerProfile?.company?.name?.trim() ?? '';
  const recruiterAgencyName = user.recruiterProfile?.agencyName?.trim() ?? '';
  const candidateInstituteName = user.candidateProfile?.institute?.name?.trim() ?? '';
  const instituteAccountName = user.instituteProfile?.institute?.name?.trim() ?? '';

  if (employerCompanyName) return { name: employerCompanyName, label: 'Employer company' };
  if (recruiterAgencyName) return { name: recruiterAgencyName, label: 'Recruiter agency' };
  if (candidateInstituteName) return { name: candidateInstituteName, label: 'Student institute' };
  if (instituteAccountName) return { name: instituteAccountName, label: 'Institute account' };

  return { name: '-', label: 'No linked organization' };
}

function getEmployerPlanLabel(user: any) {
  const metadata =
    user?.metadata && typeof user.metadata === 'object' && !Array.isArray(user.metadata)
      ? user.metadata
      : {};
  const subscription =
    metadata?.employerSubscription &&
    typeof metadata.employerSubscription === 'object' &&
    !Array.isArray(metadata.employerSubscription)
      ? metadata.employerSubscription
      : null;

  const planId = String(subscription?.planId ?? '').trim();
  const billingCycle = String(subscription?.billingCycle ?? '').trim();
  if (!planId) return '';

  return billingCycle ? `${planId} ${billingCycle}` : planId;
}

export default function AdminUsersPage() {
  const searchParams = useSearchParams();
  const initialSearch = sanitizeSearchInput(searchParams.get('search') ?? searchParams.get('q') ?? '');
  const [search, setSearch] = useState(initialSearch);
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [companyFilter, setCompanyFilter] = useState('');
  const [instituteFilter, setInstituteFilter] = useState('');
  const [filterOpen, setFilterOpen] = useState(false);
  const [page, setPage] = useState(1);
  const filterRef = useRef<HTMLDivElement>(null);
  const queryClient = useQueryClient();

  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(search.trim()), 400);
    return () => clearTimeout(t);
  }, [search]);

  useEffect(() => {
    const nextSearch = sanitizeSearchInput(searchParams.get('search') ?? searchParams.get('q') ?? '');
    setSearch(nextSearch);
    setDebouncedSearch(nextSearch.trim());
    setPage(1);
  }, [searchParams]);

  useEffect(() => {
    setPage(1);
  }, [debouncedSearch, roleFilter, statusFilter, categoryFilter, companyFilter, instituteFilter]);

  const { data: res, isLoading } = useQuery({
    queryKey: ['admin-users', debouncedSearch, roleFilter, statusFilter, categoryFilter, companyFilter, instituteFilter, page],
    queryFn: () =>
      api.get(`/admin/users?page=${page}&limit=${PAGE_SIZE}&search=${debouncedSearch}&role=${roleFilter}&status=${statusFilter}&category=${categoryFilter}&company=${companyFilter}&institute=${instituteFilter}`),
  });

  const { data: statsRes } = useQuery({
    queryKey: ['admin-stats'],
    queryFn: () => api.get('/admin/stats'),
  });

  const users: any[] = res?.data ?? [];
  const total = res?.meta?.total ?? 0;
  const totalPages = Math.max(1, res?.meta?.totalPages ?? 1);
  const directAddedCandidatesCount = res?.meta?.categoryCounts?.directAddedCandidates ?? 0;
  const todayUsersCount = res?.meta?.categoryCounts?.todayUsers ?? 0;
  const employerPurchasedPlanUsersCount = res?.meta?.categoryCounts?.employerPurchasedPlanUsers ?? 0;
  const stats = statsRes?.data ?? statsRes ?? {};

  const updateStatus = useMutation({
    mutationFn: ({ id, status }: { id: string; status: string }) =>
      api.patch(`/admin/users/${id}/status`, { status }),
    onSuccess: (_, { status }) => {
      queryClient.invalidateQueries({ queryKey: ['admin-users'] });
      queryClient.invalidateQueries({ queryKey: ['admin-stats'] });
      toast.success(`User ${status.toLowerCase()}`);
    },
    onError: (err: any) => toast.error(err?.response?.data?.message ?? 'Action failed'),
  });

  const deleteUser = useMutation({
    mutationFn: (id: string) => api.delete(`/admin/users/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-users'] });
      queryClient.invalidateQueries({ queryKey: ['admin-stats'] });
      toast.success('User deleted');
    },
    onError: (err: any) => toast.error(err?.response?.data?.message ?? 'Delete failed'),
  });

  const hasFilters = !!roleFilter || !!statusFilter || !!categoryFilter || !!companyFilter || !!instituteFilter;

  return (
    <>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl font-bold text-navy-900">User Management</h1>
          <p className="text-sm text-surface-500 mt-0.5">
            {total > 0 ? `${total.toLocaleString('en-IN')} registered users` : 'Loading user data...'}
          </p>
        </div>
        <button
          onClick={() => downloadCSV(users)}
          className="btn-primary flex items-center gap-2 text-sm"
        >
          <Download className="w-4 h-4" /> Export Users
        </button>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        {[
          { label: 'Total Users', href: '/admin/users', value: stats.totalUsers?.toLocaleString('en-IN') ?? '—', icon: Users, color: 'text-blue-600', bg: 'bg-blue-50' },
          { label: 'Companies', href: '/admin/companies', value: stats.totalCompanies?.toLocaleString('en-IN') ?? '—', icon: UserCheck, color: 'text-green-600', bg: 'bg-green-50' },
          { label: 'Opportunities', href: '/admin/opportunities', value: stats.activeOpportunities?.toLocaleString('en-IN') ?? '—', icon: UserX, color: 'text-red-600', bg: 'bg-red-50' },
          { label: 'Institutes', href: '/admin/institutes', value: stats.totalInstitutes?.toLocaleString('en-IN') ?? '—', icon: Shield, color: 'text-purple-600', bg: 'bg-purple-50' },
        ].map((s, i) => (
          <Link key={s.label} href={s.href} className="block">
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.06 }}
              className="ia-stat-card cursor-pointer transition-transform hover:-translate-y-0.5"
            >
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
        <div className="flex items-center gap-3 p-4 border-b border-surface-100 flex-wrap relative">
          <div className="flex items-center gap-2 flex-1 min-w-[200px] bg-surface-50 border border-surface-200 rounded-lg px-3 py-2">
            <Search className="w-4 h-4 text-surface-400" />
            <input
              className="flex-1 bg-transparent text-sm outline-none placeholder:text-surface-400"
              placeholder="Search users..."
              value={search}
              onChange={(e) => setSearch(sanitizeSearchInput(e.target.value))}
            />
          </div>
          <div ref={filterRef} className="relative">
            <button
              onClick={() => setFilterOpen((v) => !v)}
              className={cn(
                'p-2 rounded-lg border transition-colors flex items-center gap-1',
                hasFilters
                  ? 'border-navy-600 bg-navy-50 text-navy-700'
                  : 'border-surface-200 hover:bg-surface-50 text-surface-500',
              )}
            >
              <Filter className="w-4 h-4" />
              {hasFilters && <span className="text-xs font-semibold">Filtered</span>}
            </button>
            <AnimatePresence>
              <FilterPanel
                open={filterOpen}
                roleFilter={roleFilter}
                statusFilter={statusFilter}
                companyFilter={companyFilter}
                instituteFilter={instituteFilter}
                onRole={setRoleFilter}
                onStatus={setStatusFilter}
                onCompany={setCompanyFilter}
                onInstitute={setInstituteFilter}
                onClose={() => setFilterOpen(false)}
              />
            </AnimatePresence>
          </div>
        </div>

        {hasFilters && (
          <div className="px-4 py-3 border-b border-surface-100 flex flex-wrap gap-2">
            {roleFilter && (
              <button
                onClick={() => setRoleFilter('')}
                className="inline-flex items-center gap-1 rounded-full bg-surface-100 px-3 py-1 text-xs font-medium text-surface-700"
              >
                Role: {roleFilter}
                <X className="w-3 h-3" />
              </button>
            )}
            {statusFilter && (
              <button
                onClick={() => setStatusFilter('')}
                className="inline-flex items-center gap-1 rounded-full bg-surface-100 px-3 py-1 text-xs font-medium text-surface-700"
              >
                Status: {statusFilter}
                <X className="w-3 h-3" />
              </button>
            )}
            {companyFilter && (
              <button
                onClick={() => setCompanyFilter('')}
                className="inline-flex items-center gap-1 rounded-full bg-surface-100 px-3 py-1 text-xs font-medium text-surface-700"
              >
                Company: {companyFilter}
                <X className="w-3 h-3" />
              </button>
            )}
            {instituteFilter && (
              <button
                onClick={() => setInstituteFilter('')}
                className="inline-flex items-center gap-1 rounded-full bg-surface-100 px-3 py-1 text-xs font-medium text-surface-700"
              >
                Institute: {instituteFilter}
                <X className="w-3 h-3" />
              </button>
            )}
          </div>
        )}

        <div className="px-4 py-3 border-b border-surface-100 flex flex-wrap gap-3">
          <button
            onClick={() => setCategoryFilter((current) => current === 'TODAY' ? '' : 'TODAY')}
            className={cn(
              'inline-flex items-center gap-2 rounded-full border px-3 py-2 text-sm font-medium transition-colors',
              categoryFilter === 'TODAY'
                ? 'border-navy-300 bg-navy-50 text-navy-700'
                : 'border-surface-200 bg-white text-surface-600 hover:bg-surface-50',
            )}
          >
            <CalendarDays className="w-4 h-4" />
            Today
            <span className="rounded-full bg-white/80 px-2 py-0.5 text-xs font-semibold">
              {todayUsersCount}
            </span>
          </button>
          <button
            onClick={() => setCategoryFilter((current) => current === 'DIRECT_ADDED_CANDIDATES' ? '' : 'DIRECT_ADDED_CANDIDATES')}
            className={cn(
              'inline-flex items-center gap-2 rounded-full border px-3 py-2 text-sm font-medium transition-colors',
              categoryFilter === 'DIRECT_ADDED_CANDIDATES'
                ? 'border-crimson-300 bg-crimson-50 text-crimson-700'
                : 'border-surface-200 bg-white text-surface-600 hover:bg-surface-50',
            )}
          >
            <UserPlus className="w-4 h-4" />
            Direct Added Candidates
            <span className="rounded-full bg-white/80 px-2 py-0.5 text-xs font-semibold">
              {directAddedCandidatesCount}
            </span>
          </button>
          <button
            onClick={() => setCategoryFilter((current) => current === 'EMPLOYER_PURCHASED_PLAN' ? '' : 'EMPLOYER_PURCHASED_PLAN')}
            className={cn(
              'inline-flex items-center gap-2 rounded-full border px-3 py-2 text-sm font-medium transition-colors',
              categoryFilter === 'EMPLOYER_PURCHASED_PLAN'
                ? 'border-emerald-300 bg-emerald-50 text-emerald-700'
                : 'border-surface-200 bg-white text-surface-600 hover:bg-surface-50',
            )}
          >
            <BriefcaseBusiness className="w-4 h-4" />
            Employer Purchased Plans
            <span className="rounded-full bg-white/80 px-2 py-0.5 text-xs font-semibold">
              {employerPurchasedPlanUsersCount}
            </span>
          </button>
          {(categoryFilter === 'DIRECT_ADDED_CANDIDATES' || categoryFilter === 'TODAY' || categoryFilter === 'EMPLOYER_PURCHASED_PLAN') && (
            <button
              onClick={() => setCategoryFilter('')}
              className="inline-flex items-center gap-1 text-xs font-medium text-surface-500 hover:text-navy-700"
            >
              <X className="w-3.5 h-3.5" />
              Clear category
            </button>
          )}
        </div>

        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-surface-100">
                {['User', 'Role', 'Organization', 'Status', 'Verified', 'Joined', 'Actions'].map((h) => (
                  <th key={h} className="text-left text-xs font-semibold text-surface-500 uppercase tracking-wider px-4 py-3">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-surface-50">
              {isLoading ? (
                <tr>
                  <td colSpan={7} className="px-4 py-10 text-center">
                    <Loader2 className="w-6 h-6 animate-spin text-navy-600 mx-auto" />
                  </td>
                </tr>
              ) : users.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-10 text-center text-sm text-surface-400">
                    No users found
                  </td>
                </tr>
              ) : (
                users.map((user) => {
                  const profile = user.candidateProfile;
                  const name =
                    (profile ? `${profile.firstName ?? ''} ${profile.lastName ?? ''}`.trim() : '') ||
                    `${user.firstName ?? ''} ${user.lastName ?? ''}`.trim() ||
                    user.email;
                  const avatarUrl = profile?.avatarUrl || user.avatarUrl;
                  const organization = getUserOrganizationDetails(user);
                  const employerPlanLabel = getEmployerPlanLabel(user);
                  return (
                    <tr key={user.id} className="hover:bg-surface-50 transition-colors">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          {avatarUrl ? (
                            <img
                              src={avatarUrl}
                              alt={name}
                              className="w-8 h-8 rounded-full object-cover shrink-0"
                            />
                          ) : (
                            <div className="w-8 h-8 rounded-full bg-navy-700 text-white text-xs font-bold flex items-center justify-center shrink-0">
                              {name.slice(0, 2).toUpperCase()}
                            </div>
                          )}
                          <div>
                            <div className="text-sm font-semibold text-navy-800">{name}</div>
                            <div className="text-xs text-surface-500">{user.email}</div>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <span className={cn('text-xs font-medium px-2.5 py-0.5 rounded-full', ROLE_COLORS[user.role] || 'bg-surface-100 text-surface-600')}>
                          {user.role}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <div className="text-sm font-medium text-navy-800">{organization.name}</div>
                        <div className="text-xs text-surface-500">{organization.label}</div>
                        {employerPlanLabel && (
                          <div className="mt-1 inline-flex rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700">
                            {employerPlanLabel}
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <span className={cn(
                          'text-xs font-medium px-2.5 py-0.5 rounded-full',
                          user.status === 'ACTIVE' ? 'bg-green-50 text-green-700'
                          : user.status === 'SUSPENDED' ? 'bg-red-50 text-red-600'
                          : 'bg-amber-50 text-amber-600',
                        )}>
                          {user.status}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        {user.emailVerified
                          ? <UserCheck className="w-4 h-4 text-green-500" />
                          : <Mail className="w-4 h-4 text-amber-400" />}
                      </td>
                      <td className="px-4 py-3 text-sm text-surface-500">
                        {user.createdAt?.slice(0, 10)}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <Link
                            href={`/admin/messages?participantId=${user.id}`}
                            className="p-1.5 rounded-lg hover:bg-surface-100 transition-colors"
                            title="Message user"
                          >
                            <MessageSquare className="w-4 h-4 text-surface-400" />
                          </Link>
                          <ActionMenu
                            user={user}
                            onSuspend={(id) => updateStatus.mutate({ id, status: 'SUSPENDED' })}
                            onActivate={(id) => updateStatus.mutate({ id, status: 'ACTIVE' })}
                            onDelete={(id) => deleteUser.mutate(id)}
                          />
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        <AdminPagination
          page={page}
          totalPages={totalPages}
          totalRecords={total}
          pageSize={PAGE_SIZE}
          currentCount={users.length}
          itemLabel="users"
          onPrevious={() => setPage((current) => Math.max(1, current - 1))}
          onNext={() => setPage((current) => Math.min(totalPages, current + 1))}
        />
      </div>
    </>
  );
}
