import Link from 'next/link';
import { PublicHeader } from '@/components/layout/public-header';
import { PublicFooter } from '@/components/layout/public-footer';

type PublicLinkPageProps = {
  badge: string;
  title: string;
  description: string;
  links: Array<{
    label: string;
    href: string;
    description: string;
  }>;
  accentClassName?: string;
};

export function PublicLinkPage({
  badge,
  title,
  description,
  links,
  accentClassName = 'bg-crimson-50 text-crimson-600',
}: PublicLinkPageProps) {
  return (
    <>
      <PublicHeader />
      <main className="min-h-screen bg-surface-50 pb-16 pt-24">
        <section className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl">
            <span className={`inline-flex items-center rounded-full px-3 py-1 text-sm font-semibold ${accentClassName}`}>
              {badge}
            </span>
            <h1 className="mt-4 text-4xl font-bold tracking-tight text-navy-800 sm:text-5xl">
              {title}
            </h1>
            <p className="mt-4 text-lg text-surface-600">
              {description}
            </p>
          </div>

          <div className="mt-10 grid gap-5 md:grid-cols-2">
            {links.map((item) => (
              item.href.startsWith('mailto:') || item.href.startsWith('tel:') ? (
                <a
                  key={item.href}
                  href={item.href}
                  className="rounded-2xl border border-surface-200 bg-white p-6 shadow-sm transition-all hover:-translate-y-0.5 hover:border-crimson-200 hover:shadow-md"
                >
                  <div className="text-lg font-semibold text-navy-800">{item.label}</div>
                  <p className="mt-2 text-sm leading-6 text-surface-600">{item.description}</p>
                </a>
              ) : (
                <Link
                  key={item.href}
                  href={item.href}
                  className="rounded-2xl border border-surface-200 bg-white p-6 shadow-sm transition-all hover:-translate-y-0.5 hover:border-crimson-200 hover:shadow-md"
                >
                  <div className="text-lg font-semibold text-navy-800">{item.label}</div>
                  <p className="mt-2 text-sm leading-6 text-surface-600">{item.description}</p>
                </Link>
              )
            ))}
          </div>
        </section>
      </main>
      <PublicFooter />
    </>
  );
}
