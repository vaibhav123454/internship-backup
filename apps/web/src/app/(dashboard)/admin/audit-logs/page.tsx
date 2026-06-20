'use client';

import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import { Activity, Search, Filter, Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import api from '@/lib/api';
import { AdminPagination } from '@/components/admin/admin-pagination';

const PAGE_SIZE = 20;

const ACTION_COLORS: Record<string, string> = {
  APPROVE: 'bg-green-50 text-green-700',
  REJECT: 'bg-red-50 text-red-700',
  UPDATE: 'bg-blue-50 text-blue-700',
  DELETE: 'bg-red-50 text-red-700',
  CREATE: 'bg-purple-50 text-purple-700',
};

export default function AdminAuditLogsPage() {
  const [search, setSearch] = useState('');
  const [actionFilter, setActionFilter] = useState('');
  const [page, setPage] = useState(1);

  const debouncedSearch = useMemo(() => search.trim().toLowerCase(), [search]);

  const { data: res, isLoading } = useQuery({
    queryKey: ['admin-audit-logs-page', page, actionFilter],
    queryFn: () => api.get(`/admin/audit-logs?page=${page}&limit=${PAGE_SIZE}&action=${actionFilter}`),
  });

  const rows: any[] = res?.data ?? [];
  const filteredRows = rows.filter((row) => {
    if (!debouncedSearch) return true;
    const haystack = [
      row.action,
      row.module,
      row.entityType,
      row.entityId,
      row.user?.email,
    ]
      .filter(Boolean)
      .join(' ')
      .toLowerCase();
    return haystack.includes(debouncedSearch);
  });

  const total = res?.meta?.total ?? 0;
  const totalPages = Math.max(1, res?.meta?.totalPages ?? 1);

  return (
    <>
      <div className="mb-6">
        <h1 className="text-xl font-bold text-navy-900">Audit Logs</h1>
        <p className="mt-0.5 text-sm text-surface-500">
          Review admin actions and security events across the platform.
        </p>
      </div>

      <div className="grid grid-cols-2 gap-4 mb-6 lg:grid-cols-4">
        {[
          { label: 'Total Logs', value: total.toLocaleString('en-IN') },
          { label: 'Approvals', value: rows.filter((row) => row.action === 'APPROVE').length.toString() },
          { label: 'Updates', value: rows.filter((row) => row.action === 'UPDATE').length.toString() },
          { label: 'Deletes', value: rows.filter((row) => row.action === 'DELETE').length.toString() },
        ].map((stat, index) => (
          <motion.div
            key={stat.label}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.06 }}
            className="ia-stat-card"
          >
            <div className="flex items-start justify-between">
              <div>
                <div className="ia-stat-value">{stat.value}</div>
                <div className="ia-stat-label mt-1">{stat.label}</div>
              </div>
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-surface-100">
                <Activity className="h-5 w-5 text-navy-700" />
              </div>
            </div>
          </motion.div>
        ))}
      </div>

      <div className="ia-card">
        <div className="flex flex-wrap items-center gap-3 border-b border-surface-100 p-4">
          <div className="flex min-w-[220px] flex-1 items-center gap-2 rounded-lg border border-surface-200 bg-surface-50 px-3 py-2">
            <Search className="h-4 w-4 text-surface-400" />
            <input
              className="flex-1 bg-transparent text-sm outline-none placeholder:text-surface-400"
              placeholder="Search logs..."
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </div>

          <div className="flex items-center gap-2 rounded-lg border border-surface-200 bg-white px-3 py-2">
            <Filter className="h-4 w-4 text-surface-400" />
            <select
              value={actionFilter}
              onChange={(event) => {
                setActionFilter(event.target.value);
                setPage(1);
              }}
              className="bg-transparent text-sm outline-none"
            >
              <option value="">All Actions</option>
              <option value="APPROVE">Approve</option>
              <option value="REJECT">Reject</option>
              <option value="UPDATE">Update</option>
              <option value="DELETE">Delete</option>
              <option value="CREATE">Create</option>
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-surface-100">
                {['Action', 'Module', 'Entity', 'Admin', 'Date'].map((heading) => (
                  <th
                    key={heading}
                    className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-surface-500"
                  >
                    {heading}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-surface-50">
              {isLoading ? (
                <tr>
                  <td colSpan={5} className="px-4 py-10 text-center">
                    <Loader2 className="mx-auto h-6 w-6 animate-spin text-navy-600" />
                  </td>
                </tr>
              ) : filteredRows.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-10 text-center text-sm text-surface-400">
                    No audit logs found
                  </td>
                </tr>
              ) : (
                filteredRows.map((row) => (
                  <tr key={row.id} className="transition-colors hover:bg-surface-50">
                    <td className="px-4 py-3">
                      <span
                        className={cn(
                          'rounded-full px-2.5 py-0.5 text-xs font-medium',
                          ACTION_COLORS[row.action] ?? 'bg-surface-100 text-surface-600',
                        )}
                      >
                        {row.action}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-sm text-surface-700">{row.module}</td>
                    <td className="px-4 py-3 text-sm text-navy-800">
                      {row.entityType}: {String(row.entityId ?? '').slice(0, 8)}
                    </td>
                    <td className="px-4 py-3 text-sm text-surface-600">{row.user?.email ?? 'system'}</td>
                    <td className="px-4 py-3 text-sm text-surface-500">
                      {row.createdAt ? new Date(row.createdAt).toLocaleString() : '—'}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <AdminPagination
          page={page}
          totalPages={totalPages}
          totalRecords={total}
          pageSize={PAGE_SIZE}
          currentCount={filteredRows.length}
          itemLabel="logs"
          onPrevious={() => setPage((current) => Math.max(1, current - 1))}
          onNext={() => setPage((current) => Math.min(totalPages, current + 1))}
        />
      </div>
    </>
  );
}
