type PhoneCountryCode = {
  code: string;
  label: string;
  minLength: number;
  maxLength: number;
};

const DEFAULT_PHONE_LENGTH = { minLength: 4, maxLength: 15 } as const;

function createPhoneCountryCode(
  label: string,
  code: string,
  lengths: Partial<typeof DEFAULT_PHONE_LENGTH> = {}
): PhoneCountryCode {
  return {
    code,
    label: `${label} ${code}`,
    minLength: lengths.minLength ?? DEFAULT_PHONE_LENGTH.minLength,
    maxLength: lengths.maxLength ?? DEFAULT_PHONE_LENGTH.maxLength,
  };
}

export const PHONE_COUNTRY_CODES: readonly PhoneCountryCode[] = [
  createPhoneCountryCode('IN', '+91', { minLength: 10, maxLength: 10 }),
  createPhoneCountryCode('AF', '+93'),
  createPhoneCountryCode('AL', '+355'),
  createPhoneCountryCode('DZ', '+213'),
  createPhoneCountryCode('AS', '+1684'),
  createPhoneCountryCode('AD', '+376'),
  createPhoneCountryCode('AO', '+244'),
  createPhoneCountryCode('AI', '+1264'),
  createPhoneCountryCode('AG', '+1268'),
  createPhoneCountryCode('AR', '+54'),
  createPhoneCountryCode('AM', '+374'),
  createPhoneCountryCode('AW', '+297'),
  createPhoneCountryCode('AU', '+61', { minLength: 9, maxLength: 9 }),
  createPhoneCountryCode('AT', '+43'),
  createPhoneCountryCode('AZ', '+994'),
  createPhoneCountryCode('BS', '+1242'),
  createPhoneCountryCode('BH', '+973'),
  createPhoneCountryCode('BD', '+880'),
  createPhoneCountryCode('BB', '+1246'),
  createPhoneCountryCode('BY', '+375'),
  createPhoneCountryCode('BE', '+32'),
  createPhoneCountryCode('BZ', '+501'),
  createPhoneCountryCode('BJ', '+229'),
  createPhoneCountryCode('BM', '+1441'),
  createPhoneCountryCode('BT', '+975'),
  createPhoneCountryCode('BO', '+591'),
  createPhoneCountryCode('BA', '+387'),
  createPhoneCountryCode('BW', '+267'),
  createPhoneCountryCode('BR', '+55'),
  createPhoneCountryCode('VG', '+1284'),
  createPhoneCountryCode('BN', '+673'),
  createPhoneCountryCode('BG', '+359'),
  createPhoneCountryCode('BF', '+226'),
  createPhoneCountryCode('BI', '+257'),
  createPhoneCountryCode('KH', '+855'),
  createPhoneCountryCode('CM', '+237'),
  createPhoneCountryCode('CA', '+1', { minLength: 10, maxLength: 10 }),
  createPhoneCountryCode('CV', '+238'),
  createPhoneCountryCode('KY', '+1345'),
  createPhoneCountryCode('CF', '+236'),
  createPhoneCountryCode('TD', '+235'),
  createPhoneCountryCode('CL', '+56'),
  createPhoneCountryCode('CN', '+86'),
  createPhoneCountryCode('CO', '+57'),
  createPhoneCountryCode('KM', '+269'),
  createPhoneCountryCode('CG', '+242'),
  createPhoneCountryCode('CD', '+243'),
  createPhoneCountryCode('CK', '+682'),
  createPhoneCountryCode('CR', '+506'),
  createPhoneCountryCode('CI', '+225'),
  createPhoneCountryCode('HR', '+385'),
  createPhoneCountryCode('CU', '+53'),
  createPhoneCountryCode('CW', '+599'),
  createPhoneCountryCode('CY', '+357'),
  createPhoneCountryCode('CZ', '+420'),
  createPhoneCountryCode('DK', '+45'),
  createPhoneCountryCode('DJ', '+253'),
  createPhoneCountryCode('DM', '+1767'),
  createPhoneCountryCode('DO', '+1809'),
  createPhoneCountryCode('DO', '+1829'),
  createPhoneCountryCode('DO', '+1849'),
  createPhoneCountryCode('EC', '+593'),
  createPhoneCountryCode('EG', '+20'),
  createPhoneCountryCode('SV', '+503'),
  createPhoneCountryCode('GQ', '+240'),
  createPhoneCountryCode('ER', '+291'),
  createPhoneCountryCode('EE', '+372'),
  createPhoneCountryCode('SZ', '+268'),
  createPhoneCountryCode('ET', '+251'),
  createPhoneCountryCode('FK', '+500'),
  createPhoneCountryCode('FO', '+298'),
  createPhoneCountryCode('FJ', '+679'),
  createPhoneCountryCode('FI', '+358'),
  createPhoneCountryCode('FR', '+33', { minLength: 9, maxLength: 9 }),
  createPhoneCountryCode('GF', '+594'),
  createPhoneCountryCode('PF', '+689'),
  createPhoneCountryCode('GA', '+241'),
  createPhoneCountryCode('GM', '+220'),
  createPhoneCountryCode('GE', '+995'),
  createPhoneCountryCode('DE', '+49', { minLength: 10, maxLength: 11 }),
  createPhoneCountryCode('GH', '+233'),
  createPhoneCountryCode('GI', '+350'),
  createPhoneCountryCode('GR', '+30'),
  createPhoneCountryCode('GL', '+299'),
  createPhoneCountryCode('GD', '+1473'),
  createPhoneCountryCode('GP', '+590'),
  createPhoneCountryCode('GU', '+1671'),
  createPhoneCountryCode('GT', '+502'),
  createPhoneCountryCode('GN', '+224'),
  createPhoneCountryCode('GW', '+245'),
  createPhoneCountryCode('GY', '+592'),
  createPhoneCountryCode('HT', '+509'),
  createPhoneCountryCode('HN', '+504'),
  createPhoneCountryCode('HK', '+852'),
  createPhoneCountryCode('HU', '+36'),
  createPhoneCountryCode('IS', '+354'),
  createPhoneCountryCode('ID', '+62'),
  createPhoneCountryCode('IR', '+98'),
  createPhoneCountryCode('IQ', '+964'),
  createPhoneCountryCode('IE', '+353'),
  createPhoneCountryCode('IL', '+972'),
  createPhoneCountryCode('IT', '+39'),
  createPhoneCountryCode('JM', '+1876'),
  createPhoneCountryCode('JP', '+81', { minLength: 10, maxLength: 10 }),
  createPhoneCountryCode('JO', '+962'),
  createPhoneCountryCode('KZ', '+7'),
  createPhoneCountryCode('KE', '+254'),
  createPhoneCountryCode('KI', '+686'),
  createPhoneCountryCode('XK', '+383'),
  createPhoneCountryCode('KW', '+965'),
  createPhoneCountryCode('KG', '+996'),
  createPhoneCountryCode('LA', '+856'),
  createPhoneCountryCode('LV', '+371'),
  createPhoneCountryCode('LB', '+961'),
  createPhoneCountryCode('LS', '+266'),
  createPhoneCountryCode('LR', '+231'),
  createPhoneCountryCode('LY', '+218'),
  createPhoneCountryCode('LI', '+423'),
  createPhoneCountryCode('LT', '+370'),
  createPhoneCountryCode('LU', '+352'),
  createPhoneCountryCode('MO', '+853'),
  createPhoneCountryCode('MG', '+261'),
  createPhoneCountryCode('MW', '+265'),
  createPhoneCountryCode('MY', '+60'),
  createPhoneCountryCode('MV', '+960'),
  createPhoneCountryCode('ML', '+223'),
  createPhoneCountryCode('MT', '+356'),
  createPhoneCountryCode('MH', '+692'),
  createPhoneCountryCode('MQ', '+596'),
  createPhoneCountryCode('MR', '+222'),
  createPhoneCountryCode('MU', '+230'),
  createPhoneCountryCode('YT', '+262'),
  createPhoneCountryCode('MX', '+52'),
  createPhoneCountryCode('FM', '+691'),
  createPhoneCountryCode('MD', '+373'),
  createPhoneCountryCode('MC', '+377'),
  createPhoneCountryCode('MN', '+976'),
  createPhoneCountryCode('ME', '+382'),
  createPhoneCountryCode('MS', '+1664'),
  createPhoneCountryCode('MA', '+212'),
  createPhoneCountryCode('MZ', '+258'),
  createPhoneCountryCode('MM', '+95'),
  createPhoneCountryCode('NA', '+264'),
  createPhoneCountryCode('NR', '+674'),
  createPhoneCountryCode('NP', '+977'),
  createPhoneCountryCode('NL', '+31'),
  createPhoneCountryCode('NC', '+687'),
  createPhoneCountryCode('NZ', '+64'),
  createPhoneCountryCode('NI', '+505'),
  createPhoneCountryCode('NE', '+227'),
  createPhoneCountryCode('NG', '+234'),
  createPhoneCountryCode('NU', '+683'),
  createPhoneCountryCode('NF', '+672'),
  createPhoneCountryCode('KP', '+850'),
  createPhoneCountryCode('MK', '+389'),
  createPhoneCountryCode('MP', '+1670'),
  createPhoneCountryCode('NO', '+47'),
  createPhoneCountryCode('OM', '+968'),
  createPhoneCountryCode('PK', '+92'),
  createPhoneCountryCode('PW', '+680'),
  createPhoneCountryCode('PS', '+970'),
  createPhoneCountryCode('PA', '+507'),
  createPhoneCountryCode('PG', '+675'),
  createPhoneCountryCode('PY', '+595'),
  createPhoneCountryCode('PE', '+51'),
  createPhoneCountryCode('PH', '+63'),
  createPhoneCountryCode('PL', '+48'),
  createPhoneCountryCode('PT', '+351'),
  createPhoneCountryCode('PR', '+1787'),
  createPhoneCountryCode('PR', '+1939'),
  createPhoneCountryCode('QA', '+974'),
  createPhoneCountryCode('RE', '+262'),
  createPhoneCountryCode('RO', '+40'),
  createPhoneCountryCode('RU', '+7'),
  createPhoneCountryCode('RW', '+250'),
  createPhoneCountryCode('BL', '+590'),
  createPhoneCountryCode('SH', '+290'),
  createPhoneCountryCode('KN', '+1869'),
  createPhoneCountryCode('LC', '+1758'),
  createPhoneCountryCode('MF', '+590'),
  createPhoneCountryCode('PM', '+508'),
  createPhoneCountryCode('VC', '+1784'),
  createPhoneCountryCode('WS', '+685'),
  createPhoneCountryCode('SM', '+378'),
  createPhoneCountryCode('ST', '+239'),
  createPhoneCountryCode('SA', '+966', { minLength: 9, maxLength: 9 }),
  createPhoneCountryCode('SN', '+221'),
  createPhoneCountryCode('RS', '+381'),
  createPhoneCountryCode('SC', '+248'),
  createPhoneCountryCode('SL', '+232'),
  createPhoneCountryCode('SG', '+65', { minLength: 8, maxLength: 8 }),
  createPhoneCountryCode('SX', '+1721'),
  createPhoneCountryCode('SK', '+421'),
  createPhoneCountryCode('SI', '+386'),
  createPhoneCountryCode('SB', '+677'),
  createPhoneCountryCode('SO', '+252'),
  createPhoneCountryCode('ZA', '+27'),
  createPhoneCountryCode('KR', '+82'),
  createPhoneCountryCode('SS', '+211'),
  createPhoneCountryCode('ES', '+34'),
  createPhoneCountryCode('LK', '+94'),
  createPhoneCountryCode('SD', '+249'),
  createPhoneCountryCode('SR', '+597'),
  createPhoneCountryCode('SE', '+46'),
  createPhoneCountryCode('CH', '+41'),
  createPhoneCountryCode('SY', '+963'),
  createPhoneCountryCode('TW', '+886'),
  createPhoneCountryCode('TJ', '+992'),
  createPhoneCountryCode('TZ', '+255'),
  createPhoneCountryCode('TH', '+66'),
  createPhoneCountryCode('TL', '+670'),
  createPhoneCountryCode('TG', '+228'),
  createPhoneCountryCode('TK', '+690'),
  createPhoneCountryCode('TO', '+676'),
  createPhoneCountryCode('TT', '+1868'),
  createPhoneCountryCode('TN', '+216'),
  createPhoneCountryCode('TR', '+90'),
  createPhoneCountryCode('TM', '+993'),
  createPhoneCountryCode('TC', '+1649'),
  createPhoneCountryCode('TV', '+688'),
  createPhoneCountryCode('UG', '+256'),
  createPhoneCountryCode('UA', '+380'),
  createPhoneCountryCode('AE', '+971', { minLength: 9, maxLength: 9 }),
  createPhoneCountryCode('UK', '+44', { minLength: 10, maxLength: 10 }),
  createPhoneCountryCode('US', '+1', { minLength: 10, maxLength: 10 }),
  createPhoneCountryCode('UY', '+598'),
  createPhoneCountryCode('UZ', '+998'),
  createPhoneCountryCode('VU', '+678'),
  createPhoneCountryCode('VA', '+379'),
  createPhoneCountryCode('VE', '+58'),
  createPhoneCountryCode('VN', '+84'),
  createPhoneCountryCode('VI', '+1340'),
  createPhoneCountryCode('WF', '+681'),
  createPhoneCountryCode('YE', '+967'),
  createPhoneCountryCode('ZM', '+260'),
  createPhoneCountryCode('ZW', '+263'),
].reduce<PhoneCountryCode[]>((list, item) => {
  if (!list.some((existing) => existing.code === item.code)) {
    list.push(item);
  }
  return list;
}, []);

