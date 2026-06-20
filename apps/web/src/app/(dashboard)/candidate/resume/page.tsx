'use client';

import { useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { Upload, FileText, Star, Trash2, Loader2, ExternalLink, Pencil, Copy, Link2, Send, Mail, MessageCircle } from 'lucide-react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '@/lib/api';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { useAuthStore } from '@/store/auth.store';

const APP_URL = process.env.NEXT_PUBLIC_APP_URL || 'https://internship.interviewaxis.com';

function buildResumePersonSlug(resumeName?: string | null) {
  const cleaned = String(resumeName ?? '')
    .trim()
    .replace(/\.[^/.]+$/, '')
    .replace(/\b(resume|cv|profile|updated|final|latest|new)\b/gi, ' ')
    .replace(/[_\-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  if (!cleaned) return '';

  const parts = cleaned
    .split(' ')
    .map((part) => part.replace(/[^a-z0-9]/gi, '').trim())
    .filter(Boolean);

  const firstName = String(parts[0] ?? '').toLowerCase();
  const lastInitial = String(parts[1] ?? '').charAt(0).toLowerCase();

  if (!firstName) return '';
  return lastInitial ? `${firstName}.${lastInitial}` : firstName;
}

function getShareLink(shareCode?: string | null, shareSlug?: string | null) {
  if (!shareCode) return '';
  const normalizedBaseUrl = APP_URL.replace(/\/$/, '');
  const normalizedSlug = String(shareSlug ?? '').trim();
  return normalizedSlug
    ? `${normalizedBaseUrl}/${normalizedSlug}/${shareCode}`
    : `${normalizedBaseUrl}/r/${shareCode}`;
}

function getResumeName(resume: any) {
  return resume?.title || resume?.name || 'Resume';
}

function isPrimaryResume(resume: any) {
  return Boolean(resume?.isDefault ?? resume?.isPrimary);
}

function getResumeFileUrl(resume: any) {
  return resume?.pdfUrl || resume?.url || '';
}

function useMyResumes() {
  return useQuery({
    queryKey: ['resumes'],
    queryFn: async () => {
      const profile = await apiClient.get('/users/me');
      return {
        resumes: (profile as any)?.data?.candidateProfile?.resumes ?? [],
      };
    },
    staleTime: 60 * 1000,
  });
}

function useUploadResume() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (formData: FormData) => apiClient.upload('/upload/resume', formData),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['resumes'] });
      qc.invalidateQueries({ queryKey: ['profile'] });
      qc.invalidateQueries({ queryKey: ['candidate-search-profile'] });
      qc.invalidateQueries({ queryKey: ['candidate-assessment-recommendations'] });
      qc.invalidateQueries({ queryKey: ['candidate-learning-recommendations'] });
      toast.success('Resume uploaded successfully');
    },
    onError: (err: any) => toast.error(err.response?.data?.message ?? 'Upload failed'),
  });
}

function useDeleteResume() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => apiClient.delete(`/upload/resume/${id}`),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['resumes'] });
      qc.invalidateQueries({ queryKey: ['profile'] });
      qc.invalidateQueries({ queryKey: ['candidate-search-profile'] });
      qc.invalidateQueries({ queryKey: ['candidate-assessment-recommendations'] });
      qc.invalidateQueries({ queryKey: ['candidate-learning-recommendations'] });
      toast.success('Resume deleted');
    },
    onError: (err: any) => toast.error(err.response?.data?.message ?? 'Delete failed'),
  });
}

function useSetPrimaryResume() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => apiClient.patch(`/upload/resume/${id}/primary`),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['resumes'] });
      qc.invalidateQueries({ queryKey: ['profile'] });
      qc.invalidateQueries({ queryKey: ['candidate-search-profile'] });
      qc.invalidateQueries({ queryKey: ['candidate-assessment-recommendations'] });
      qc.invalidateQueries({ queryKey: ['candidate-learning-recommendations'] });
      toast.success('Primary resume updated');
    },
    onError: (err: any) => toast.error(err.response?.data?.message ?? 'Failed'),
  });
}

