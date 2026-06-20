import { Metadata } from 'next';
import { PublicLinkPage } from '@/components/layout/public-link-page';

export const metadata: Metadata = {
  title: 'Skill Assessments | Interviewaxis',
};

export default function AssessmentsPage() {
  return (
    <PublicLinkPage
      badge="Skill Assessments"
      title="Showcase your skills and discover better-fit roles."
      description="Use Interviewaxis to explore opportunities where your skills, interests, and career goals align."
      links={[
        { label: 'Browse Internships', href: '/internships', description: 'Check internship roles that match your current skill level.' },
        { label: 'Browse Jobs', href: '/jobs', description: 'Explore entry-level roles from active employers.' },
        { label: 'All Opportunities', href: '/opportunities', description: 'Open the full public opportunities listing.' },
        { label: 'Create Account', href: '/auth/register', description: 'Sign up to continue as a candidate on the platform.' },
      ]}
    />
  );
}
