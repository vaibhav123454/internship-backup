'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import {
  Users, CheckCircle2, Clock, AlertCircle, Loader2,
  FileText, Shield, CreditCard, Laptop, UserCheck, Building
} from 'lucide-react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient, extractApiErrorMessage } from '@/lib/api';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';

const TEAM_ICONS: Record<string, any> = {
  HR: UserCheck,
  IT: Laptop,
  PAYROLL: CreditCard,
  ADMIN: Building,
  MANAGER: Users,
  DEFAULT: CheckCircle2,
};

const TEAM_COLORS: Record<string, string> = {
  HR: 'bg-purple-50 text-purple-700',
  IT: 'bg-blue-50 text-blue-700',
  PAYROLL: 'bg-green-50 text-green-700',
  ADMIN: 'bg-amber-50 text-amber-700',
  MANAGER: 'bg-navy-50 text-navy-700',
};

const TASK_STATUS_CONFIG: Record<string, { label: string; color: string; bg: string }> = {
  PENDING:     { label: 'Pending',     color: 'text-surface-500', bg: 'bg-surface-100' },
  IN_PROGRESS: { label: 'In Progress', color: 'text-blue-700',    bg: 'bg-blue-50' },
  COMPLETED:   { label: 'Done',        color: 'text-green-700',   bg: 'bg-green-50' },
  BLOCKED:     { label: 'Blocked',     color: 'text-red-700',     bg: 'bg-red-50' },
  SKIPPED:     { label: 'Skipped',     color: 'text-surface-400', bg: 'bg-surface-50' },
};

const ONBOARDING_STATUS_CONFIG: Record<string, { label: string; color: string; bg: string }> = {
  INITIATED:  { label: 'Not Started', color: 'text-surface-500', bg: 'bg-surface-100' },
  PENDING:    { label: 'Not Started', color: 'text-surface-500', bg: 'bg-surface-100' },
  IN_PROGRESS:{ label: 'In Progress', color: 'text-blue-700',    bg: 'bg-blue-50' },
  COMPLETED:  { label: 'Completed',   color: 'text-green-700',   bg: 'bg-green-50' },
};

const BGV_STATUS_CONFIG: Record<string, { label: string; color: string; bg: string }> = {
  NOT_INITIATED: { label: 'Not Started', color: 'text-surface-500', bg: 'bg-surface-100' },
  INITIATED: { label: 'Initiated', color: 'text-blue-700', bg: 'bg-blue-50' },
  IN_PROGRESS: { label: 'In Progress', color: 'text-amber-700', bg: 'bg-amber-50' },
  COMPLETED: { label: 'Completed', color: 'text-green-700', bg: 'bg-green-50' },
};

function extractArrayPayload(payload: any): any[] {
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.data)) return payload.data;
  if (Array.isArray(payload?.items)) return payload.items;
  return [];
}

function extractRecordPayload(payload: any) {
  return (payload as any)?.data ?? payload ?? null;
}

function isCandidateVisible(record: any) {
  return Boolean(record?.metadata?.candidateVisible);
}

function addDays(date: Date, days: number) {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return next;
}

function useOnboardings() {
  return useQuery({
    queryKey: ['onboardings'],
    queryFn: () => apiClient.get('/offers/onboarding/list'),
    staleTime: 0,
    refetchOnMount: 'always',
    refetchOnWindowFocus: true,
    refetchInterval: 15000,
  });
}

function useOnboardingDetail(recordId: string | null) {
  return useQuery({
    queryKey: ['onboarding', recordId],
    queryFn: () => apiClient.get(`/offers/onboarding/${recordId}`),
    enabled: !!recordId,
    staleTime: 0,
    refetchOnMount: 'always',
    refetchOnWindowFocus: true,
  });
}

function TaskStatusBadge({ status }: { status: string }) {
  const cfg = TASK_STATUS_CONFIG[status] ?? TASK_STATUS_CONFIG.PENDING;
  return (
    <span className={cn('text-xs font-medium px-2 py-0.5 rounded-full', cfg.bg, cfg.color)}>{cfg.label}</span>
  );
}

