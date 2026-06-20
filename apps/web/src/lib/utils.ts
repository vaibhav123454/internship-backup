import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { formatDistance, format, parseISO } from 'date-fns';

const INTERVIEW_TIME_ZONE = 'Asia/Kolkata';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatCurrency(amount: number, currency = 'INR', period?: string): string {
  const formatted = new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency,
    maximumFractionDigits: 0,
  }).format(amount);

  if (period) return `${formatted}/${period}`;
  return formatted;
}

export function formatLPA(amount: number): string {
  if (amount >= 100000) {
    return `₹${(amount / 100000).toFixed(1)}L`;
  }
  if (amount >= 1000) {
    return `₹${(amount / 1000).toFixed(0)}K`;
  }
  return `₹${amount}`;
}

export function formatSalaryRange(min?: number, max?: number, currency = 'INR'): string {
  if (!min && !max) return 'Not disclosed';
  if (min && max) return `${formatLPA(min)} – ${formatLPA(max)}`;
  if (min) return `From ${formatLPA(min)}`;
  return `Up to ${formatLPA(max!)}`;
}

export function timeAgo(date: string | Date): string {
  const d = typeof date === 'string' ? parseISO(date) : date;
  return formatDistance(d, new Date(), { addSuffix: true });
}

export function formatDate(date: string | Date, fmt = 'dd MMM yyyy'): string {
  const d = typeof date === 'string' ? parseISO(date) : date;
  return format(d, fmt);
}

export function parseLocalDateTimeToIso(value: string): string {
  if (!value) return value;
  const localDate = new Date(value);
  return Number.isNaN(localDate.getTime()) ? value : localDate.toISOString();
}

export function formatInterviewDate(date: string | Date): string {
  const value = typeof date === 'string' ? new Date(date) : date;
  if (Number.isNaN(value.getTime())) return '-';

  return value.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: INTERVIEW_TIME_ZONE,
  });
}

export function formatInterviewTime(date: string | Date): string {
  const value = typeof date === 'string' ? new Date(date) : date;
  if (Number.isNaN(value.getTime())) return '-';

  return value.toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
    timeZone: INTERVIEW_TIME_ZONE,
  });
}

export function getInitials(name: string): string {
  return name
    .split(' ')
    .map((n) => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);
}

export function truncate(str: string, length: number): string {
  if (str.length <= length) return str;
  return `${str.slice(0, length)}...`;
}

export function slugify(str: string): string {
  return str
    .toLowerCase()
    .replace(/[^\w\s-]/g, '')
    .replace(/[\s_-]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function pluralize(count: number, singular: string, plural?: string): string {
  return count === 1 ? singular : (plural || `${singular}s`);
}

export function formatNumber(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}K`;
  return n.toString();
}

export function sanitizeSearchInput(value: string): string {
  return value.replace(/,/g, ' ').replace(/\s+/g, ' ').trimStart();
}

export function normalizeSearchText(value: string): string {
  return sanitizeSearchInput(value)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function compactSearchText(value: string): string {
  return normalizeSearchText(value).replace(/\s+/g, '');
}

export function matchesSearchText(source: string, query: string): boolean {
  const normalizedQuery = normalizeSearchText(query);
  if (!normalizedQuery) return true;

  const normalizedSource = normalizeSearchText(source);
  if (normalizedSource.includes(normalizedQuery)) return true;

  const compactQuery = compactSearchText(query);
  const compactSource = compactSearchText(source);
  return !!compactQuery && compactSource.includes(compactQuery);
}

export const WORK_MODE_LABELS: Record<string, string> = {
  REMOTE: 'Remote',
  HYBRID: 'Hybrid',
  ONSITE: 'On-site',
};

export const OPPORTUNITY_TYPE_LABELS: Record<string, string> = {
  INTERNSHIP: 'Internship',
  FRESHER_JOB: 'Fresher Job',
  FULL_TIME: 'Full-time',
  PART_TIME: 'Part-time',
  CONTRACT: 'Contract',
  FREELANCE: 'Freelance',
  CAMPUS_DRIVE: 'Campus Drive',
};

export const APPLICATION_STATUS_COLORS: Record<string, string> = {
  APPLIED: 'bg-blue-50 text-blue-700',
  UNDER_REVIEW: 'bg-sky-50 text-sky-700',
  SHORTLISTED: 'bg-purple-50 text-purple-700',
  ASSESSMENT_PENDING: 'bg-orange-50 text-orange-700',
  ASSESSMENT_COMPLETED: 'bg-teal-50 text-teal-700',
  INTERVIEW_SCHEDULED: 'bg-amber-50 text-amber-700',
  INTERVIEW_COMPLETED: 'bg-indigo-50 text-indigo-700',
  OFFER_PENDING: 'bg-lime-50 text-lime-700',
  OFFER_EXTENDED: 'bg-green-50 text-green-700',
  OFFER_ACCEPTED: 'bg-emerald-50 text-emerald-700',
  HIRED: 'bg-emerald-50 text-emerald-700',
  REJECTED: 'bg-red-50 text-red-700',
  WITHDRAWN: 'bg-gray-50 text-gray-600',
};
