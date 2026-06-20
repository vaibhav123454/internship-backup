import { Metadata } from 'next';
import { PublicLinkPage } from '@/components/layout/public-link-page';

export const metadata: Metadata = {
  title: 'Mock Interviews | Interviewaxis',
};

export default function MockInterviewsPage() {
  return (
    <PublicLinkPage
      badge="Mock Interviews"
      title="Prepare better with guided interview practice."
      description="Interviewaxis helps candidates discover opportunities and get ready for real hiring conversations."
      links={[
        { label: 'Find Opportunities', href: '/opportunities', description: 'Browse all live public opportunities.' },
        { label: 'Browse Jobs', href: '/jobs', description: 'Practice with real job openings in mind.' },
        { label: 'Campus Drives', href: '/campus-drives', description: 'See upcoming campus hiring opportunities.' },
        { label: 'Create Account', href: '/auth/register', description: 'Join Interviewaxis to continue your preparation journey.' },
      ]}
    />
  );
}
