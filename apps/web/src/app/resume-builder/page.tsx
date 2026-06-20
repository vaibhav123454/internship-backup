import { Metadata } from 'next';
import { PublicLinkPage } from '@/components/layout/public-link-page';

export const metadata: Metadata = {
  title: 'Resume Builder | Interviewaxis',
};

export default function ResumeBuilderPage() {
  return (
    <PublicLinkPage
      badge="Resume Builder"
      title="Create a stronger resume for internships and jobs."
      description="Build a candidate profile, discover live roles, and move toward an ATS-ready resume workflow with Interviewaxis."
      links={[
        { label: 'Get Started', href: '/auth/register', description: 'Create your free account to start building your profile.' },
        { label: 'Browse Internships', href: '/internships', description: 'See active internships you can apply to right away.' },
        { label: 'Browse Jobs', href: '/jobs', description: 'Explore fresher and entry-level openings.' },
        { label: 'For Candidates', href: '/candidates', description: 'Go back to the main candidate resources page.' },
      ]}
    />
  );
}