export default function ResumePage() {
  const fileRef = useRef<HTMLInputElement>(null);
  const [dragOver, setDragOver] = useState(false);
  const accessToken = useAuthStore((state) => state.accessToken);
  const { data: resumeData, isLoading } = useMyResumes();
  const upload = useUploadResume();
  const deleteResume = useDeleteResume();
  const setPrimary = useSetPrimaryResume();
  const resumes = (resumeData as any)?.resumes ?? [];
  const atsResumeBuilderUrl = accessToken
    ? `https://interviewresume.interviewaxis.com/?ia_token=${encodeURIComponent(accessToken)}`
    : 'https://interviewresume.interviewaxis.com/';

  const handleFile = (file: File) => {
    if (!file) return;
    if (!file.name.endsWith('.pdf') && !file.name.endsWith('.doc') && !file.name.endsWith('.docx')) {
      toast.error('Only PDF and Word documents are accepted');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast.error('File size must be under 5 MB');
      return;
    }
    const fd = new FormData();
    fd.append('file', file);
    fd.append('name', file.name.replace(/\.[^/.]+$/, ''));
    upload.mutate(fd);
  };

  const copyShareLink = async (shareCode?: string | null, shareSlug?: string | null) => {
    const shareLink = getShareLink(shareCode, shareSlug);
    if (!shareLink) {
      toast.error('Share link is not available yet');
      return;
    }

    try {
      await navigator.clipboard.writeText(shareLink);
      toast.success('Share link copied');
    } catch {
      toast.error('Unable to copy link');
    }
  };

  return (
    <div className="max-w-2xl">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-navy-800">Resume</h1>
        <p className="text-surface-500 mt-1">Upload and manage your resumes. Your primary resume is shared with employers by default.</p>
      </div>

      {/* Visual builder banner */}
      <a
        href="https://builder.interviewaxis.com"
        target="_blank"
        rel="noopener noreferrer"
        className="flex items-center justify-between p-4 mb-6 rounded-2xl bg-gradient-to-r from-navy-700 to-navy-900 text-white hover:from-navy-600 hover:to-navy-800 transition-all group"
      >
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-white/10 flex items-center justify-center shrink-0">
            <Pencil className="w-5 h-5 text-white" />
          </div>
          <div>
            <div className="text-sm font-bold">Use the Visual Resume Builder</div>
            <div className="text-xs text-white/70 mt-0.5">Create a professional resume with templates, live preview and PDF export</div>
          </div>
        </div>
        <ExternalLink className="w-4 h-4 text-white/60 group-hover:text-white transition-colors shrink-0 ml-3" />
      </a>

      <a
        href={atsResumeBuilderUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="flex items-center justify-between p-4 mb-6 rounded-2xl border border-crimson-200 bg-crimson-50 text-navy-900 hover:border-crimson-300 hover:bg-crimson-100 transition-all group"
      >
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-crimson-500/10 flex items-center justify-center shrink-0">
            <FileText className="w-5 h-5 text-crimson-600" />
          </div>
          <div>
            <div className="text-sm font-bold">Use the ATS Resume Builder</div>
            <div className="text-xs text-surface-600 mt-0.5">Create an ATS-friendly resume optimized for screening and job applications</div>
          </div>
        </div>
        <ExternalLink className="w-4 h-4 text-surface-500 group-hover:text-crimson-600 transition-colors shrink-0 ml-3" />
      </a>

      {/* Upload area */}
      <div
        onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(e) => { e.preventDefault(); setDragOver(false); const f = e.dataTransfer.files[0]; if (f) handleFile(f); }}
        onClick={() => fileRef.current?.click()}
        className={cn(
          'border-2 border-dashed rounded-2xl p-10 text-center cursor-pointer transition-all mb-6',
          dragOver ? 'border-crimson-400 bg-crimson-50' : 'border-surface-200 hover:border-crimson-300 hover:bg-surface-50'
        )}
      >
        <input
          ref={fileRef}
          type="file"
          accept=".pdf,.doc,.docx"
          className="hidden"
          onChange={(e) => { const f = e.target.files?.[0]; if (f) handleFile(f); e.target.value = ''; }}
        />
        {upload.isPending ? (
          <div className="flex flex-col items-center gap-2">
            <Loader2 className="w-8 h-8 animate-spin text-crimson-500" />
            <p className="text-sm text-surface-500">Uploading...</p>
          </div>
        ) : (
          <>
            <Upload className="w-10 h-10 text-surface-300 mx-auto mb-3" />
            <p className="text-sm font-semibold text-navy-800">Drag &amp; drop your resume here</p>
            <p className="text-xs text-surface-400 mt-1">PDF or Word document, max 5 MB</p>
            <div className="mt-4 inline-block bg-crimson-500 text-white text-sm font-semibold px-5 py-2 rounded-lg">
              Browse File
            </div>
          </>
        )}
      </div>

      {/* Resume list */}
      {isLoading ? (
        <div className="space-y-3">
          {[1, 2].map((i) => (
            <div key={i} className="ia-card p-4 animate-pulse flex gap-3">
              <div className="w-10 h-10 bg-surface-100 rounded-lg" />
              <div className="flex-1">
                <div className="h-4 bg-surface-100 rounded w-1/2 mb-2" />
                <div className="h-3 bg-surface-100 rounded w-1/4" />
              </div>
            </div>
          ))}
        </div>
      ) : !resumes || (resumes as any[]).length === 0 ? (
        <div className="text-center text-surface-400 text-sm py-8">
          No resumes uploaded yet. Upload your first resume above.
        </div>
      ) : (
        <div className="space-y-3">
          {(resumes as any[]).map((resume: any, i: number) => (
            (() => {
              const shareSlug = buildResumePersonSlug(getResumeName(resume));
              return (
            <motion.div
              key={resume.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.05 }}
              className="ia-card p-4 flex items-center gap-4"
            >
              <div className="w-10 h-10 rounded-lg bg-red-50 flex items-center justify-center shrink-0">
                <FileText className="w-5 h-5 text-red-500" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-semibold text-navy-800 truncate">{getResumeName(resume)}</span>
                  {isPrimaryResume(resume) && (
                    <span className="inline-flex items-center gap-1 text-xs font-medium bg-amber-50 text-amber-700 px-2 py-0.5 rounded-full">
                      <Star className="w-3 h-3" /> Primary
                    </span>
                  )}
                </div>
                <div className="text-xs text-surface-400 mt-0.5">
                  Uploaded {new Date(resume.createdAt).toLocaleDateString('en-IN')}
                  {resume.fileSize && <span className="ml-2">&middot; {Math.round(resume.fileSize / 1024)} KB</span>}
                </div>
                {resume.shareCode && (
                  <div className="mt-3">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <button
                        onClick={() => copyShareLink(resume.shareCode, shareSlug)}
                        className="inline-flex items-center gap-1.5 rounded-full border border-surface-200 px-3 py-1.5 font-medium text-surface-600 transition-colors hover:border-crimson-300 hover:text-crimson-600"
                        type="button"
                      >
                        <Copy className="w-3.5 h-3.5" />
                        Copy Link
                      </button>
                      <a
                        href={`https://wa.me/?text=${encodeURIComponent(`${getResumeName(resume)} - ${getShareLink(resume.shareCode, shareSlug)}`)}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-full border border-surface-200 px-3 py-1.5 font-medium text-surface-600 transition-colors hover:border-green-300 hover:text-green-600"
                      >
                        <MessageCircle className="w-3.5 h-3.5" />
                        WhatsApp
                      </a>
                      <a
                        href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(getShareLink(resume.shareCode, shareSlug))}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-full border border-surface-200 px-3 py-1.5 font-medium text-surface-600 transition-colors hover:border-blue-300 hover:text-blue-600"
                      >
                        <Link2 className="w-3.5 h-3.5" />
                        LinkedIn
                      </a>
                      <a
                        href={`https://t.me/share/url?url=${encodeURIComponent(getShareLink(resume.shareCode, shareSlug))}&text=${encodeURIComponent(getResumeName(resume))}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-full border border-surface-200 px-3 py-1.5 font-medium text-surface-600 transition-colors hover:border-sky-300 hover:text-sky-600"
                      >
                        <Send className="w-3.5 h-3.5" />
                        Telegram
                      </a>
                      <a
                        href={`mailto:?subject=${encodeURIComponent(`${getResumeName(resume)} resume`)}&body=${encodeURIComponent(getShareLink(resume.shareCode, shareSlug))}`}
                        className="inline-flex items-center gap-1.5 rounded-full border border-surface-200 px-3 py-1.5 font-medium text-surface-600 transition-colors hover:border-amber-300 hover:text-amber-700"
                      >
                        <Mail className="w-3.5 h-3.5" />
                        Email
                      </a>
                    </div>
                    <div className="mt-2 text-[11px] text-surface-400 break-all">
                      Share URL: {getShareLink(resume.shareCode, shareSlug)}
                    </div>
                  </div>
                )}
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {getResumeFileUrl(resume) && (
                  <a href={getResumeFileUrl(resume)} target="_blank" rel="noopener noreferrer" className="text-xs font-medium text-crimson-500 hover:underline">
                    View
                  </a>
                )}
                {!isPrimaryResume(resume) && (
                  <button
                    onClick={() => setPrimary.mutate(resume.id)}
                    disabled={setPrimary.isPending}
                    className="text-xs font-medium text-surface-500 hover:text-amber-600 transition-colors"
                    title="Set as primary"
                  >
                    <Star className="w-4 h-4" />
                  </button>
                )}
                <button
                  onClick={() => deleteResume.mutate(resume.id)}
                  disabled={deleteResume.isPending}
                  className="text-surface-300 hover:text-red-500 transition-colors"
                  title="Delete resume"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </motion.div>
              );
            })()
          ))}
        </div>
      )}
    </div>
  );
}
