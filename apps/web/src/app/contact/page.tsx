import { Metadata } from 'next';
import { PublicLinkPage } from '@/components/layout/public-link-page';

export const metadata: Metadata = {
  title: 'Contact | Interviewaxis',
};

export default function ContactPage() {
  return (
    <PublicLinkPage
      badge="Contact"
      title="Get in touch with Interviewaxis."
      description="Reach out for platform queries, employer conversations, or institute onboarding discussions."
      links={[
        { label: 'Email Us', href: 'mailto:info@interviewaxis.com', description: 'Write to info@interviewaxis.com directly.' },
        { label: 'Call Us', href: 'tel:+917745861997', description: 'Use the listed support number.' },
        { label: 'About Us', href: '/about', description: 'Learn more about the platform.' },
        { label: 'Home', href: '/', description: 'Return to the landing page.' },
      ]}
      accentClassName="bg-sky-100 text-sky-700"
    />
  );
}
