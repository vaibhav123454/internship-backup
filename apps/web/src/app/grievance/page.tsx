import { Metadata } from 'next';
import { PublicLinkPage } from '@/components/layout/public-link-page';

export const metadata: Metadata = {
  title: 'Grievance | Interviewaxis',
};

export default function GrievancePage() {
  return (
    <PublicLinkPage
      badge="Grievance"
      title="Use the support and contact paths for grievance-related communication."
      description="Interviewaxis provides this page as a stable footer destination so visitors can navigate without hitting missing routes."
      links={[
        { label: 'Contact', href: '/contact', description: 'Go to the contact page.' },
        { label: 'Help Center', href: '/help', description: 'Open the help center page.' },
        { label: 'Privacy Policy', href: '/privacy', description: 'Review platform privacy information.' },
        { label: 'Terms of Service', href: '/terms', description: 'Review platform terms.' },
      ]}
      accentClassName="bg-slate-100 text-slate-700"
    />
  );
}
