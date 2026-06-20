'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import {
  ChevronLeft, Send, Eye, Save, CheckCircle2, Clock, FileText, User,
  Loader2, AlertCircle, MoreVertical, Shield, Download
} from 'lucide-react';
import Link from 'next/link';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '@/lib/api';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';

const STATUS_CONFIG: Record<string, { label: string; color: string; bg: string }> = {
  DRAFT:          { label: 'Draft',          color: 'text-surface-600', bg: 'bg-surface-100' },
  PENDING_REVIEW: { label: 'Pending Review', color: 'text-amber-700',   bg: 'bg-amber-50' },
  APPROVED:       { label: 'Approved',       color: 'text-blue-700',    bg: 'bg-blue-50' },
  SENT:           { label: 'Sent',           color: 'text-indigo-700',  bg: 'bg-indigo-50' },
  VIEWED:         { label: 'Viewed',         color: 'text-purple-700',  bg: 'bg-purple-50' },
  ACCEPTED:       { label: 'Accepted',       color: 'text-green-700',   bg: 'bg-green-50' },
  REJECTED:       { label: 'Declined',       color: 'text-red-700',     bg: 'bg-red-50' },
  EXPIRED:        { label: 'Expired',        color: 'text-surface-500', bg: 'bg-surface-100' },
};

function extractArrayPayload(payload: any): any[] {
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.data)) return payload.data;
  if (Array.isArray(payload?.items)) return payload.items;
  if (Array.isArray(payload?.results)) return payload.results;
  return [];
}

function defaultApproverRole(member: any) {
  if (member?.isAdmin) return 'Admin Approver';
  return member?.role || 'Approver';
}

function isEligibleOfferApprover(member: any) {
  const role = String(member?.role ?? member?.user?.role ?? '').toUpperCase();
  return ['EMPLOYER', 'EMPLOYER_ADMIN', 'RECRUITER'].includes(role);
}

function renderContent(str: string = '') {
  return str
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/\{\{([^}]+)\}\}/g, (_, key) => `<span class="inline-block bg-amber-100 text-amber-800 px-1 rounded text-xs font-mono">{{${key}}}</span>`);
}

function resolveContent(str: string = '', fieldValues: Record<string, string>) {
  return str
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/\{\{([^}]+)\}\}/g, (_, key) => fieldValues[key.trim()] || `<span class="text-red-400 text-xs">[${key}]</span>`);
}

