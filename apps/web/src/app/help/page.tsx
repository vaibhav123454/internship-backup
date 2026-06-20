import { Metadata } from 'next';
import { PublicLinkPage } from '@/components/layout/public-link-page';

export const metadata: Metadata = {
  title: 'Help Center | Interviewaxis',
};

export default function HelpPage() {
  return (
    <PublicLinkPage
      badge="Help Center"
      title="Find the right next step on Interviewaxis."
      description="If you need help, these pages are the best starting points depending on whether you are a candidate, employer, or institute."
      links={[
        { label: 'For Candidates', href: '/candidates', description: 'Open the candidate resources page.' },
        { label: 'For Employers', href: '/employers', description: 'Open the employer resources page.' },
        { label: 'For Institutes', href: '/institutes', description: 'Open the institutes resources page.' },
        { label: 'Contact', href: '/contact', description: 'Reach out through the contact page.' },
      ]}
      accentClassName="bg-sky-100 text-sky-700"
    />
  );
}
