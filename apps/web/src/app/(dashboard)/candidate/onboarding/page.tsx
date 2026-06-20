'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import { useQuery } from '@tanstack/react-query';
import { AlertCircle, CheckCircle2, Clock, FileText, Loader2, Shield, UserCheck } from 'lucide-react';
import { apiClient } from '@/lib/api';
import { cn } from '@/lib/utils';

function extractArrayPayload(payload: any): any[] {
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.data)) return payload.data;
  if (Array.isArray(payload?.items)) return payload.items;
  return [];
}

function extractRecordPayload(payload: any) {
  return (payload as any)?.data ?? payload ?? null;
}

const ONBOARDING_STATUS_CONFIG: Record<string, { label: string; color: string; bg: string }> = {
  INITIATED: { label: 'Initiated', color: 'text-surface-500', bg: 'bg-surface-100' },
  PENDING: { label: 'Pending', color: 'text-amber-700', bg: 'bg-amber-50' },
  IN_PROGRESS: { label: 'In Progress', color: 'text-blue-700', bg: 'bg-blue-50' },
  COMPLETED: { label: 'Completed', color: 'text-green-700', bg: 'bg-green-50' },
};

const DOC_STATUS_CONFIG: Record<string, { label: string; color: string; bg: string }> = {
  PENDING: { label: 'Pending', color: 'text-surface-500', bg: 'bg-surface-100' },
  SUBMITTED: { label: 'Submitted', color: 'text-blue-700', bg: 'bg-blue-50' },
  VERIFIED: { label: 'Verified', color: 'text-green-700', bg: 'bg-green-50' },
  REJECTED: { label: 'Needs Update', color: 'text-red-700', bg: 'bg-red-50' },
};

function useCandidateOnboardings() {
  return useQuery({
    queryKey: ['candidate-onboardings'],
    queryFn: () => apiClient.get('/offers/onboarding/my'),
    staleTime: 0,
    refetchOnMount: 'always',
    refetchOnWindowFocus: true,
  });
}

function useCandidateOnboardingDetail(recordId: string | null) {
  return useQuery({
    queryKey: ['candidate-onboarding', recordId],
    queryFn: () => apiClient.get(`/offers/onboarding/my/${recordId}`),
    enabled: !!recordId,
    staleTime: 0,
    refetchOnMount: 'always',
    refetchOnWindowFocus: true,
  });
}