function BlockRenderer({ block, fieldValues, editMode }: { block: any; fieldValues: Record<string, string>; editMode: boolean }) {
  if (!block.visible) return null;
  const resolve = (s: string) => editMode ? renderContent(s) : resolveContent(s, fieldValues);
  const { data } = block;

  switch (block.type) {
    case 'header':
      return (
        <div className={cn('py-6 px-10', data.align === 'center' && 'text-center')}>
          <div className="text-2xl font-bold text-navy-900 tracking-wide">{fieldValues['company_name'] || data.companyName || '{{company_name}}'}</div>
          {data.subtitle && <div className="text-xs font-semibold text-surface-500 tracking-widest mt-1 uppercase">{data.subtitle}</div>}
          <div className="border-b-2 border-navy-800 mt-5" />
        </div>
      );
    case 'meta':
      return (
        <div className="px-10 py-4 flex justify-between text-xs text-surface-600">
          <div className="space-y-1">
            <div><span className="font-semibold">Date:</span> {fieldValues['offer_date'] || data.date || '—'}</div>
            <div><span className="font-semibold">Ref:</span> {fieldValues['reference_number'] || data.refNumber || '—'}</div>
          </div>
          <div className="text-right text-surface-400 italic">{data.recipientLabel || 'To,'}</div>
        </div>
      );
    case 'text':
      return (
        <div className="px-10 py-3">
          {data.heading && <div className="text-sm font-bold text-navy-800 mb-2">{data.heading}</div>}
          <div className="text-sm text-navy-700 leading-7 whitespace-pre-line" dangerouslySetInnerHTML={{ __html: resolve(data.content ?? '') }} />
        </div>
      );
    case 'details_table':
      return (
        <div className="px-10 py-3">
          {data.heading && <div className="text-sm font-bold text-navy-800 mb-3">{data.heading}</div>}
          <table className="w-full text-sm border-collapse">
            <tbody>
              {(data.rows ?? []).map((row: any, i: number) => (
                <tr key={i} className={i % 2 === 0 ? 'bg-surface-50' : 'bg-white'}>
                  <td className="py-2.5 px-4 font-semibold text-navy-700 w-5/12 border border-surface-200">{row.label}</td>
                  <td className="py-2.5 px-4 text-navy-600 border border-surface-200" dangerouslySetInnerHTML={{ __html: resolve(row.value ?? '') }} />
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
    case 'clause': {
      const condKey = data.condition;
      if (!editMode && condKey && !fieldValues[condKey]) return null;
      return (
        <div className="px-10 py-3">
          {data.heading && <div className="text-sm font-bold text-navy-800 mb-1">{data.heading}</div>}
          <div className="text-sm text-navy-700 leading-7 border-l-2 border-navy-300 pl-3" dangerouslySetInnerHTML={{ __html: resolve(data.content ?? '') }} />
        </div>
      );
    }
    case 'signature':
      return (
        <div className="px-10 py-8">
          <div className="flex gap-20">
            {(data.signatories ?? []).map((sig: any, i: number) => (
              <div key={i} className="flex-1">
                <div className="text-xs text-surface-500 mb-10">{sig.label}</div>
                <div className="border-t border-navy-400 pt-2">
                  <div className="text-sm font-semibold text-navy-800">{fieldValues[sig.name?.replace(/\{\{([^}]+)\}\}/, '$1')] || sig.name}</div>
                  <div className="text-xs text-surface-500 mt-0.5">{sig.designation}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      );
    case 'footer':
      return (
        <div className={cn('px-10 py-4 border-t border-surface-200', data.align === 'center' && 'text-center')}>
          <div className={cn('text-xs text-surface-400', data.italic && 'italic')} dangerouslySetInnerHTML={{ __html: resolve(data.content ?? '') }} />
        </div>
      );
    default:
      return null;
  }
}

export default function OfferBuilderPage() {
  const params = useParams();
  const offerId = params.id as string;
  const queryClient = useQueryClient();
  const [previewMode, setPreviewMode] = useState(false);
  const [showSubmitModal, setShowSubmitModal] = useState(false);
  const [approvers, setApprovers] = useState<Array<{ approverId: string; role: string }>>([]);
  const [approverInput, setApproverInput] = useState({ approverId: '', role: 'HR Manager' });

  const { data: offerData, isLoading } = useQuery({
    queryKey: ['offer', offerId],
    queryFn: () => apiClient.get(`/offers/${offerId}`),
  });

  const { data: teamData } = useQuery({
    queryKey: ['company-team-members', 'offer-builder'],
    queryFn: () => apiClient.get('/companies/me/members'),
    staleTime: 60_000,
  });

  const offer = (offerData as any)?.data ?? offerData as any;
  const teamMembers = extractArrayPayload(teamData);
  const eligibleApproverMembers = teamMembers.filter((member) => member?.id && isEligibleOfferApprover(member));
  const selectableApprovers = eligibleApproverMembers.filter((member) => member.id !== offer?.createdById);
  const approverOptions = selectableApprovers.length > 0 ? selectableApprovers : eligibleApproverMembers;
  const approverById = new Map(approverOptions.map((member) => [member.id, member]));
  const blocks: any[] = offer?.content?.blocks ?? offer?.template?.content?.blocks ?? [];
  const fieldValues: Record<string, string> = offer?.fieldValues ?? {};
  const status = offer?.status ?? 'DRAFT';
  const cfg = STATUS_CONFIG[status] ?? STATUS_CONFIG.DRAFT;

  const candidateName = offer?.application?.candidate
    ? `${offer.application.candidate.firstName ?? ''} ${offer.application.candidate.lastName ?? ''}`.trim()
    : '';

  const submitMutation = useMutation({
    mutationFn: () => apiClient.post(`/offers/${offerId}/submit`, { approvers }),
    onSuccess: () => {
      toast.success('Offer submitted for approval');
      queryClient.invalidateQueries({ queryKey: ['offer', offerId] });
      queryClient.invalidateQueries({ queryKey: ['offers'] });
      queryClient.invalidateQueries({ queryKey: ['pending-approvals'] });
      setShowSubmitModal(false);
    },
    onError: () => toast.error('Failed to submit'),
  });

  const sendMutation = useMutation({
    mutationFn: () => apiClient.post(`/offers/${offerId}/send`, {}),
    onSuccess: () => {
      toast.success('Offer sent to candidate');
      queryClient.invalidateQueries({ queryKey: ['offer', offerId] });
      queryClient.invalidateQueries({ queryKey: ['offers'] });
      queryClient.invalidateQueries({ queryKey: ['pending-approvals'] });
    },
    onError: () => toast.error('Failed to send offer'),
  });

  useEffect(() => {
    if (!showSubmitModal) return;
    if (approverInput.approverId) return;

    const defaultMember = approverOptions[0];
    if (!defaultMember) return;

    setApproverInput({
      approverId: defaultMember.id,
      role: defaultApproverRole(defaultMember),
    });
  }, [showSubmitModal, approverInput.approverId, approverOptions]);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="w-5 h-5 animate-spin text-surface-400" />
      </div>
    );
  }

  if (!offer) {
    return (
      <div className="flex items-center justify-center h-64 gap-2 text-surface-400">
        <AlertCircle className="w-5 h-5" /> Offer not found
      </div>
    );
  }

  const isDraft = status === 'DRAFT';
  const isApproved = status === 'APPROVED';
  const isPending = status === 'PENDING_REVIEW';
  const isReadOnly = !['DRAFT'].includes(status);

  return (
    <div className="flex flex-col min-h-screen">
      {/* Top bar */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-surface-100 bg-white sticky top-0 z-10">
        <div className="flex items-center gap-3">
          <Link href="/employer/offers" className="p-1.5 rounded-lg hover:bg-surface-100 text-surface-500">
            <ChevronLeft className="w-4 h-4" />
          </Link>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-sm font-bold text-navy-900">{candidateName || 'Offer Letter'}</span>
              <span className={cn('text-xs font-medium px-2 py-0.5 rounded-full', cfg.bg, cfg.color)}>{cfg.label}</span>
            </div>
            <div className="text-xs text-surface-400 mt-0.5 font-mono">{offer.referenceNumber}</div>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setPreviewMode(!previewMode)}
            className={cn('flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors',
              previewMode ? 'bg-navy-800 text-white' : 'bg-surface-100 text-surface-600 hover:bg-surface-200'
            )}
          >
            <Eye className="w-3.5 h-3.5" /> {previewMode ? 'With Tokens' : 'Resolved View'}
          </button>
          {isDraft && (
            <button
              onClick={() => setShowSubmitModal(true)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-amber-500 text-white hover:bg-amber-600 transition-colors"
            >
              <Shield className="w-3.5 h-3.5" /> Submit for Approval
            </button>
          )}
          {isApproved && (
            <button
              onClick={() => sendMutation.mutate()}
              disabled={sendMutation.isPending}
              className="btn-primary flex items-center gap-1.5 text-xs px-4 py-1.5"
            >
              {sendMutation.isPending ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
              Send to Candidate
            </button>
          )}
        </div>
      </div>

      <div className="flex flex-1">
        {/* Left sidebar: Offer info */}
        <div className="w-72 border-r border-surface-100 bg-surface-50 p-4 shrink-0 space-y-4">
          <div>
            <div className="text-xs font-bold text-surface-500 uppercase tracking-wide mb-2">Candidate</div>
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-full bg-navy-700 text-white text-sm font-bold flex items-center justify-center shrink-0">
                {candidateName.split(' ').map((n: string) => n[0]).join('').toUpperCase().slice(0, 2)}
              </div>
              <div>
                <div className="text-sm font-semibold text-navy-800">{candidateName}</div>
                <div className="text-xs text-surface-500">{offer.application?.candidate?.user?.email}</div>
              </div>
            </div>
          </div>

          <div>
            <div className="text-xs font-bold text-surface-500 uppercase tracking-wide mb-2">Offer Details</div>
            <div className="space-y-2">
              {[
                ['Designation', offer.designation],
                ['Department', offer.department],
                ['Annual CTC', offer.ctc ? `₹ ${Number(offer.ctc).toLocaleString('en-IN')}` : '—'],
                ['Joining Date', offer.joiningDate ? new Date(offer.joiningDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '—'],
                ['Work Mode', offer.workMode ?? '—'],
                ['Location', offer.location ?? '—'],
              ].map(([label, value]) => (
                <div key={label} className="flex justify-between text-xs">
                  <span className="text-surface-500">{label}</span>
                  <span className="font-medium text-navy-700">{value || '—'}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Timeline */}
          <div>
            <div className="text-xs font-bold text-surface-500 uppercase tracking-wide mb-2">Timeline</div>
            <div className="space-y-2">
              {[
                { label: 'Created', date: offer.createdAt, done: true },
                { label: 'Sent', date: offer.sentAt, done: !!offer.sentAt },
                { label: 'Viewed', date: offer.viewedAt, done: !!offer.viewedAt },
                { label: 'Accepted', date: offer.acceptedAt, done: !!offer.acceptedAt },
              ].map(ev => (
                <div key={ev.label} className={cn('flex items-center gap-2 text-xs', ev.done ? 'text-navy-700' : 'text-surface-300')}>
                  <div className={cn('w-1.5 h-1.5 rounded-full shrink-0', ev.done ? 'bg-green-500' : 'bg-surface-200')} />
                  <span className="flex-1">{ev.label}</span>
                  {ev.date && <span className="text-surface-400">{new Date(ev.date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}</span>}
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Center: Document */}
        <div className="flex-1 overflow-y-auto bg-surface-100 p-8">
          <div className="max-w-3xl mx-auto bg-white rounded-xl border border-surface-200 shadow-sm overflow-hidden">
            {blocks.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-16 text-center">
                <FileText className="w-10 h-10 text-surface-300 mb-3" />
                <p className="text-sm text-surface-400">No content blocks found in this offer template</p>
              </div>
            ) : (
              blocks.map((block: any) => (
                <BlockRenderer
                  key={block.id}
                  block={block}
                  fieldValues={fieldValues}
                  editMode={!previewMode}
                />
              ))
            )}
          </div>
        </div>
      </div>

      {/* Submit for Approval Modal */}
      {showSubmitModal && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }}
            className="bg-white rounded-2xl shadow-2xl w-full max-w-md p-6">
            <h3 className="text-base font-bold text-navy-900 mb-1">Submit for Approval</h3>
            <p className="text-xs text-surface-500 mb-4">Choose approvers from your company team. If you submit without adding anyone, the system will route it to the default approver.</p>

            {approvers.map((a, i) => (
              <div key={i} className="flex items-center gap-2 mb-2 p-2 bg-surface-50 rounded-lg">
                <span className="text-xs flex-1">
                  <span className="font-medium text-navy-800">
                    {approverById.get(a.approverId)?.name || approverById.get(a.approverId)?.email || a.approverId}
                  </span>
                  <span className="block text-surface-400 font-mono">{a.approverId}</span>
                </span>
                <span className="text-xs text-surface-400">{a.role}</span>
                <button onClick={() => setApprovers(prev => prev.filter((_, idx) => idx !== i))} className="text-red-400 text-xs">×</button>
              </div>
            ))}

            <div className="flex gap-2 mb-4">
              <select
                className="flex-1 text-xs border border-surface-200 rounded-lg px-3 py-2 outline-none bg-white"
                value={approverInput.approverId}
                onChange={e => {
                  const nextId = e.target.value;
                  const selectedMember = approverOptions.find((member) => member.id === nextId);
                  setApproverInput(a => ({
                    ...a,
                    approverId: nextId,
                    role: selectedMember ? defaultApproverRole(selectedMember) : a.role,
                  }));
                }}
              >
                <option value="">Select approver</option>
                {approverOptions.map((member) => (
                  <option key={member.id} value={member.id}>
                    {member.name || member.email || member.id}
                  </option>
                ))}
              </select>
              <input
                className="w-28 text-xs border border-surface-200 rounded-lg px-3 py-2 outline-none"
                value={approverInput.role}
                onChange={e => setApproverInput(a => ({ ...a, role: e.target.value }))}
                placeholder="Role"
              />
              <button
                onClick={() => {
                  if (approverInput.approverId) {
                    setApprovers(p => (
                      p.some((item) => item.approverId === approverInput.approverId)
                        ? p
                        : [...p, { ...approverInput }]
                    ));
                    setApproverInput({ approverId: '', role: 'HR Manager' });
                  }
                }}
                className="px-3 py-2 bg-surface-100 rounded-lg text-xs hover:bg-surface-200"
              >Add</button>
            </div>

            {approverOptions.length === 0 && (
              <div className="mb-4 rounded-lg border border-amber-100 bg-amber-50 px-3 py-2 text-xs text-amber-700">
                No team member list was loaded, so the backend fallback approver will be used on submit.
              </div>
            )}

            <div className="flex gap-2">
              <button onClick={() => setShowSubmitModal(false)} className="flex-1 py-2 text-sm border border-surface-200 rounded-lg hover:bg-surface-50">Cancel</button>
              <button
                onClick={() => submitMutation.mutate()}
                disabled={submitMutation.isPending}
                className="flex-1 py-2 text-sm btn-primary flex items-center justify-center gap-2"
              >
                {submitMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Shield className="w-4 h-4" />}
                Submit
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </div>
  );
}
