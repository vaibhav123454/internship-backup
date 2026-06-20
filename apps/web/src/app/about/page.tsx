import { Metadata } from 'next';
import { PublicLinkPage } from '@/components/layout/public-link-page';

export const metadata: Metadata = {
  title: 'About Us | Interviewaxis',
};

export default function AboutPage() {
  return (
    <PublicLinkPage
      badge="About Us"
      title="Interviewaxis connects candidates, employers, and institutes."
      description="We are building a platform focused on internships, early talent hiring, and campus placement workflows."
      links={[
        { label: 'Home', href: '/', description: 'Return to the main landing page.' },
        { label: 'For Candidates', href: '/candidates', description: 'Explore the candidate journey.' },
        { label: 'For Employers', href: '/employers', description: 'Explore the employer journey.' },
        { label: 'For Institutes', href: '/institutes', description: 'Explore the institute journey.' },
      ]}
      accentClassName="bg-sky-100 text-sky-700"
    />
  );
}
