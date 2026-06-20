'use client';

import { useState, useRef, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Ticket, Search, Clock, CheckCircle2, AlertTriangle, MessageSquare,
  MoreHorizontal, Loader2, ShieldCheck, XCircle,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import api from '@/lib/api';
import toast from 'react-hot-toast';

type TicketStatus = 'OPEN' | 'IN_PROGRESS' | 'WAITING_USER' | 'RESOLVED' | 'CLOSED';

const PRIORITY_COLORS: Record<string, string> = {
  HIGH: 'bg-red-50 text-red-600',
  URGENT: 'bg-red-50 text-red-700',
  MEDIUM: 'bg-amber-50 text-amber-600',
  LOW: 'bg-surface-100 text-surface-500',
};

const STATUS_CONFIG: Record<string, { cls: string; icon: React.ReactNode }> = {
  OPEN: { cls: 'bg-blue-50 text-blue-700', icon: <Clock className="w-3.5 h-3.5" /> },
  IN_PROGRESS: { cls: 'bg-amber-50 text-amber-700', icon: <MessageSquare className="w-3.5 h-3.5" /> },
  WAITING_USER: { cls: 'bg-purple-50 text-purple-700', icon: <Clock className="w-3.5 h-3.5" /> },
  RESOLVED: { cls: 'bg-green-50 text-green-700', icon: <CheckCircle2 className="w-3.5 h-3.5" /> },
  CLOSED: { cls: 'bg-surface-100 text-surface-500', icon: <CheckCircle2 className="w-3.5 h-3.5" /> },
};

function timeAgo(dateStr: string) {
  const diff = Date.now() - new Date(dateStr).getTime();
  const hours = Math.floor(diff / 3600000);
  const days = Math.floor(diff / 86400000);
  if (days > 0) return `${days}d`;
  if (hours > 0) return `${hours}h`;
  return 'just now';
}

function ActionMenu({ ticket, onAction }: {
  ticket: any;
  onAction: (id: string, action: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const isDeletionApprovalTicket =
    ticket.category === 'ACCOUNT_DELETION' || ticket.category === 'OPPORTUNITY_DELETION';

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  return (
    <div ref={ref} className="relative">
      <button onClick={(e) => { e.stopPropagation(); setOpen((v) => !v); }} className="p-1.5 rounded-lg hover:bg-surface-100 transition-colors">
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
            {!isDeletionApprovalTicket && ticket.status !== 'IN_PROGRESS' && (
              <button
                onClick={() => { onAction(ticket.id, 'IN_PROGRESS'); setOpen(false); }}
                className="w-full flex items-center gap-2 px-3 py-2 text-sm text-amber-700 hover:bg-amber-50 transition-colors"
              >
                <MessageSquare className="w-3.5 h-3.5" /> Start Working
              </button>
            )}
            {ticket.status !== 'RESOLVED' && (
              <button
                onClick={() => { onAction(ticket.id, 'RESOLVED'); setOpen(false); }}
                className="w-full flex items-center gap-2 px-3 py-2 text-sm text-green-700 hover:bg-green-50 transition-colors"
              >
                <CheckCircle2 className="w-3.5 h-3.5" /> {isDeletionApprovalTicket ? 'Approve Deletion' : 'Mark Resolved'}
              </button>
            )}
            {isDeletionApprovalTicket && ticket.status !== 'CLOSED' && (
              <button
                onClick={() => { onAction(ticket.id, 'CLOSED'); setOpen(false); }}
                className="w-full flex items-center gap-2 px-3 py-2 text-sm text-red-700 hover:bg-red-50 transition-colors"
              >
                <XCircle className="w-3.5 h-3.5" /> Decline Request
              </button>
            )}
            {!isDeletionApprovalTicket && ticket.status !== 'OPEN' && (
              <button
                onClick={() => { onAction(ticket.id, 'OPEN'); setOpen(false); }}
                className="w-full flex items-center gap-2 px-3 py-2 text-sm text-blue-700 hover:bg-blue-50 transition-colors"
              >
                <Clock className="w-3.5 h-3.5" /> Reopen
              </button>
            )}
            {!isDeletionApprovalTicket && (
              <>
                <hr className="my-1 border-surface-100" />
                <button
                  onClick={() => { onAction(ticket.id, 'ASSIGN'); setOpen(false); }}
                  className="w-full flex items-center gap-2 px-3 py-2 text-sm text-surface-600 hover:bg-surface-50 transition-colors"
                >
                  <AlertTriangle className="w-3.5 h-3.5" /> Assign to Me
                </button>
              </>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default function AdminSupportPage() {
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [activeTicketId, setActiveTicketId] = useState<string | null>(null);
  const queryClient = useQueryClient();

  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(search), 400);
    return () => clearTimeout(t);
  }, [search]);

  const { data: res, isLoading } = useQuery({
    queryKey: ['admin-support', debouncedSearch, statusFilter],
    queryFn: () =>
      api.get(`/admin/support?limit=50&search=${debouncedSearch}&status=${statusFilter !== 'ALL' ? statusFilter : ''}`),
  });

  const tickets: any[] = res?.data ?? [];
  const total = res?.meta?.total ?? 0;

  const updateStatus = useMutation({
    mutationFn: ({ id, status }: { id: string; status: string }) =>
      api.patch(`/admin/support/${id}/status`, { status }),
    onSuccess: (_, { status }) => {
      queryClient.invalidateQueries({ queryKey: ['admin-support'] });
      const label =
        status === 'RESOLVED'
          ? 'approved'
          : status === 'CLOSED'
            ? 'declined'
            : status === 'IN_PROGRESS'
              ? 'in progress'
              : 'reopened';
      toast.success(`Ticket marked as ${label}`);
    },
    onError: (err: any) => toast.error(err?.response?.data?.message ?? 'Action failed'),
  });

  const handleAction = (id: string, action: string) => {
    if (action === 'ASSIGN') {
      updateStatus.mutate({ id, status: 'IN_PROGRESS' });
    } else {
      updateStatus.mutate({ id, status: action });
    }
  };

  const openCount = tickets.filter((t) => t.status === 'OPEN').length;
  const inProgressCount = tickets.filter((t) => t.status === 'IN_PROGRESS').length;
  const resolvedCount = tickets.filter((t) => t.status === 'RESOLVED').length;

  const filtered = statusFilter === 'ALL' ? tickets : tickets.filter((t) => t.status === statusFilter);
  const activeTicket = filtered.find((t) => t.id === activeTicketId) || filtered[0] || null;

  return (
    <>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl font-bold text-navy-900">Support Queue</h1>
          <p className="text-sm text-surface-500 mt-0.5">{openCount} open tickets requiring attention</p>
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        {[
          { label: 'Open', value: openCount.toString(), icon: AlertTriangle, color: 'text-red-600', bg: 'bg-red-50' },
          { label: 'In Progress', value: inProgressCount.toString(), icon: MessageSquare, color: 'text-amber-500', bg: 'bg-amber-50' },
          { label: 'Resolved', value: resolvedCount.toString(), icon: CheckCircle2, color: 'text-green-600', bg: 'bg-green-50' },
          { label: 'Total Tickets', value: total.toLocaleString('en-IN'), icon: Clock, color: 'text-blue-600', bg: 'bg-blue-50' },
        ].map((s, i) => (
          <motion.div key={s.label} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.06 }} className="ia-stat-card">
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
        ))}
      </div>

      <div className="flex items-center gap-2 mb-4 flex-wrap">
        {['ALL', 'OPEN', 'IN_PROGRESS', 'RESOLVED', 'CLOSED'].map((f) => (
          <button
            key={f}
            onClick={() => setStatusFilter(f)}
            className={cn(
              'text-xs font-semibold px-3.5 py-1.5 rounded-full transition-colors',
              statusFilter === f ? 'bg-navy-800 text-white' : 'bg-surface-100 text-surface-600 hover:bg-surface-200',
            )}
          >
            {f.replace('_', ' ')}
          </button>
        ))}
        <div className="flex items-center gap-2 ml-auto bg-surface-50 border border-surface-200 rounded-lg px-3 py-1.5">
          <Search className="w-3.5 h-3.5 text-surface-400" />
          <input
            className="w-40 bg-transparent text-sm outline-none placeholder:text-surface-400"
            placeholder="Search tickets..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1.4fr)_minmax(320px,0.9fr)] gap-5">
        <div className="ia-card divide-y divide-surface-100">
          {isLoading ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="w-6 h-6 animate-spin text-navy-600" />
            </div>
          ) : filtered.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12">
              <CheckCircle2 className="w-10 h-10 text-surface-300 mb-3" />
              <p className="text-sm text-surface-500">No tickets in this category</p>
            </div>
          ) : filtered.map((ticket, i) => {
            const statusCfg = STATUS_CONFIG[ticket.status] ?? STATUS_CONFIG.OPEN;
            const isActive = activeTicket?.id === ticket.id;
            return (
              <motion.button
                key={ticket.id}
                type="button"
                onClick={() => setActiveTicketId(ticket.id)}
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: i * 0.04 }}
                className={cn(
                  'w-full text-left flex items-start gap-4 p-4 transition-colors',
                  isActive ? 'bg-navy-50/70' : 'hover:bg-surface-50',
                )}
              >
                <Ticket className="w-4 h-4 text-surface-400 mt-0.5 shrink-0" />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-0.5">
                    <span className="text-xs font-mono text-surface-400">{ticket.ticketNo}</span>
                    <span className={cn('text-xs font-medium px-2 py-0.5 rounded-full', PRIORITY_COLORS[ticket.priority] || 'bg-surface-100 text-surface-500')}>
                      {ticket.priority}
                    </span>
                    <span className="text-xs bg-surface-100 text-surface-500 px-2 py-0.5 rounded-full">{ticket.category}</span>
                  </div>
                  <div className="text-sm font-semibold text-navy-800">{ticket.subject}</div>
                  {(ticket.category === 'ACCOUNT_DELETION' || ticket.category === 'OPPORTUNITY_DELETION') && (
                    <div className="mt-2 inline-flex items-center gap-1 rounded-full bg-red-50 px-2 py-0.5 text-[11px] font-semibold text-red-700">
                      <ShieldCheck className="h-3 w-3" />
                      Admin approval required
                    </div>
                  )}
                  <div className="text-xs text-surface-500 mt-0.5 flex items-center gap-3">
                    <span>{ticket.creator?.email ?? '—'}</span>
                    <span className="flex items-center gap-1">
                      <Clock className="w-3 h-3" />{timeAgo(ticket.createdAt)} ago
                    </span>
                    {ticket.assignee && <span className="text-blue-600">→ {ticket.assignee.email}</span>}
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <div className={cn('flex items-center gap-1.5 text-xs font-medium px-2.5 py-1 rounded-full', statusCfg.cls)}>
                    {statusCfg.icon} {ticket.status.replace('_', ' ')}
                  </div>
                  <ActionMenu ticket={ticket} onAction={handleAction} />
                </div>
              </motion.button>
            );
          })}
        </div>

        <div className="ia-card p-5">
          {activeTicket ? (
            <div className="space-y-5">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <div className="text-xs font-mono text-surface-400">{activeTicket.ticketNo}</div>
                  <h2 className="text-lg font-bold text-navy-900 mt-1">{activeTicket.subject}</h2>
                  <p className="text-sm text-surface-500 mt-1">{activeTicket.category} · {activeTicket.priority}</p>
                </div>
                <div className={cn('flex items-center gap-1.5 text-xs font-medium px-2.5 py-1 rounded-full', (STATUS_CONFIG[activeTicket.status] ?? STATUS_CONFIG.OPEN).cls)}>
                  {(STATUS_CONFIG[activeTicket.status] ?? STATUS_CONFIG.OPEN).icon} {activeTicket.status.replace('_', ' ')}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 text-sm">
                <div className="rounded-xl bg-surface-50 p-3">
                  <div className="text-xs text-surface-400">Created</div>
                  <div className="font-medium text-navy-800 mt-1">{new Date(activeTicket.createdAt).toLocaleString()}</div>
                </div>
                <div className="rounded-xl bg-surface-50 p-3">
                  <div className="text-xs text-surface-400">Priority</div>
                  <div className="font-medium text-navy-800 mt-1">{activeTicket.priority}</div>
                </div>
                <div className="rounded-xl bg-surface-50 p-3">
                  <div className="text-xs text-surface-400">Reporter</div>
                  <div className="font-medium text-navy-800 mt-1">{activeTicket.creator?.email ?? '—'}</div>
                </div>
                <div className="rounded-xl bg-surface-50 p-3">
                  <div className="text-xs text-surface-400">Assignee</div>
                  <div className="font-medium text-navy-800 mt-1">{activeTicket.assignee?.email ?? 'Unassigned'}</div>
                </div>
              </div>

              {activeTicket.description && (
                <div>
                  <div className="text-xs font-semibold uppercase tracking-wide text-surface-400 mb-2">Details</div>
                  <p className="text-sm text-surface-600 leading-relaxed whitespace-pre-wrap">{activeTicket.description}</p>
                </div>
              )}

              {(() => {
                const isDeletionApprovalTicket =
                  activeTicket.category === 'ACCOUNT_DELETION' || activeTicket.category === 'OPPORTUNITY_DELETION';

                if (isDeletionApprovalTicket) {
                  return (
                    <div className="flex flex-wrap gap-2">
                      <button onClick={() => handleAction(activeTicket.id, 'RESOLVED')} className="btn-primary text-sm">
                        Approve Deletion
                      </button>
                      <button onClick={() => handleAction(activeTicket.id, 'CLOSED')} className="btn-secondary text-sm">
                        Decline Request
                      </button>
                    </div>
                  );
                }

                return (
                  <div className="flex flex-wrap gap-2">
                    <button onClick={() => handleAction(activeTicket.id, 'IN_PROGRESS')} className="btn-secondary text-sm">
                      Start Working
                    </button>
                    <button onClick={() => handleAction(activeTicket.id, 'RESOLVED')} className="btn-primary text-sm">
                      Mark Resolved
                    </button>
                    <button onClick={() => handleAction(activeTicket.id, 'OPEN')} className="btn-secondary text-sm">
                      Reopen
                    </button>
                  </div>
                );
              })()}
            </div>
          ) : (
            <div className="flex h-full min-h-[280px] items-center justify-center text-center">
              <div>
                <Ticket className="w-10 h-10 text-surface-300 mx-auto mb-3" />
                <p className="text-sm font-medium text-navy-800">Select a ticket to view details</p>
                <p className="text-xs text-surface-500 mt-1">The support thread and actions appear here.</p>
              </div>
            </div>
          )}
        </div>
      </div>
    </>
  );
}
