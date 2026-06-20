import { Metadata } from 'next';
import { PublicLinkPage } from '@/components/layout/public-link-page';

export const metadata: Metadata = {
  title: 'Employer Branding | Interviewaxis',
};

export default function EmployersBrandingPage() {
  return (
    <PublicLinkPage
      badge="Employer Branding"
      title="Present your hiring brand clearly to students and early professionals."
      description="Use Interviewaxis to showcase opportunities, connect with institutes, and build a stronger candidate experience."
      links={[
        { label: 'For Employers', href: '/employers', description: 'Return to the employer overview page.' },
        { label: 'Campus Hiring', href: '/employers/campus', description: 'Learn more about campus hiring workflows.' },
        { label: 'Create Employer Account', href: '/employers/register', description: 'Start with a registration flow.' },
        { label: 'Blog', href: '/blog', description: 'Read platform insights and guidance.' },
      ]}
      accentClassName="bg-navy-100 text-navy-700"
    />
  );
}
