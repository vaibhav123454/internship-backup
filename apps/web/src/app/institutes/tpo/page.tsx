import { Metadata } from 'next';
import { PublicLinkPage } from '@/components/layout/public-link-page';

export const metadata: Metadata = {
  title: 'TPO Dashboard | Interviewaxis',
};

export default function InstitutesTpoPage() {
  return (
    <PublicLinkPage
      badge="TPO Dashboard"
      title="Support placements with a more organized institute workflow."
      description="Interviewaxis helps institutes manage students, coordinate campus drives, and connect with employers more effectively."
      links={[
        { label: 'Institute Overview', href: '/institutes', description: 'Return to the main institutes page.' },
        { label: 'Register Institute', href: '/institutes/register', description: 'Start the institute registration flow.' },
        { label: 'Campus Drives', href: '/campus-drives', description: 'View public campus drive activity.' },
        { label: 'Student Management', href: '/institutes/students', description: 'Open the student management page.' },
      ]}
      accentClassName="bg-emerald-100 text-emerald-700"
    />
  );
}
