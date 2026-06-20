'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { UserCheck, CheckCircle2, Clock, AlertCircle, Loader2, ChevronDown, ChevronUp, CalendarClock } from 'lucide-react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient, extractApiErrorMessage } from '@/lib/api';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';

const STATUS_CONFIG: Record<string, { label: string; color: string; bg: string }> = {
  ACTIVE:           { label: 'Active',           color: 'text-blue-700',    bg: 'bg-blue-50' },
  EXTENDED:         { label: 'Extended',         color: 'text-amber-700',   bg: 'bg-amber-50' },
  PASSED:           { label: 'Passed',           color: 'text-green-700',   bg: 'bg-green-50' },
  TERMINATED:       { label: 'Terminated',       color: 'text-red-700',     bg: 'bg-red-50' },
  PENDING_REVIEW:   { label: 'Pending Review',   color: 'text-purple-700',  bg: 'bg-purple-50' },
};

function extractArrayPayload(payload: any): any[] {
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.data)) return payload.data;
  if (Array.isArray(payload?.items)) return payload.items;
  return [];
}

function daysLeft(endDate: string) {
  const diff = new Date(endDate).getTime() - Date.now();
  return Math.ceil(diff / (1000 * 60 * 60 * 24));
}

function ProbationCard({ record }: { record: any }) {
  const [expanded, setExpanded] = useState(false);
  const queryClient = useQueryClient();
  const candidate = record.onboarding?.candidate;
  const name = `${candidate?.firstName ?? ''} ${candidate?.lastName ?? ''}`.trim() || 'Candidate';
  const cfg = STATUS_CONFIG[record.status] ?? STATUS_CONFIG.ACTIVE;
  const checkIns: any[] = record.checkIns ?? [];
  const dl = record.endDate ? daysLeft(record.endDate) : null;
  const pct = record.startDate && record.endDate
    ? Math.min(100, Math.round(((Date.now() - new Date(record.startDate).getTime()) / (new Date(record.endDate).getTime() - new Date(record.startDate).getTime())) * 100))
    : 0;

  const updateMutation = useMutation({
    mutationFn: (status: string) => apiClient.patch(`/offers/probation/${record.id}`, { status }),
    onSuccess: () => { toast.success('Probation updated'); queryClient.invalidateQueries({ queryKey: ['probations'] }); },
    onError: (error: any) => toast.error(extractApiErrorMessage(error) || 'Failed to update'),
  });

  return (
    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="ia-card p-5">
      <div className="flex items-start justify-between mb-3">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-full bg-navy-700 text-white text-xs font-bold flex items-center justify-center shrink-0">
            {name.split(' ').map((n: string) => n[0]).join('').toUpperCase().slice(0, 2)}
          </div>
          <div>
            <div className="text-sm font-bold text-navy-800">{name}</div>
            <div className="text-xs text-surface-500">
              {record.durationDays} days · Started {record.startDate ? new Date(record.startDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }) : '—'}
            </div>
          </div>
        </div>
        <span className={cn('text-xs font-medium px-2 py-0.5 rounded-full', cfg.bg, cfg.color)}>{cfg.label}</span>
      </div>

      {/* Progress */}
      {record.status === 'ACTIVE' && (
        <div className="mb-3">
          <div className="flex items-center justify-between text-xs mb-1">
            <span className="text-surface-500">Progress</span>
            <span className={cn('font-medium', dl !== null && dl <= 14 ? 'text-amber-600' : 'text-surface-500')}>
              {dl !== null ? (dl > 0 ? `${dl} days left` : 'Ended') : '—'}
            </span>
          </div>
          <div className="h-1.5 bg-surface-100 rounded-full overflow-hidden">
            <div className="h-full bg-blue-500 rounded-full transition-all duration-500" style={{ width: `${pct}%` }} />
          </div>
        </div>
      )}

      {/* Actions */}
      {record.status === 'ACTIVE' && (
        <div className="flex gap-2 mb-3">
          <button
            onClick={() => updateMutation.mutate('PASSED')}
            disabled={updateMutation.isPending}
            className="flex-1 text-xs py-1.5 bg-green-50 text-green-700 rounded-lg font-medium hover:bg-green-100 transition-colors"
          >
            <CheckCircle2 className="w-3 h-3 inline mr-1" /> Pass
          </button>
          <button
            onClick={() => updateMutation.mutate('EXTENDED')}
            disabled={updateMutation.isPending}
            className="flex-1 text-xs py-1.5 bg-amber-50 text-amber-700 rounded-lg font-medium hover:bg-amber-100 transition-colors"
          >
            <CalendarClock className="w-3 h-3 inline mr-1" /> Extend
          </button>
          <button
            onClick={() => { if (confirm('Terminate probation?')) updateMutation.mutate('TERMINATED'); }}
            disabled={updateMutation.isPending}
            className="flex-1 text-xs py-1.5 bg-red-50 text-red-600 rounded-lg font-medium hover:bg-red-100 transition-colors"
          >
            Terminate
          </button>
        </div>
      )}

      {/* Check-ins */}
      {checkIns.length > 0 && (
        <div>
          <button
            onClick={() => setExpanded(!expanded)}
            className="flex items-center justify-between w-full text-xs text-surface-400 hover:text-surface-600 font-medium transition-colors"
          >
            <span>{checkIns.length} check-in{checkIns.length !== 1 ? 's' : ''}</span>
            {expanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          </button>
          <AnimatePresence>
            {expanded && (
              <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }}
                className="mt-2 space-y-2 overflow-hidden">
                {checkIns.map((ci: any, i: number) => (
                  <div key={i} className="p-2.5 bg-surface-50 rounded-lg text-xs">
                    <div className="flex items-center justify-between mb-1">
                      <span className="font-medium text-navy-700">{ci.label ?? `Check-in ${i + 1}`}</span>
                      <span className="text-surface-400">{ci.date ? new Date(ci.date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }) : ''}</span>
                    </div>
                    {ci.notes && <p className="text-surface-500">{ci.notes}</p>}
                  </div>
                ))}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      )}
    </motion.div>
  );
}

