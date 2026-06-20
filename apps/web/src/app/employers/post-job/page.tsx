import { Metadata } from 'next';
import { PublicLinkPage } from '@/components/layout/public-link-page';

export const metadata: Metadata = {
  title: 'Post a Job | Interviewaxis',
};

export default function EmployersPostJobPage() {
  return (
    <PublicLinkPage
      badge="Post a Job"
      title="Start hiring candidates from a single employer workspace."
      description="Interviewaxis gives employers one place to discover talent, publish roles, and manage the hiring flow."
      links={[
        { label: 'Register Employer Account', href: '/employers/register', description: 'Create your employer account to get started.' },
        { label: 'For Employers', href: '/employers', description: 'Return to the employer overview page.' },
        { label: 'Campus Drives', href: '/campus-drives', description: 'Explore the campus hiring experience.' },
        { label: 'Institutes Network', href: '/institutes', description: 'See how institutes connect with employers.' },
      ]}
      accentClassName="bg-navy-100 text-navy-700"
    />
  );
}
