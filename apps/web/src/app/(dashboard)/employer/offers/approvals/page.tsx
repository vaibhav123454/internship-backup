'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Shield, CheckCircle2, XCircle, Clock, Loader2, FileText } from 'lucide-react';
import Link from 'next/link';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient, extractApiErrorMessage } from '@/lib/api';
import { toast } from 'sonner';

function extractRows(payload: any): any[] {
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.data)) return payload.data;
  if (Array.isArray(payload?.items)) return payload.items;
  if (Array.isArray(payload?.results)) return payload.results;
  return [];
}

export default function ApprovalsPage() {
  const queryClient = useQueryClient();
  const [decideModal, setDecideModal] = useState<{ offerId: string; name: string; approved: boolean } | null>(null);
  const [comments, setComments] = useState('');

  const { data: approvalsData, isLoading: approvalsLoading } = useQuery({
    queryKey: ['pending-approvals'],
    queryFn: () => apiClient.get('/offers/approvals/pending'),
    staleTime: 0,
    refetchOnMount: 'always',
    refetchOnWindowFocus: true,
    refetchInterval: 15000,
  });

  const { data: pendingReviewData, isLoading: pendingReviewLoading } = useQuery({
    queryKey: ['offers', 'pending-review'],
    queryFn: () => apiClient.get('/offers', { params: { status: 'PENDING_REVIEW' } }),
    staleTime: 0,
    refetchOnMount: 'always',
    refetchOnWindowFocus: true,
    refetchInterval: 15000,
  });

  const approvals = extractRows(approvalsData);
  const pendingReviewOffers = extractRows(pendingReviewData);
  const approvalsByOfferId = new Map(
    approvals
      .filter((approval) => approval?.offer?.id)
      .map((approval) => [approval.offer.id, approval] as const),
  );

  const rows = pendingReviewOffers.map((offer) => {
    const approval = approvalsByOfferId.get(offer.id);
    return {
      approvalId: approval?.id ?? null,
      offerId: offer.id,
      offer: approval?.offer ?? offer,
      createdAt: approval?.createdAt ?? offer.updatedAt ?? offer.createdAt,
      canDecide: true,
    };
  });

  const isLoading = approvalsLoading || pendingReviewLoading;

  const decideMutation = useMutation({
    mutationFn: ({ offerId, approved }: { offerId: string; approved: boolean }) =>
      apiClient.patch(`/offers/approvals/${offerId}/decide`, { approved, comments }),
    onSuccess: (_, { approved }) => {
      toast.success(approved ? 'Offer approved, emailed, and shared with candidate portal' : 'Offer declined and moved back to draft');
      queryClient.invalidateQueries({ queryKey: ['pending-approvals'] });
      queryClient.invalidateQueries({ queryKey: ['offers'] });
      queryClient.invalidateQueries({ queryKey: ['offers', 'pending-review'] });
      queryClient.invalidateQueries({ queryKey: ['offer'] });
      setDecideModal(null);
      setComments('');
    },
    onError: (error: any) => toast.error(extractApiErrorMessage(error) || 'Failed to process decision'),
  });

  return (
    <>
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-navy-900">Pending Approvals</h1>
          <p className="mt-0.5 text-sm text-surface-500">Review all pending review offer letters before sending</p>
        </div>
        <div className="flex items-center gap-2 rounded-lg bg-amber-50 px-3 py-1.5">
          <Clock className="h-4 w-4 text-amber-600" />
          <span className="text-sm font-semibold text-amber-700">{rows.length} pending review</span>
        </div>
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center p-12">
          <Loader2 className="h-5 w-5 animate-spin text-surface-400" />
        </div>
      ) : rows.length === 0 ? (
        <div className="ia-card flex flex-col items-center justify-center p-12 text-center">
          <Shield className="mb-3 h-10 w-10 text-surface-300" />
          <p className="text-sm font-medium text-navy-800">No pending review offers</p>
          <p className="mt-1 text-xs text-surface-500">Offers submitted for approval will appear here</p>
        </div>
      ) : (
        <div className="space-y-3">
          {rows.map((row, i) => {
            const candidate = row.offer?.application?.candidate;
            const name = `${candidate?.firstName ?? ''} ${candidate?.lastName ?? ''}`.trim() || 'Candidate';
            const role = row.offer?.application?.opportunity?.title ?? row.offer?.designation ?? '-';
            const createdBy = row.offer?.createdBy;
            const submitter = createdBy ? `${createdBy.firstName ?? ''} ${createdBy.lastName ?? ''}`.trim() : 'HR Team';

            return (
              <motion.div
                key={row.offerId}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.05 }}
                className="ia-card p-5"
              >
                <div className="flex items-start gap-4">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-navy-700 text-sm font-bold text-white">
                    {name.split(' ').map((n: string) => n[0]).join('').toUpperCase().slice(0, 2)}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="mb-0.5 flex items-center gap-2">
                      <span className="text-sm font-bold text-navy-800">{name}</span>
                      <span className="text-xs text-surface-400">·</span>
                      <span className="text-sm text-surface-600">{role}</span>
                    </div>
                    <div className="flex items-center gap-3 text-xs text-surface-400">
                      <span>Submitted by <span className="font-medium text-surface-600">{submitter}</span></span>
                      <span>·</span>
                      <span>{new Date(row.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</span>
                      {row.offer?.ctc && (
                        <>
                          <span>·</span>
                          <span className="font-medium text-green-600">Rs {Number(row.offer.ctc).toLocaleString('en-IN')}</span>
                        </>
                      )}
                    </div>
                    <div className="mt-1 font-mono text-xs text-surface-400">{row.offer?.referenceNumber}</div>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <Link
                      href={`/employer/offers/${row.offer?.id}/builder`}
                      className="flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-medium text-navy-600 transition-colors hover:bg-surface-100 hover:text-navy-800"
                    >
                      <FileText className="h-3.5 w-3.5" /> Review
                    </Link>
                    {row.canDecide && (
                      <>
                        <button
                          onClick={() => {
                            setDecideModal({ offerId: row.offer?.id, name, approved: false });
                            setComments('');
                          }}
                          className="flex items-center gap-1.5 rounded-lg bg-red-50 px-3 py-1.5 text-xs font-medium text-red-600 transition-colors hover:bg-red-100"
                        >
                          <XCircle className="h-3.5 w-3.5" /> Decline
                        </button>
                        <button
                          onClick={() => {
                            setDecideModal({ offerId: row.offer?.id, name, approved: true });
                            setComments('');
                          }}
                          className="flex items-center gap-1.5 rounded-lg bg-green-600 px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-green-700"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" /> Approve
                        </button>
                      </>
                    )}
                  </div>
                </div>
              </motion.div>
            );
          })}
        </div>
      )}

      <AnimatePresence>
        {decideModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl"
            >
              <h3 className="mb-1 text-base font-bold text-navy-900">
                {decideModal.approved ? 'Approve Offer' : 'Decline Offer'}
              </h3>
              <p className="mb-4 text-xs text-surface-500">Reviewing offer for <strong>{decideModal.name}</strong></p>
              <div className="mb-4">
                <label className="mb-1 block text-xs font-semibold text-surface-600">Comments (optional)</label>
                <textarea
                  rows={3}
                  className="w-full resize-none rounded-lg border border-surface-200 px-3 py-2 text-sm outline-none focus:ring-1 focus:ring-navy-400"
                  value={comments}
                  onChange={(e) => setComments(e.target.value)}
                  placeholder="Add any notes or conditions..."
                />
              </div>
              <div className="flex gap-3">
                <button onClick={() => setDecideModal(null)} className="flex-1 rounded-xl border border-surface-200 py-2 text-sm hover:bg-surface-50">Cancel</button>
                <button
                  onClick={() => decideMutation.mutate({ offerId: decideModal.offerId, approved: decideModal.approved })}
                  disabled={decideMutation.isPending}
                  className={`flex flex-1 items-center justify-center gap-2 rounded-xl py-2 text-sm font-medium transition-colors ${
                    decideModal.approved
                      ? 'bg-green-500 text-white hover:bg-green-600'
                      : 'bg-red-50 text-red-600 hover:bg-red-100'
                  }`}
                >
                  {decideMutation.isPending ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : decideModal.approved ? (
                    <CheckCircle2 className="h-4 w-4" />
                  ) : (
                    <XCircle className="h-4 w-4" />
                  )}
                  {decideModal.approved ? 'Approve & Send' : 'Decline'}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