export default function ProbationPage() {
  const { data, isLoading, isError } = useQuery({
    queryKey: ['probations'],
    queryFn: () => apiClient.get('/offers/probation'),
    staleTime: 0,
    refetchOnMount: 'always',
    refetchOnWindowFocus: true,
    refetchInterval: 15000,
  });

  const records = extractArrayPayload(data);

  const stats = {
    active: records.filter(r => r.status === 'ACTIVE').length,
    passed: records.filter(r => r.status === 'PASSED').length,
    extended: records.filter(r => r.status === 'EXTENDED').length,
    expiringSoon: records.filter(r => r.status === 'ACTIVE' && r.endDate && daysLeft(r.endDate) <= 14 && daysLeft(r.endDate) > 0).length,
  };

  return (
    <>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl font-bold text-navy-900">Probation Tracking</h1>
          <p className="text-sm text-surface-500 mt-0.5">Monitor and complete new hire probation periods</p>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-4 gap-4 mb-6">
        {[
          { label: 'Active', value: stats.active, color: 'text-blue-700', bg: 'bg-blue-50' },
          { label: 'Expiring Soon', value: stats.expiringSoon, color: 'text-amber-600', bg: 'bg-amber-50' },
          { label: 'Extended', value: stats.extended, color: 'text-purple-600', bg: 'bg-purple-50' },
          { label: 'Passed', value: stats.passed, color: 'text-green-600', bg: 'bg-green-50' },
        ].map((s, i) => (
          <motion.div key={s.label} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}
            className={cn('ia-card p-4', s.bg)}>
            <div className={cn('text-2xl font-bold mb-0.5', s.color)}>{s.value}</div>
            <div className="text-xs text-surface-500">{s.label}</div>
          </motion.div>
        ))}
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center p-12">
          <Loader2 className="w-5 h-5 animate-spin text-surface-400" />
        </div>
      ) : isError ? (
        <div className="ia-card flex flex-col items-center justify-center p-12 text-center">
          <AlertCircle className="w-10 h-10 text-red-300 mb-3" />
          <p className="text-sm font-medium text-navy-800">Failed to load probation records</p>
          <p className="text-xs text-surface-500 mt-1">Please refresh and try again.</p>
        </div>
      ) : records.length === 0 ? (
        <div className="ia-card flex flex-col items-center justify-center p-12 text-center">
          <UserCheck className="w-10 h-10 text-surface-300 mb-3" />
          <p className="text-sm font-medium text-navy-800">No probation records</p>
          <p className="text-xs text-surface-500 mt-1">Probation records are created automatically during onboarding</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {records.map(record => (
            <ProbationCard key={record.id} record={record} />
          ))}
        </div>
      )}
    </>
  );
}
