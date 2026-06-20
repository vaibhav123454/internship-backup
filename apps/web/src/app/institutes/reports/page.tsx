import { Metadata } from 'next';
import { PublicLinkPage } from '@/components/layout/public-link-page';

export const metadata: Metadata = {
  title: 'Placement Reports | Interviewaxis',
};

export default function InstitutesReportsPage() {
  return (
    <PublicLinkPage
      badge="Placement Reports"
      title="Track outcomes and placement activity with better visibility."
      description="Interviewaxis helps institutes organize reports, student movement, and employer engagement in one place."
      links={[
        { label: 'Institute Overview', href: '/institutes', description: 'Return to the institutes overview page.' },
        { label: 'Register Institute', href: '/institutes/register', description: 'Create an institute account.' },
        { label: 'Student Management', href: '/institutes/students', description: 'Open the student management page.' },
        { label: 'Campus Drives', href: '/institutes/drives', description: 'View campus drive workflows.' },
      ]}
      accentClassName="bg-emerald-100 text-emerald-700"
    />
  );
}
