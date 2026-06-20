import { Metadata } from 'next';
import { PublicHeader } from '@/components/layout/public-header';
import { HeroSection } from '@/components/features/home/hero-section';
import { TrustBarSection } from '@/components/features/home/trust-bar';
import { HowItWorksSection } from '@/components/features/home/how-it-works';
import { FeaturedOpportunities } from '@/components/features/home/featured-opportunities';
import { EmployerSection } from '@/components/features/home/employer-section';
import { InstituteSection } from '@/components/features/home/institute-section';
import { StatsSection } from '@/components/features/home/stats-section';
import { TestimonialsSection } from '@/components/features/home/testimonials';
import { CtaSection } from '@/components/features/home/cta-section';
import { PublicFooter } from '@/components/layout/public-footer';

export const metadata: Metadata = {
  title: 'Interviewaxis — Find Internships, Jobs & Campus Drives',
};

export default function HomePage() {
  return (
    <>
      <PublicHeader />
      <main>
        <HeroSection />
        <TrustBarSection />
        <FeaturedOpportunities />
        <HowItWorksSection />
        <StatsSection />
        <EmployerSection />
        <InstituteSection />
        <TestimonialsSection />
        <CtaSection />
      </main>
      <PublicFooter />
    </>
  );
}
