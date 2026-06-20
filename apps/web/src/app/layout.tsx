import type { Metadata, Viewport } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';
import { Providers } from '@/components/providers';

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
  display: 'swap',
});

export const metadata: Metadata = {
  title: {
    default: 'Interview Axis - Enterprise Talent & Career Platform',
    template: '%s | Interview Axis',
  },
  description:
    'Interview Axis connects top talent with leading companies and institutes. Find internships, fresher jobs, and campus drives. The most trusted talent platform for students, employers, and universities.',
  keywords: [
    'internship',
    'jobs',
    'freshers',
    'campus placement',
    'internship platform',
    'job portal',
    'campus recruitment',
    'student jobs',
    'employer hiring',
    'TPO platform',
    'placement cell',
    'early talent',
    'Interview Axis',
  ],
  authors: [{ name: 'Interview Axis', url: 'https://interviewaxis.com' }],
  creator: 'Interview Axis',
  publisher: 'Interview Axis',
  metadataBase: new URL(process.env.NEXT_PUBLIC_APP_URL || 'https://interviewaxis.com'),
  openGraph: {
    type: 'website',
    locale: 'en_IN',
    url: 'https://interviewaxis.com',
    title: 'Interview Axis - Enterprise Talent Platform',
    description: 'Find internships, jobs & campus drives. Trusted by 10,000+ companies and 500+ institutes.',
    siteName: 'Interview Axis',
    images: [{ url: '/og-image.png', width: 1200, height: 630, alt: 'Interview Axis' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Interview Axis - Enterprise Talent Platform',
    description: 'Find internships, jobs & campus drives.',
    images: ['/og-image.png'],
    creator: '@interviewaxis',
  },
  icons: {
    icon: '/ia-logo.png',
    shortcut: '/ia-logo.png',
    apple: '/ia-logo.png',
  },
  robots: { index: true, follow: true },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#0D1B2A' },
    { media: '(prefers-color-scheme: dark)', color: '#060D14' },
  ],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={inter.variable} suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
      </head>
      <body className="font-sans antialiased">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
