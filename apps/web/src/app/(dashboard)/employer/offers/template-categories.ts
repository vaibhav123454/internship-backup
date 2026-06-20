export const OFFER_TEMPLATE_CATEGORIES = [
  'STANDARD',
  'INTERNSHIP',
  'CONTRACT',
  'REMOTE',
  'EXECUTIVE',
  'CAMPUS',
  'HYBRID',
] as const;

export type OfferTemplateCategory = typeof OFFER_TEMPLATE_CATEGORIES[number];

export const OFFER_TEMPLATE_CATEGORY_CONFIG: Record<
  OfferTemplateCategory,
  { label: string; color: string; bg: string }
> = {
  STANDARD: { label: 'Standard', color: 'text-blue-700', bg: 'bg-blue-50' },
  INTERNSHIP: { label: 'Internship', color: 'text-purple-700', bg: 'bg-purple-50' },
  CONTRACT: { label: 'Contract', color: 'text-amber-700', bg: 'bg-amber-50' },
  REMOTE: { label: 'Remote', color: 'text-teal-700', bg: 'bg-teal-50' },
  EXECUTIVE: { label: 'Executive', color: 'text-navy-700', bg: 'bg-navy-50' },
  CAMPUS: { label: 'Campus', color: 'text-green-700', bg: 'bg-green-50' },
  HYBRID: { label: 'Hybrid', color: 'text-indigo-700', bg: 'bg-indigo-50' },
};

export function normalizeOfferTemplateCategory(value: unknown): OfferTemplateCategory {
  const category = typeof value === 'string' ? value.trim().toUpperCase() : '';
  return OFFER_TEMPLATE_CATEGORIES.includes(category as OfferTemplateCategory)
    ? (category as OfferTemplateCategory)
    : 'STANDARD';
}
