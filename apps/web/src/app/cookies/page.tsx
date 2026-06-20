import { Metadata } from 'next';
import { PublicLinkPage } from '@/components/layout/public-link-page';

export const metadata: Metadata = {
  title: 'Cookie Policy | Interviewaxis',
};

export default function CookiesPage() {
  return (
    <PublicLinkPage
      badge="Cookie Policy"
      title="Review how Interviewaxis presents policy and support information."
      description="This page gives visitors a stable destination from the footer while the broader policy center continues to evolve."
      links={[
        { label: 'Privacy Policy', href: '/privacy', description: 'Read the privacy policy page.' },
        { label: 'Terms of Service', href: '/terms', description: 'Read the terms page.' },
        { label: 'Help Center', href: '/help', description: 'Open the help center page.' },
        { label: 'Contact', href: '/contact', description: 'Reach out if you need assistance.' },
      ]}
      accentClassName="bg-slate-100 text-slate-700"
    />
  );
}
