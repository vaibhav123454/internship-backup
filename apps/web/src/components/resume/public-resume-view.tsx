'use client';

import { useQuery } from '@tanstack/react-query';
import { useParams } from 'next/navigation';
import { apiClient } from '@/lib/api';

export function PublicResumeView() {
  const params = useParams();
  const code = String(params?.code ?? '').trim().toUpperCase();

  const { data, isLoading, isError } = useQuery({
    queryKey: ['public-resume', code],
    queryFn: () => apiClient.get(`/upload/resume/share/${code}`),
    enabled: !!code,
    retry: 1,
  });

  const resume = (data as any)?.data ?? null;
  const resumeUrl = String(resume?.fileUrl ?? resume?.pdfUrl ?? '');
  const fileType = String(resume?.fileType ?? '').toLowerCase();
  const isPdf = fileType === 'pdf' || resumeUrl.toLowerCase().includes('.pdf');
  const isWordDocument =
    fileType === 'doc' ||
    fileType === 'docx' ||
    resumeUrl.toLowerCase().includes('.doc') ||
    resumeUrl.toLowerCase().includes('.docx');
  const previewUrl = isWordDocument
    ? `https://view.officeapps.live.com/op/embed.aspx?src=${encodeURIComponent(resumeUrl)}`
    : resumeUrl;

  if (isLoading) {
    return (
      <main className="min-h-screen bg-white">
        <div className="flex min-h-screen items-center justify-center text-sm text-surface-500">
          Loading resume...
        </div>
      </main>
    );
  }

  if (isError || !resumeUrl) {
    return (
      <main className="min-h-screen bg-white">
        <div className="flex min-h-screen items-center justify-center text-sm text-surface-500">
          Resume not available.
        </div>
      </main>
    );
  }

  if (!isPdf && !isWordDocument) {
    return (
      <main className="min-h-screen bg-white">
        <iframe
          src={resumeUrl}
          title="Shared resume"
          className="h-screen w-full border-0"
        />
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-white">
      <iframe
        src={previewUrl}
        title="Shared resume"
        className="h-screen w-full border-0"
      />
    </main>
  );
}
