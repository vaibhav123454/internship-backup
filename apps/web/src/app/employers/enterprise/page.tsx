import { Metadata } from 'next';
import { PublicLinkPage } from '@/components/layout/public-link-page';

export const metadata: Metadata = {
  title: 'Enterprise Solutions | Interviewaxis',
};

export default function EmployersEnterprisePage() {
  return (
    <PublicLinkPage
      badge="Enterprise Solutions"
      title="Scale candidate sourcing and campus hiring with one platform."
      description="Interviewaxis supports employers that want better hiring coordination across opportunities, institutes, and early-talent pipelines."
      links={[
        { label: 'For Employers', href: '/employers', description: 'Return to the employer overview page.' },
        { label: 'Campus Hiring', href: '/employers/campus', description: 'See the campus hiring journey.' },
        { label: 'Employer Pricing', href: '/employers/pricing', description: 'Open the pricing-focused page.' },
        { label: 'Contact', href: '/contact', description: 'Reach out to continue the conversation.' },
      ]}
      accentClassName="bg-navy-100 text-navy-700"
    />
  );
}
