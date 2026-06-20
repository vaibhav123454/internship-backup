'use client';

import { useState } from 'react';
import { useParams } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import { CheckCircle2, XCircle, FileText, Loader2, AlertCircle, Clock, Building } from 'lucide-react';
import { useQuery, useMutation } from '@tanstack/react-query';
import { apiClient } from '@/lib/api';
import { cn } from '@/lib/utils';

function resolveContent(str: string = '', fieldValues: Record<string, string>) {
  return str
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/\{\{([^}]+)\}\}/g, (_, key) => fieldValues[key.trim()] || '');
}

function BlockRenderer({ block, fieldValues }: { block: any; fieldValues: Record<string, string> }) {
  if (!block.visible) return null;
  const resolve = (s: string) => resolveContent(s, fieldValues);
  const { data } = block;

  switch (block.type) {
    case 'header':
      return (
        <div className={cn('py-8 px-10', data.align === 'center' && 'text-center')}>
          <div className="text-2xl font-bold text-navy-900 tracking-wide">{fieldValues['company_name'] || data.companyName}</div>
          {data.subtitle && <div className="text-xs font-semibold text-surface-500 tracking-widest mt-1 uppercase">{data.subtitle}</div>}
          <div className="border-b-2 border-navy-800 mt-5" />
        </div>
      );
    case 'meta':
      return (
        <div className="px-10 py-4 flex justify-between text-xs text-surface-600">
          <div className="space-y-1">
            <div><span className="font-semibold">Date:</span> {fieldValues['offer_date'] || data.date}</div>
            <div><span className="font-semibold">Ref:</span> {fieldValues['reference_number'] || data.refNumber}</div>
          </div>
          <div className="italic text-surface-400">{data.recipientLabel}</div>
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
      if (condKey && !fieldValues[condKey]) return null;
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
                  <div className="text-sm font-semibold text-navy-800">{resolve(sig.name ?? '')}</div>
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

export default function CandidateOfferPage() {
  const params = useParams();
  const token = params.token as string;
  const [decision, setDecision] = useState<'accept' | 'reject' | null>(null);
  const [reason, setReason] = useState('');
  const [done, setDone] = useState<'accepted' | 'rejected' | null>(null);

  const { data: offerData, isLoading, error } = useQuery({
    queryKey: ['candidate-offer', token],
    queryFn: () => apiClient.get(`/offers/candidate/${token}`),
    retry: false,
  });

  const offer = (offerData as any)?.data ?? offerData as any;
  const blocks: any[] = offer?.content?.blocks ?? offer?.template?.content?.blocks ?? [];
  const fieldValues: Record<string, string> = offer?.fieldValues ?? {};
  const status = offer?.status;

  const respondMutation = useMutation({
    mutationFn: ({ accept, reason }: { accept: boolean; reason?: string }) =>
      apiClient.post(`/offers/candidate/${token}/respond`, { accept, reason }),
    onSuccess: (_, { accept }) => {
      setDone(accept ? 'accepted' : 'rejected');
      setDecision(null);
    },
  });

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-6 h-6 animate-spin text-surface-400" />
      </div>
    );
  }

  if (error || !offer) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-3 text-center p-8">
        <AlertCircle className="w-12 h-12 text-surface-300" />
        <h2 className="text-lg font-bold text-navy-900">Offer not found</h2>
        <p className="text-sm text-surface-500 max-w-sm">This offer link may have expired or is invalid. Please contact your HR team.</p>
      </div>
    );
  }

  if (done === 'accepted') {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-4 text-center p-8 bg-green-50">
        <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} className="w-20 h-20 rounded-full bg-green-500 flex items-center justify-center">
          <CheckCircle2 className="w-10 h-10 text-white" />
        </motion.div>
        <h2 className="text-2xl font-bold text-navy-900">Offer Accepted!</h2>
        <p className="text-base text-surface-600 max-w-sm">Congratulations! Your acceptance has been recorded. The HR team will reach out with next steps shortly.</p>
      </div>
    );
  }

  if (done === 'rejected') {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-4 text-center p-8">
        <div className="w-20 h-20 rounded-full bg-surface-100 flex items-center justify-center">
          <XCircle className="w-10 h-10 text-surface-400" />
        </div>
        <h2 className="text-2xl font-bold text-navy-900">Offer Declined</h2>
        <p className="text-sm text-surface-500 max-w-sm">Your response has been recorded. Thank you for considering this opportunity.</p>
      </div>
    );
  }

  const alreadyResponded = ['ACCEPTED', 'REJECTED', 'ONBOARDING'].includes(status);
  const isExpired = status === 'EXPIRED';

  return (
    <div className="min-h-screen bg-surface-50">
      {/* Top banner */}
      <div className="bg-navy-900 text-white py-3 px-4 text-center text-sm">
        <span className="flex items-center justify-center gap-2">
          <FileText className="w-4 h-4" />
          This is a confidential offer letter. Please review carefully before responding.
          {offer.validUntil && (
            <span className="ml-2 flex items-center gap-1 text-amber-300">
              <Clock className="w-3.5 h-3.5" /> Valid until {new Date(offer.validUntil).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })}
            </span>
          )}
        </span>
      </div>

      <div className="max-w-3xl mx-auto py-8 px-4">
        {/* Document */}
        <div className="bg-white rounded-2xl border border-surface-200 shadow-lg overflow-hidden mb-6">
          {blocks.map((block: any) => (
            <BlockRenderer key={block.id} block={block} fieldValues={fieldValues} />
          ))}
        </div>

        {/* Response area */}
        {!alreadyResponded && !isExpired && (
          <div className="ia-card p-6 text-center">
            <h3 className="text-base font-bold text-navy-900 mb-1">Your Response</h3>
            <p className="text-sm text-surface-500 mb-4">Please confirm your decision regarding this offer.</p>
            <div className="flex gap-3 justify-center">
              <button
                onClick={() => setDecision('reject')}
                className="flex items-center gap-2 px-6 py-3 rounded-xl border-2 border-surface-200 text-surface-600 hover:border-red-300 hover:text-red-600 hover:bg-red-50 font-medium transition-all"
              >
                <XCircle className="w-4 h-4" /> Decline Offer
              </button>
              <button
                onClick={() => setDecision('accept')}
                className="flex items-center gap-2 px-8 py-3 rounded-xl bg-green-500 text-white hover:bg-green-600 font-semibold shadow-sm transition-all"
              >
                <CheckCircle2 className="w-4 h-4" /> Accept Offer
              </button>
            </div>
          </div>
        )}

        {alreadyResponded && (
          <div className={cn('ia-card p-6 text-center', status === 'ACCEPTED' ? 'bg-green-50' : 'bg-surface-100')}>
            <p className="text-sm font-semibold text-navy-800">
              {status === 'REJECTED'
                ? 'You have declined this offer.'
                : 'You have already accepted this offer.'}
            </p>
          </div>
        )}

        {isExpired && (
          <div className="ia-card p-6 text-center bg-surface-100">
            <Clock className="w-6 h-6 text-surface-400 mx-auto mb-2" />
            <p className="text-sm font-semibold text-surface-600">This offer has expired.</p>
          </div>
        )}
      </div>

      {/* Accept/Reject confirmation modal */}
      <AnimatePresence>
        {decision && (
          <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
            <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white rounded-2xl shadow-2xl w-full max-w-md p-6">
              <h3 className="text-base font-bold text-navy-900 mb-1">
                {decision === 'accept' ? 'Accept this Offer?' : 'Decline this Offer?'}
              </h3>
              <p className="text-xs text-surface-500 mb-4">
                {decision === 'accept'
                  ? 'By accepting, you confirm your intention to join and the HR team will initiate onboarding.'
                  : 'Please let us know if there\'s anything specific that led to this decision.'}
              </p>
              {decision === 'reject' && (
                <textarea
                  rows={3}
                  className="w-full text-sm border border-surface-200 rounded-lg px-3 py-2 outline-none mb-4 resize-none"
                  value={reason}
                  onChange={e => setReason(e.target.value)}
                  placeholder="Reason (optional)..."
                />
              )}
              <div className="flex gap-3">
                <button onClick={() => setDecision(null)} className="flex-1 py-2 text-sm border border-surface-200 rounded-xl hover:bg-surface-50">Cancel</button>
                <button
                  onClick={() => respondMutation.mutate({ accept: decision === 'accept', reason: reason || undefined })}
                  disabled={respondMutation.isPending}
                  className={cn('flex-1 py-2 text-sm font-semibold rounded-xl flex items-center justify-center gap-2 transition-colors',
                    decision === 'accept'
                      ? 'bg-green-500 text-white hover:bg-green-600'
                      : 'bg-red-500 text-white hover:bg-red-600'
                  )}
                >
                  {respondMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : decision === 'accept' ? <CheckCircle2 className="w-4 h-4" /> : <XCircle className="w-4 h-4" />}
                  {decision === 'accept' ? 'Confirm Acceptance' : 'Confirm Decline'}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
