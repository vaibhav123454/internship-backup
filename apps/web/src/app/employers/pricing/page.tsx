import { Metadata } from 'next';
import { PublicLinkPage } from '@/components/layout/public-link-page';

export const metadata: Metadata = {
  title: 'Employer Pricing | Interviewaxis',
};

export default function EmployersPricingPage() {
  return (
    <PublicLinkPage
      badge="Employer Pricing"
      title="Explore Interviewaxis for growing hiring teams."
      description="Country-based employer pricing now supports Hungary founding pricing, full country phone codes, and Razorpay checkout from the employer registration flow."
      links={[
        { label: 'Get Started', href: '/employers/register', description: 'Register your employer account and choose a plan.' },
        { label: 'For Employers', href: '/employers', description: 'Return to the employer overview page.' },
        { label: 'Enterprise Solutions', href: '/employers/enterprise', description: 'Open the enterprise-focused page.' },
        { label: 'Contact', href: '/contact', description: 'Reach out for business and support conversations.' },
      ]}
      accentClassName="bg-navy-100 text-navy-700"
    />
  );
}
