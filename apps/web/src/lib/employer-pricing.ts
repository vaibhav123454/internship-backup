import { PHONE_COUNTRY_CODES } from '@/lib/phone';

export type EmployerPlanId = 'STARTER' | 'GROWTH' | 'PROFESSIONAL' | 'ENTERPRISE';
export type BillingCycle = 'MONTHLY' | 'ANNUAL';
export type SupportedCurrency = 'EUR' | 'USD' | 'INR';
export const SAVE1_COUPON = 'SAVE1';

const EUROPEAN_COUNTRIES = new Set([
  'AL', 'AD', 'AT', 'BA', 'BE', 'BG', 'BY', 'CH', 'CY', 'CZ', 'DE', 'DK', 'EE', 'ES', 'FI',
  'FO', 'FR', 'GB', 'GE', 'GI', 'GR', 'HR', 'HU', 'IE', 'IS', 'IT', 'LI', 'LT', 'LU', 'LV',
  'MC', 'MD', 'ME', 'MK', 'MT', 'NL', 'NO', 'PL', 'PT', 'RO', 'RS', 'SE', 'SI', 'SK', 'SM',
  'UA', 'UK', 'VA', 'XK',
]);

const CURRENCY_RATES: Record<SupportedCurrency, number> = {
  EUR: 1,
  USD: 1.1,
  INR: 90,
};

const PLAN_CONFIG: Record<
  EmployerPlanId,
  {
    name: string;
    highlight?: string;
    monthly: number;
    annual: number;
    foundedAnnual?: number;
    features: string[];
  }
> = {
  STARTER: {
    name: 'Starter',
    monthly: 39,
    annual: 149,
    foundedAnnual: 99,
    features: [
      '5 active internship postings',
      '50 candidate profile views/month',
      'Unlimited applications',
      'Basic candidate filtering',
      'Email support',
    ],
  },
  GROWTH: {
    name: 'Growth',
    highlight: 'Most Popular',
    monthly: 79,
    annual: 249,
    foundedAnnual: 199,
    features: [
      '20 active internship postings',
      '250 candidate profile views/month',
      'AI candidate matching',
      'Candidate shortlisting',
      'University distribution',
      'Employer branding page',
    ],
  },
  PROFESSIONAL: {
    name: 'Professional',
    monthly: 149,
    annual: 399,
    foundedAnnual: 349,
    features: [
      'Unlimited internship postings',
      '1,000 candidate profile views/month',
      'AI ranking & screening',
      'Candidate database search',
      'Team collaboration',
      'Advanced analytics',
    ],
  },
  ENTERPRISE: {
    name: 'Enterprise',
    monthly: 299,
    annual: 799,
    features: [
      'Unlimited internship postings',
      'Unlimited candidate profile views',
      'Multi-user access',
      'API access',
      'White-label solution',
      'Dedicated account manager',
      'Custom integrations',
    ],
  },
};

const COUNTRY_NAME_FALLBACK: Record<string, string> = {
  UK: 'United Kingdom',
  XK: 'Kosovo',
};

export function getCurrencyForCountry(country: string): SupportedCurrency {
  const normalizedCountry = String(country ?? '').trim().toUpperCase();
  if (normalizedCountry === 'IN') return 'INR';
  if (EUROPEAN_COUNTRIES.has(normalizedCountry)) return 'EUR';
  return 'USD';
}

function convertFromEuro(amountInEuro: number, currency: SupportedCurrency) {
  const converted = amountInEuro * CURRENCY_RATES[currency];

  if (currency === 'INR') {
    return Math.round(converted / 100) * 100 - 1;
  }

  return Math.round(converted);
}

export function formatPrice(amount: number, currency: SupportedCurrency) {
  return new Intl.NumberFormat(currency === 'INR' ? 'en-IN' : 'en-US', {
    style: 'currency',
    currency,
    maximumFractionDigits: 0,
  }).format(amount);
}

export function getCountryOptions() {
  const displayNames = typeof Intl !== 'undefined'
    ? new Intl.DisplayNames(['en'], { type: 'region' })
    : null;

  const seen = new Set<string>();
  const options = PHONE_COUNTRY_CODES
    .map((entry) => entry.label.split(' ')[0]?.trim().toUpperCase())
    .filter((iso): iso is string => Boolean(iso && iso.length >= 2))
    .filter((iso) => {
      if (seen.has(iso)) return false;
      seen.add(iso);
      return true;
    })
    .map((iso) => ({
      value: iso,
      label: displayNames?.of(iso === 'UK' ? 'GB' : iso) ?? COUNTRY_NAME_FALLBACK[iso] ?? iso,
    }))
    .sort((left, right) => left.label.localeCompare(right.label));

  return options;
}

export function getEmployerPlans(country: string, billingCycle: BillingCycle, couponCode?: string) {
  const normalizedCountry = String(country ?? '').trim().toUpperCase();
  const currency = getCurrencyForCountry(normalizedCountry);
  const normalizedCouponCode = String(couponCode ?? '').trim().toUpperCase();
  const hasSave1Coupon = normalizedCouponCode === SAVE1_COUPON;

  return (Object.entries(PLAN_CONFIG) as Array<[EmployerPlanId, (typeof PLAN_CONFIG)[EmployerPlanId]]>).map(
    ([id, config]) => {
      const originalBaseAmount = billingCycle === 'MONTHLY' ? config.monthly : config.annual;
      const isFoundingPrice =
        normalizedCountry === 'HU' &&
        billingCycle === 'ANNUAL' &&
        typeof config.foundedAnnual === 'number';
      const priceBaseAmount = isFoundingPrice ? config.foundedAnnual! : originalBaseAmount;

      return {
        id,
        name: config.name,
        highlight: config.highlight,
        currency,
        amount: hasSave1Coupon ? 1 : convertFromEuro(priceBaseAmount, currency),
        originalAmount: convertFromEuro(originalBaseAmount, currency),
        isFoundingPrice,
        appliedCouponCode: hasSave1Coupon ? SAVE1_COUPON : undefined,
        features: config.features,
      };
    },
  );
}