function OnboardingCard({ record, onSelect }: { record: any; onSelect: () => void }) {
  const candidate = record.candidate;
  const name = `${candidate?.firstName ?? ''} ${candidate?.lastName ?? ''}`.trim() || 'Candidate';
  const tasks: any[] = record.tasks ?? [];
  const done = tasks.filter(t => t.status === 'COMPLETED').length;
  const total = tasks.length;
  const pct = total > 0 ? Math.round((done / total) * 100) : 0;
  const cfg = ONBOARDING_STATUS_CONFIG[record.status] ?? ONBOARDING_STATUS_CONFIG.PENDING;

  const byTeam = tasks.reduce((acc: Record<string, any[]>, t: any) => {
    const team = t.assignedTeam ?? 'OTHER';
    if (!acc[team]) acc[team] = [];
    acc[team].push(t);
    return acc;
  }, {});

  return (
    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
      className="ia-card p-5 cursor-pointer hover:shadow-md transition-shadow"
      onClick={onSelect}>
      <div className="flex items-start justify-between mb-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-navy-700 text-white text-sm font-bold flex items-center justify-center shrink-0">
            {name.split(' ').map((n: string) => n[0]).join('').toUpperCase().slice(0, 2)}
          </div>
          <div>
            <div className="text-sm font-bold text-navy-800">{name}</div>
            <div className="text-xs text-surface-500">
              Joining: {record.joiningDate ? new Date(record.joiningDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '—'}
            </div>
          </div>
        </div>
        <span className={cn('text-xs font-medium px-2 py-0.5 rounded-full', cfg.bg, cfg.color)}>{cfg.label}</span>
      </div>

      {/* Progress bar */}
      <div className="mb-3">
        <div className="flex items-center justify-between text-xs mb-1">
          <span className="text-surface-500">{done}/{total} tasks complete</span>
          <span className="font-semibold text-navy-700">{pct}%</span>
        </div>
        <div className="h-1.5 bg-surface-100 rounded-full overflow-hidden">
          <div className="h-full bg-green-500 rounded-full transition-all duration-500" style={{ width: `${pct}%` }} />
        </div>
      </div>

      {/* Team task chips */}
      <div className="flex flex-wrap gap-1.5">
        {Object.entries(byTeam).map(([team, teamTasks]) => {
          const teamDone = teamTasks.filter(t => t.status === 'COMPLETED').length;
          const allDone = teamDone === teamTasks.length;
          const Icon = TEAM_ICONS[team] ?? TEAM_ICONS.DEFAULT;
          const colorClass = TEAM_COLORS[team] ?? 'bg-surface-100 text-surface-600';
          return (
            <div key={team} className={cn('flex items-center gap-1 px-2 py-1 rounded-lg text-xs font-medium', allDone ? 'bg-green-50 text-green-700' : colorClass)}>
              <Icon className="w-3 h-3" />
              {team} {teamDone}/{teamTasks.length}
            </div>
          );
        })}
      </div>
    </motion.div>
  );
}

function OnboardingDetail({ recordId, onClose }: { recordId: string; onClose: () => void }) {
  const queryClient = useQueryClient();
  const { data, isLoading, isError } = useOnboardingDetail(recordId);
  const record = extractRecordPayload(data);
  const tasks: any[] = record?.tasks ?? [];
  const docs: any[] = record?.documents ?? [];
  const candidate = record?.candidate;
  const candidateName = `${candidate?.firstName ?? ''} ${candidate?.lastName ?? ''}`.trim() || 'Candidate';
  const bgv = record?.bgv;
  const probation = record?.probation;
  const probationDays = Number(record?.offer?.probationDays ?? 90);
  const probationStartDate = record?.joiningDate ?? record?.offer?.joiningDate ?? new Date().toISOString();
  const probationStart = new Date(probationStartDate);
  const probationEnd = addDays(probationStart, probationDays);

  const updateTaskMutation = useMutation({
    mutationFn: ({ taskId, status }: { taskId: string; status: string }) =>
      apiClient.patch(`/offers/onboarding/tasks/${taskId}`, { status }),
    onSuccess: () => {
      toast.success('Task updated');
      queryClient.invalidateQueries({ queryKey: ['onboardings'] });
      queryClient.invalidateQueries({ queryKey: ['onboarding', recordId] });
    },
    onError: (error: any) => toast.error(extractApiErrorMessage(error) || 'Failed to update task'),
  });

  const createProbationMutation = useMutation({
    mutationFn: () => apiClient.post(`/offers/onboarding/${recordId}/probation`, {
      startDate: probationStart.toISOString(),
      endDate: probationEnd.toISOString(),
      durationDays: probationDays,
    }),
    onSuccess: () => {
      toast.success('Probation record created');
      queryClient.invalidateQueries({ queryKey: ['onboardings'] });
      queryClient.invalidateQueries({ queryKey: ['onboarding', recordId] });
      queryClient.invalidateQueries({ queryKey: ['probations'] });
    },
    onError: (error: any) => toast.error(extractApiErrorMessage(error) || 'Failed to create probation'),
  });

  const initiateBgvMutation = useMutation({
    mutationFn: () => apiClient.post(`/offers/onboarding/${recordId}/bgv`, {
      vendorName: 'Internal Verification',
      checks: ['EDUCATION', 'EMPLOYMENT', 'ADDRESS', 'REFERENCE'],
    }),
    onSuccess: () => {
      toast.success('BGV initiated');
      queryClient.invalidateQueries({ queryKey: ['onboardings'] });
      queryClient.invalidateQueries({ queryKey: ['onboarding', recordId] });
    },
    onError: (error: any) => toast.error(extractApiErrorMessage(error) || 'Failed to initiate BGV'),
  });

  const sendToCandidateMutation = useMutation({
    mutationFn: () => apiClient.post(`/offers/onboarding/${recordId}/send`),
    onSuccess: () => {
      toast.success('Onboarding sent to candidate email and portal');
      queryClient.invalidateQueries({ queryKey: ['onboardings'] });
      queryClient.invalidateQueries({ queryKey: ['onboarding', recordId] });
    },
    onError: (error: any) => toast.error(extractApiErrorMessage(error) || 'Failed to send onboarding'),
  });

  const byTeam = tasks.reduce((acc: Record<string, any[]>, t: any) => {
    const team = t.assignedTeam ?? 'OTHER';
    if (!acc[team]) acc[team] = [];
    acc[team].push(t);
    return acc;
  }, {});

  if (isLoading) {
    return (
      <div className="ia-card p-8 flex items-center justify-center">
        <Loader2 className="w-5 h-5 animate-spin text-surface-400" />
      </div>
    );
  }

  if (isError || !record) {
    return (
      <div className="ia-card p-8 text-center">
        <AlertCircle className="w-8 h-8 text-red-300 mx-auto mb-3" />
        <p className="text-sm font-medium text-navy-800">Failed to load onboarding detail</p>
        <button onClick={onClose} className="mt-3 text-xs text-surface-500 hover:text-surface-700">Back to list</button>
      </div>
    );
  }

  const bgvCfg = BGV_STATUS_CONFIG[bgv?.status ?? 'NOT_INITIATED'] ?? BGV_STATUS_CONFIG.NOT_INITIATED;

  return (
    <div className="ia-card p-5">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="text-sm font-bold text-navy-800">{candidateName}</h3>
          <p className="text-xs text-surface-500 mt-0.5">
            {record.offer?.designation ?? 'Offer'} · Ref {record.offer?.referenceNumber ?? '—'}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => sendToCandidateMutation.mutate()}
            disabled={sendToCandidateMutation.isPending}
            className="inline-flex items-center gap-2 rounded-lg bg-navy-800 px-3 py-2 text-xs font-medium text-white hover:bg-navy-700 disabled:opacity-60"
          >
            {sendToCandidateMutation.isPending ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Users className="w-3.5 h-3.5" />}
            {isCandidateVisible(record) ? 'Resend to Candidate' : 'Send to Candidate'}
          </button>
          <button onClick={onClose} className="text-xs text-surface-400 hover:text-surface-600">← Back</button>
        </div>
      </div>

      <div className={`mb-4 rounded-xl border px-4 py-3 text-xs ${
        isCandidateVisible(record)
          ? 'border-green-100 bg-green-50 text-green-700'
          : 'border-amber-100 bg-amber-50 text-amber-700'
      }`}>
        {isCandidateVisible(record)
          ? 'Candidate can already access this onboarding in their portal. Resend will email the latest onboarding link again.'
          : 'Send this onboarding to make it visible in the candidate portal and deliver the onboarding email.'}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mb-5">
        <div className="rounded-xl border border-surface-100 bg-surface-50 p-4">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold text-surface-500 uppercase tracking-wide">Background Verification</span>
            <span className={cn('text-xs font-medium px-2 py-0.5 rounded-full', bgvCfg.bg, bgvCfg.color)}>{bgvCfg.label}</span>
          </div>
          <p className="text-sm text-navy-700">
            {bgv ? `${bgv.checks?.length ?? 0} checks configured` : 'No verification has been initiated yet.'}
          </p>
          {!bgv && (
            <button
              onClick={() => initiateBgvMutation.mutate()}
              disabled={initiateBgvMutation.isPending}
              className="mt-3 inline-flex items-center gap-2 rounded-lg bg-navy-800 px-3 py-2 text-xs font-medium text-white hover:bg-navy-700 disabled:opacity-60"
            >
              {initiateBgvMutation.isPending ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Shield className="w-3.5 h-3.5" />}
              Start BGV
            </button>
          )}
        </div>

        <div className="rounded-xl border border-surface-100 bg-surface-50 p-4">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold text-surface-500 uppercase tracking-wide">Probation</span>
            <span className={cn(
              'text-xs font-medium px-2 py-0.5 rounded-full',
              probation ? 'bg-blue-50 text-blue-700' : 'bg-surface-100 text-surface-500'
            )}>
              {probation ? probation.status ?? 'Active' : 'Missing'}
            </span>
          </div>
          <p className="text-sm text-navy-700">
            {probation
              ? `${probation.durationDays} days · Ends ${probation.endDate ? new Date(probation.endDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '—'}`
              : `Create a ${probationDays}-day probation record for this onboarding.`}
          </p>
          {!probation && (
            <button
              onClick={() => createProbationMutation.mutate()}
              disabled={createProbationMutation.isPending}
              className="mt-3 inline-flex items-center gap-2 rounded-lg bg-blue-600 px-3 py-2 text-xs font-medium text-white hover:bg-blue-700 disabled:opacity-60"
            >
              {createProbationMutation.isPending ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Clock className="w-3.5 h-3.5" />}
              Create Probation
            </button>
          )}
        </div>
      </div>

      <div className="space-y-4">
        {Object.entries(byTeam).map(([team, teamTasks]) => {
          const Icon = TEAM_ICONS[team] ?? TEAM_ICONS.DEFAULT;
          const colorClass = TEAM_COLORS[team] ?? 'bg-surface-100 text-surface-600';
          return (
            <div key={team}>
              <div className={cn('inline-flex items-center gap-1.5 px-2 py-1 rounded-lg text-xs font-bold mb-2', colorClass)}>
                <Icon className="w-3 h-3" /> {team}
              </div>
              <div className="space-y-1.5">
                {teamTasks.map((task: any) => (
                  <div key={task.id} className="flex items-center gap-3 p-2.5 bg-surface-50 rounded-lg">
                    <div className="flex-1">
                      <div className="text-xs font-medium text-navy-700">{task.title}</div>
                      {task.notes && <div className="text-xs text-surface-400 mt-0.5">{task.notes}</div>}
                    </div>
                    <div className="flex items-center gap-2">
                      <TaskStatusBadge status={task.status} />
                      <select
                        value={task.status}
                        onChange={e => updateTaskMutation.mutate({ taskId: task.id, status: e.target.value })}
                        className="text-xs border border-surface-200 rounded px-1.5 py-1 outline-none"
                        onClick={e => e.stopPropagation()}
                      >
                        {Object.keys(TASK_STATUS_CONFIG).map(s => <option key={s} value={s}>{TASK_STATUS_CONFIG[s].label}</option>)}
                      </select>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>

      {docs.length > 0 && (
        <div className="mt-5 border-t border-surface-100 pt-4">
          <h4 className="text-xs font-bold text-surface-500 uppercase tracking-wide mb-3">Documents</h4>
          <div className="space-y-2">
            {docs.map((doc: any) => (
              <div key={doc.id} className="flex items-center gap-3 p-2.5 bg-surface-50 rounded-lg">
                <FileText className="w-4 h-4 text-surface-400 shrink-0" />
                <div className="flex-1">
                  <div className="text-xs font-medium text-navy-700">{doc.label}</div>
                  <div className="text-xs text-surface-400">{doc.required ? 'Required' : 'Optional'}</div>
                </div>
                <span className={cn('text-xs font-medium px-2 py-0.5 rounded-full',
                  doc.status === 'VERIFIED' ? 'bg-green-50 text-green-700' :
                  doc.status === 'SUBMITTED' ? 'bg-blue-50 text-blue-700' :
                  'bg-surface-100 text-surface-500'
                )}>
                  {doc.status?.charAt(0) + doc.status?.slice(1).toLowerCase() ?? 'Pending'}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export default function OnboardingPage() {
  const { data, isLoading, isError } = useOnboardings();
  const [selectedRecordId, setSelectedRecordId] = useState<string | null>(null);
  const records = extractArrayPayload(data);

  const stats = {
    total: records.length,
    inProgress: records.filter(r => r.status === 'IN_PROGRESS').length,
    completed: records.filter(r => r.status === 'COMPLETED').length,
    pending: records.filter(r => ['PENDING', 'INITIATED'].includes(r.status)).length,
  };

  return (
    <>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl font-bold text-navy-900">Onboarding</h1>
          <p className="text-sm text-surface-500 mt-0.5">Track post-acceptance onboarding progress</p>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-4 gap-4 mb-6">
        {[
          { label: 'Total', value: stats.total, color: 'text-navy-700', bg: 'bg-navy-50' },
          { label: 'Pending', value: stats.pending, color: 'text-surface-600', bg: 'bg-surface-100' },
          { label: 'In Progress', value: stats.inProgress, color: 'text-blue-700', bg: 'bg-blue-50' },
          { label: 'Completed', value: stats.completed, color: 'text-green-700', bg: 'bg-green-50' },
        ].map((s, i) => (
          <motion.div key={s.label} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }} className="ia-card p-4">
            <div className={cn('text-2xl font-bold mb-0.5', s.color)}>{s.value}</div>
            <div className="text-xs text-surface-400">{s.label}</div>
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
          <p className="text-sm font-medium text-navy-800">Failed to load onboarding records</p>
          <p className="text-xs text-surface-500 mt-1">Please refresh and try again.</p>
        </div>
      ) : records.length === 0 ? (
        <div className="ia-card flex flex-col items-center justify-center p-12 text-center">
          <Users className="w-10 h-10 text-surface-300 mb-3" />
          <p className="text-sm font-medium text-navy-800">No onboarding records</p>
          <p className="text-xs text-surface-500 mt-1">Onboarding starts automatically when a candidate accepts an offer</p>
        </div>
      ) : selectedRecordId ? (
        <OnboardingDetail recordId={selectedRecordId} onClose={() => setSelectedRecordId(null)} />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {records.map(record => (
            <OnboardingCard
              key={record.id}
              record={record}
              onSelect={() => setSelectedRecordId(record.id)}
            />
          ))}
        </div>
      )}
    </>
  );
}
