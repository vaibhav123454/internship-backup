import { Metadata } from 'next';
import { PublicLinkPage } from '@/components/layout/public-link-page';

export const metadata: Metadata = {
  title: 'Press | Interviewaxis',
};

export default function PressPage() {
  return (
    <PublicLinkPage
      badge="Press"
      title="Read platform updates and public-facing resources."
      description="Use these pages to learn more about Interviewaxis, current opportunities, and hiring workflows."
      links={[
        { label: 'Blog', href: '/blog', description: 'Open the Interviewaxis blog page.' },
        { label: 'About Us', href: '/about', description: 'Read about the platform mission.' },
        { label: 'For Employers', href: '/employers', description: 'Explore the employer-facing experience.' },
        { label: 'For Institutes', href: '/institutes', description: 'Explore the institute-facing experience.' },
      ]}
      accentClassName="bg-sky-100 text-sky-700"
    />
  );
}