const PHONE_CODES_BY_LENGTH = [...PHONE_COUNTRY_CODES]
  .map((item) => item.code)
  .sort((left, right) => right.length - left.length);

export function getPhoneCountryConfig(countryCode?: string | null) {
  return PHONE_COUNTRY_CODES.find((item) => item.code === countryCode) ?? PHONE_COUNTRY_CODES[0];
}

export function getPhoneCountryIsoCode(countryCode?: string | null) {
  const config = getPhoneCountryConfig(countryCode);
  return config.label.split(' ')[0]?.trim().toUpperCase() || 'IN';
}

export function splitPhoneNumber(value?: string | null, fallbackCountryCode = '+91') {
  const raw = String(value ?? '').trim();
  if (!raw) {
    return { countryCode: fallbackCountryCode, number: '' };
  }

  if (!raw.startsWith('+')) {
    return { countryCode: fallbackCountryCode, number: raw };
  }

  const matchedCode = PHONE_CODES_BY_LENGTH.find((code) => raw.startsWith(code));
  if (!matchedCode) {
    return { countryCode: fallbackCountryCode, number: raw };
  }

  return {
    countryCode: matchedCode,
    number: raw.slice(matchedCode.length).replace(/^[\s-]+/, '').trim(),
  };
}

export function joinPhoneNumber(countryCode: string, number?: string | null) {
  const normalizedNumber = String(number ?? '').trim();
  return normalizedNumber ? `${countryCode} ${normalizedNumber}` : '';
}

