import { redirect } from 'next/navigation';

export default function InternshipsPage({
  searchParams,
}: {
  searchParams: { q?: string; location?: string; workMode?: string };
}) {
  const params = new URLSearchParams();
  params.set('type', 'INTERNSHIP');
  if (searchParams.q) params.set('q', searchParams.q);
  if (searchParams.location) params.set('location', searchParams.location);
  if (searchParams.workMode) params.set('workMode', searchParams.workMode);
  redirect(`/opportunities?${params.toString()}`);
}
