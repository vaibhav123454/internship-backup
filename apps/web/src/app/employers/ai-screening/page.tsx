import { Metadata } from 'next';
import { PublicLinkPage } from '@/components/layout/public-link-page';

export const metadata: Metadata = {
  title: 'AI Screening | Interviewaxis',
};

export default function EmployersAiScreeningPage() {
  return (
    <PublicLinkPage
      badge="AI Screening"
      title="Shortlist talent faster with structured hiring workflows."
      description="Interviewaxis supports employers with candidate discovery, screening workflows, and campus hiring coordination."
      links={[
        { label: 'Employer Overview', href: '/employers', description: 'Return to the employer landing page.' },
        { label: 'Browse Opportunities', href: '/opportunities', description: 'See the public opportunity experience.' },
        { label: 'Create Account', href: '/employers/register', description: 'Register as an employer to continue.' },
        { label: 'Institutes Network', href: '/institutes', description: 'Explore institute partnerships and campus reach.' },
      ]}
      accentClassName="bg-navy-100 text-navy-700"
    />
  );
}
