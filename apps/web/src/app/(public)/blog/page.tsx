import Link from 'next/link';
import { Metadata } from 'next';
import { PublicHeader } from '@/components/layout/public-header';
import { PublicFooter } from '@/components/layout/public-footer';

const featuredReads = [
  {
    title: 'How to choose the right internship faster',
    href: '/internships',
    category: 'Candidates',
  },
  {
    title: 'What makes a strong campus drive experience',
    href: '/campus-drives',
    category: 'Campus Hiring',
  },
  {
    title: 'How institutes and employers collaborate better',
    href: '/institutes',
    category: 'Institutes',
  },
];

export const metadata: Metadata = {
  title: 'Blog | Interviewaxis',
};

export default function BlogPage() {
  return (
    <>
      <PublicHeader />
      <main className="min-h-screen bg-surface-50 pt-24 pb-16">
        <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl">
            <span className="inline-flex items-center rounded-full bg-amber-100 px-3 py-1 text-sm font-semibold text-amber-700">
              Blog
            </span>
            <h1 className="mt-4 text-4xl font-bold tracking-tight text-navy-800 sm:text-5xl">
              Insights for candidates, employers, and institutes.
            </h1>
            <p className="mt-4 text-lg text-surface-600">
              We are building out the Interviewaxis blog. Until then, these pages are the best starting points for visitors.
            </p>
          </div>

          <div className="mt-10 grid gap-5 md:grid-cols-3">
            {featuredReads.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="rounded-2xl border border-surface-200 bg-white p-6 shadow-sm transition-all hover:-translate-y-0.5 hover:border-amber-200 hover:shadow-md"
              >
                <div className="text-sm font-semibold text-amber-700">{item.category}</div>
                <div className="mt-3 text-lg font-semibold text-navy-800">{item.title}</div>
                <p className="mt-2 text-sm text-surface-600">Open this page</p>
              </Link>
            ))}
          </div>
        </section>
      </main>
      <PublicFooter />
    </>
  );
}
