import { Metadata } from 'next';
import { PublicLinkPage } from '@/components/layout/public-link-page';

export const metadata: Metadata = {
  title: 'Student Management | Interviewaxis',
};

export default function InstitutesStudentsPage() {
  return (
    <PublicLinkPage
      badge="Student Management"
      title="Manage student placement activity from one place."
      description="Interviewaxis gives institutes a better way to organize student data, placement activity, and employer coordination."
      links={[
        { label: 'Institute Overview', href: '/institutes', description: 'Return to the institutes landing page.' },
        { label: 'Register Institute', href: '/institutes/register', description: 'Create your institute account.' },
        { label: 'Placement Reports', href: '/institutes/reports', description: 'Open the placement reports page.' },
        { label: 'Campus Drives', href: '/institutes/drives', description: 'See the campus drive workflow page.' },
      ]}
      accentClassName="bg-emerald-100 text-emerald-700"
    />
  );
}