export function normalizePhoneNumberForApi(value?: string | null) {
  const raw = String(value ?? '').trim();
  if (!raw) return undefined;

  const compact = raw.replace(/[^\d+]/g, '');
  const normalized = compact.startsWith('+')
    ? `+${compact.slice(1).replace(/\+/g, '')}`
    : compact.replace(/\+/g, '');

  return normalized || undefined;
}

export function isValidPhoneNumber(value?: string | null) {
  return getPhoneValidationMessage(value) === '';
}

export function getPhoneValidationMessage(value?: string | null) {
  const raw = String(value ?? '').trim();
  if (!raw) return '';

  const { countryCode, number } = splitPhoneNumber(raw);
  const countryConfig = PHONE_COUNTRY_CODES.find((option) => option.code === countryCode);
  if (!countryConfig) {
    return 'Please select a valid country code';
  }

  const digitsOnly = number.replace(/\D/g, '');
  if (!digitsOnly) {
    return 'Please enter phone number';
  }

  if (digitsOnly.length < countryConfig.minLength || digitsOnly.length > countryConfig.maxLength) {
    if (countryConfig.minLength === countryConfig.maxLength) {
      return `Phone number must be ${countryConfig.minLength} digits for ${countryConfig.label}`;
    }
    return `Phone number must be ${countryConfig.minLength}-${countryConfig.maxLength} digits for ${countryConfig.label}`;
  }

  return '';
}
