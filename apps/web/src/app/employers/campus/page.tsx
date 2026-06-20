import { Metadata } from 'next';
import { PublicLinkPage } from '@/components/layout/public-link-page';

export const metadata: Metadata = {
  title: 'Campus Hiring | Interviewaxis',
};

export default function EmployersCampusPage() {
  return (
    <PublicLinkPage
      badge="Campus Hiring"
      title="Reach colleges and students through a cleaner campus hiring flow."
      description="Interviewaxis helps employers connect with institutes, manage campus drives, and discover early talent."
      links={[
        { label: 'Explore Campus Drives', href: '/campus-drives', description: 'Open the public campus drives page.' },
        { label: 'For Employers', href: '/employers', description: 'Return to the employer overview page.' },
        { label: 'Institutes', href: '/institutes', description: 'See the institute-side experience.' },
        { label: 'Create Employer Account', href: '/employers/register', description: 'Register to continue as an employer.' },
      ]}
      accentClassName="bg-navy-100 text-navy-700"
    />
  );
}
