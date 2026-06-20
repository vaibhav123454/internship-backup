import { Metadata } from 'next';
import { PublicLinkPage } from '@/components/layout/public-link-page';

export const metadata: Metadata = {
  title: 'Institute Partner Program | Interviewaxis',
};

export default function InstitutesPartnerPage() {
  return (
    <PublicLinkPage
      badge="Partner Program"
      title="Build stronger employer and institute collaborations."
      description="Interviewaxis helps institutes create better pathways between students, recruiters, and placement teams."
      links={[
        { label: 'Institute Overview', href: '/institutes', description: 'Return to the institutes page.' },
        { label: 'Register Institute', href: '/institutes/register', description: 'Start the onboarding flow.' },
        { label: 'Campus Drives', href: '/institutes/drives', description: 'See how drives are organized.' },
        { label: 'Contact', href: '/contact', description: 'Reach out to discuss partnerships.' },
      ]}
      accentClassName="bg-emerald-100 text-emerald-700"
    />
  );
}
