import { Metadata } from 'next';
import { PublicLinkPage } from '@/components/layout/public-link-page';

export const metadata: Metadata = {
  title: 'Institute Pricing | Interviewaxis',
};

export default function InstitutesPricingPage() {
  return (
    <PublicLinkPage
      badge="Institute Pricing"
      title="Explore Interviewaxis for institute placement teams."
      description="Pricing and rollout usually depend on institute size, student volume, and placement goals."
      links={[
        { label: 'Institute Overview', href: '/institutes', description: 'Return to the institutes overview page.' },
        { label: 'Register Institute', href: '/institutes/register', description: 'Start with institute registration.' },
        { label: 'Partner Program', href: '/institutes/partner', description: 'Learn more about partnerships.' },
        { label: 'Contact', href: '/contact', description: 'Reach out for further details.' },
      ]}
      accentClassName="bg-emerald-100 text-emerald-700"
    />
  );
}
