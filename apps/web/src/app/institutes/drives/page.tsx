import { Metadata } from 'next';
import { PublicLinkPage } from '@/components/layout/public-link-page';

export const metadata: Metadata = {
  title: 'Institute Campus Drives | Interviewaxis',
};

export default function InstitutesDrivesPage() {
  return (
    <PublicLinkPage
      badge="Campus Drives"
      title="Coordinate institute-led campus drives more smoothly."
      description="Interviewaxis supports institute teams with drive planning, student coordination, and employer visibility."
      links={[
        { label: 'Public Campus Drives', href: '/campus-drives', description: 'Open the public campus drives page.' },
        { label: 'Institute Overview', href: '/institutes', description: 'Return to the institutes overview page.' },
        { label: 'Register Institute', href: '/institutes/register', description: 'Start the registration flow.' },
        { label: 'Partner Program', href: '/institutes/partner', description: 'Explore institute partnerships.' },
      ]}
      accentClassName="bg-emerald-100 text-emerald-700"
    />
  );
}