function CandidateOnboardingDetail({ recordId, onClose }: { recordId: string; onClose: () => void }) {
  const { data, isLoading, isError } = useCandidateOnboardingDetail(recordId);
  const record = extractRecordPayload(data);
  const tasks: any[] = record?.tasks ?? [];
  const docs: any[] = record?.documents ?? [];
  const cfg = ONBOARDING_STATUS_CONFIG[record?.status ?? 'PENDING'] ?? ONBOARDING_STATUS_CONFIG.PENDING;
  const completedTasks = tasks.filter((task) => task.status === 'COMPLETED').length;

  if (isLoading) {
    return (
      <div className="ia-card flex items-center justify-center p-12">
        <Loader2 className="h-5 w-5 animate-spin text-surface-400" />
      </div>
    );
  }

  if (isError || !record) {
    return (
      <div className="ia-card p-8 text-center">
        <AlertCircle className="mx-auto mb-3 h-8 w-8 text-red-300" />
        <p className="text-sm font-medium text-navy-800">Failed to load onboarding details</p>
        <button onClick={onClose} className="mt-3 text-xs text-surface-500 hover:text-surface-700">Back to onboarding list</button>
      </div>
    );
  }

  return (
    <div className="ia-card p-5">
      <div className="mb-4 flex items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-navy-900">{record.offer?.designation ?? 'Onboarding'}</h2>
          <p className="mt-1 text-xs text-surface-500">
            Ref {record.offer?.referenceNumber ?? '—'}
            {record.offer?.joiningDate ? ` · Joining ${new Date(record.offer.joiningDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}` : ''}
          </p>
        </div>
        <button onClick={onClose} className="text-xs text-surface-400 hover:text-surface-600">← Back</button>
      </div>

      <div className="mb-5 grid grid-cols-1 gap-3 md:grid-cols-3">
        <div className="rounded-xl border border-surface-100 bg-surface-50 p-4">
          <div className="text-xs font-bold uppercase tracking-wide text-surface-500">Status</div>
          <div className={cn('mt-2 inline-flex rounded-full px-2.5 py-1 text-xs font-medium', cfg.bg, cfg.color)}>{cfg.label}</div>
        </div>
        <div className="rounded-xl border border-surface-100 bg-surface-50 p-4">
          <div className="text-xs font-bold uppercase tracking-wide text-surface-500">Tasks</div>
          <div className="mt-2 text-sm font-semibold text-navy-800">{completedTasks}/{tasks.length} completed</div>
        </div>
        <div className="rounded-xl border border-surface-100 bg-surface-50 p-4">
          <div className="text-xs font-bold uppercase tracking-wide text-surface-500">Documents</div>
          <div className="mt-2 text-sm font-semibold text-navy-800">{docs.length} requested</div>
        </div>
      </div>

      <div className="mb-5">
        <h3 className="mb-3 text-sm font-bold text-navy-800">Your Checklist</h3>
        <div className="space-y-2">
          {tasks.map((task: any) => {
            const done = task.status === 'COMPLETED';
            return (
              <div key={task.id} className="flex items-start gap-3 rounded-xl bg-surface-50 p-3">
                <div className={cn('mt-0.5 rounded-full p-1', done ? 'bg-green-100 text-green-700' : 'bg-surface-100 text-surface-500')}>
                  {done ? <CheckCircle2 className="h-4 w-4" /> : <Clock className="h-4 w-4" />}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-medium text-navy-800">{task.title}</div>
                  <div className="mt-0.5 text-xs text-surface-500">{task.assignedTeam ?? 'Team'} · {task.status?.replace(/_/g, ' ')}</div>
                  {task.notes && <div className="mt-1 text-xs text-surface-500">{task.notes}</div>}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div>
        <h3 className="mb-3 text-sm font-bold text-navy-800">Requested Documents</h3>
        <div className="space-y-2">
          {docs.map((doc: any) => {
            const statusCfg = DOC_STATUS_CONFIG[doc.status ?? 'PENDING'] ?? DOC_STATUS_CONFIG.PENDING;
            return (
              <div key={doc.id} className="flex items-center gap-3 rounded-xl bg-surface-50 p-3">
                <FileText className="h-4 w-4 shrink-0 text-surface-400" />
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-medium text-navy-800">{doc.label}</div>
                  <div className="mt-0.5 text-xs text-surface-500">{doc.required ? 'Required' : 'Optional'}</div>
                </div>
                <span className={cn('rounded-full px-2.5 py-1 text-xs font-medium', statusCfg.bg, statusCfg.color)}>
                  {statusCfg.label}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export default function CandidateOnboardingPage() {
  const { data, isLoading, isError } = useCandidateOnboardings();
  const [selectedRecordId, setSelectedRecordId] = useState<string | null>(null);
  const records = extractArrayPayload(data);

  if (selectedRecordId) {
    return <CandidateOnboardingDetail recordId={selectedRecordId} onClose={() => setSelectedRecordId(null)} />;
  }

  return (
    <>
      <div className="mb-6">
        <h1 className="text-xl font-bold text-navy-900">Onboarding</h1>
        <p className="mt-0.5 text-sm text-surface-500">Track your joining checklist, required documents, and onboarding progress</p>
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center p-12">
          <Loader2 className="h-5 w-5 animate-spin text-surface-400" />
        </div>
      ) : isError ? (
        <div className="ia-card flex flex-col items-center justify-center p-12 text-center">
          <AlertCircle className="mb-3 h-10 w-10 text-red-300" />
          <p className="text-sm font-medium text-navy-800">Failed to load onboarding records</p>
        </div>
      ) : records.length === 0 ? (
        <div className="ia-card flex flex-col items-center justify-center p-12 text-center">
          <UserCheck className="mb-3 h-10 w-10 text-surface-300" />
          <p className="text-sm font-medium text-navy-800">No onboarding shared yet</p>
          <p className="mt-1 text-xs text-surface-500">Your employer will share onboarding here after your offer is accepted.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
          {records.map((record: any, index: number) => {
            const cfg = ONBOARDING_STATUS_CONFIG[record.status] ?? ONBOARDING_STATUS_CONFIG.PENDING;
            const tasks: any[] = record.tasks ?? [];
            const completedTasks = tasks.filter((task) => task.status === 'COMPLETED').length;
            return (
              <motion.button
                key={record.id}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.05 }}
                onClick={() => setSelectedRecordId(record.id)}
                className="ia-card p-5 text-left transition-shadow hover:shadow-md"
              >
                <div className="mb-4 flex items-start justify-between gap-3">
                  <div>
                    <div className="text-sm font-bold text-navy-800">{record.offer?.designation ?? 'Onboarding'}</div>
                    <div className="mt-1 text-xs text-surface-500">
                      Ref {record.offer?.referenceNumber ?? '—'}
                      {record.offer?.joiningDate ? ` · Joining ${new Date(record.offer.joiningDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}` : ''}
                    </div>
                  </div>
                  <span className={cn('rounded-full px-2.5 py-1 text-xs font-medium', cfg.bg, cfg.color)}>{cfg.label}</span>
                </div>

                <div className="grid grid-cols-3 gap-3 text-center">
                  <div className="rounded-xl bg-surface-50 px-3 py-3">
                    <div className="text-lg font-bold text-navy-800">{completedTasks}/{tasks.length}</div>
                    <div className="text-[11px] text-surface-500">Tasks</div>
                  </div>
                  <div className="rounded-xl bg-surface-50 px-3 py-3">
                    <div className="text-lg font-bold text-navy-800">{(record.documents ?? []).length}</div>
                    <div className="text-[11px] text-surface-500">Documents</div>
                  </div>
                  <div className="rounded-xl bg-surface-50 px-3 py-3">
                    <div className="flex justify-center">
                      <Shield className="h-5 w-5 text-navy-700" />
                    </div>
                    <div className="mt-1 text-[11px] text-surface-500">Open Details</div>
                  </div>
                </div>
              </motion.button>
            );
          })}
        </div>
      )}
    </>
  );
}
