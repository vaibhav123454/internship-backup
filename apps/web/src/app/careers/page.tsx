import { Metadata } from 'next';
import { PublicLinkPage } from '@/components/layout/public-link-page';

export const metadata: Metadata = {
  title: 'Careers | Interviewaxis',
};

export default function CareersPage() {
  return (
    <PublicLinkPage
      badge="Careers"
      title="Explore opportunities and grow with Interviewaxis."
      description="If you are looking for career opportunities, start with our public job and internship listings."
      links={[
        { label: 'Browse Jobs', href: '/jobs', description: 'Open active job listings.' },
        { label: 'Browse Internships', href: '/internships', description: 'Open internship opportunities.' },
        { label: 'All Opportunities', href: '/opportunities', description: 'View everything in one place.' },
        { label: 'Contact', href: '/contact', description: 'Reach out for more information.' },
      ]}
      accentClassName="bg-sky-100 text-sky-700"
    />
  );
}
