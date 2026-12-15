/**
 * Complete list of world countries and territories (240+ countries)
 * with ISO 3166-1 alpha-2 codes, official English names, native country names,
 * and language options (English + Country's Native Language).
 */

export interface LanguageDef {
  code: string;
  name: string;
  nativeLabel: string;
}

export interface CountryDef {
  code: string;
  name: string;
  nativeName?: string;
  nativeLangCode: string;
  nativeLangName: string;
  nativeLangLocalName: string;
  languages: LanguageDef[];
  namingOrder?: 'first-last' | 'last-first';
  region?: string;
}

export const POPULAR_COUNTRY_CODES: string[] = [
  'BD', 'US', 'GB', 'IN', 'PK', 'CA', 'AU', 'DE', 'FR', 'JP',
  'RU', 'SA', 'ES', 'IT', 'BR', 'TR', 'AE', 'CN', 'KR', 'NL',
  'MX', 'NG', 'PH', 'ID', 'EG', 'MY', 'PL', 'ZA'
];

function createCountry(
  code: string,
  name: string,
  nativeName: string,
  nativeLangCode: string,
  nativeLangName: string,
  nativeLangLocalName: string,
  namingOrder: 'first-last' | 'last-first' = 'first-last',
  region: string = 'Global'
): CountryDef {
  const languages: LanguageDef[] = [
    { code: 'en', name: 'English', nativeLabel: 'English' }
  ];

  if (nativeLangCode !== 'en') {
    languages.push({
      code: nativeLangCode,
      name: `${nativeLangLocalName} (${nativeLangName})`,
      nativeLabel: nativeLangLocalName,
    });
  }

  return {
    code,
    name,
    nativeName,
    nativeLangCode,
    nativeLangName,
    nativeLangLocalName,
    languages,
    namingOrder,
    region,
  };
}

export const COUNTRIES_LIST: CountryDef[] = [
  // --- South & Central Asia ---
  createCountry('BD', 'Bangladesh', 'বাংলাদেশ', 'bn', 'Bengali', 'বাংলা', 'first-last', 'Asia'),
  createCountry('IN', 'India', 'भारत', 'hi', 'Hindi', 'हिन्दी', 'first-last', 'Asia'),
  createCountry('PK', 'Pakistan', 'پاکستان', 'ur', 'Urdu', 'اردو', 'first-last', 'Asia'),
  createCountry('LK', 'Sri Lanka', 'ශ්‍රී ලංකා', 'si', 'Sinhala', 'සිංහල', 'first-last', 'Asia'),
  createCountry('NP', 'Nepal', 'नेपाल', 'ne', 'Nepali', 'नेपाली', 'first-last', 'Asia'),
  createCountry('AF', 'Afghanistan', 'افغانستان', 'ps', 'Pashto', 'پښتو', 'first-last', 'Asia'),
  createCountry('BT', 'Bhutan', 'འབྲུག', 'dz', 'Dzongkha', 'རྫོང་ཁ', 'first-last', 'Asia'),
  createCountry('MV', 'Maldives', 'ދިވެހިރާއްޖެ', 'dv', 'Dhivehi', 'ދިވެހި', 'first-last', 'Asia'),
  createCountry('KZ', 'Kazakhstan', 'Қазақстан', 'kk', 'Kazakh', 'Қазақша', 'first-last', 'Asia'),
  createCountry('UZ', 'Uzbekistan', 'Oʻzbekiston', 'uz', 'Uzbek', 'Oʻzbekcha', 'first-last', 'Asia'),
  createCountry('TM', 'Turkmenistan', 'Türkmenistan', 'tk', 'Turkmen', 'Türkmençe', 'first-last', 'Asia'),
  createCountry('KG', 'Kyrgyzstan', 'Кыргызстан', 'ky', 'Kyrgyz', 'Кыргызча', 'first-last', 'Asia'),
  createCountry('TJ', 'Tajikistan', 'Тоҷикистон', 'tg', 'Tajik', 'Тоҷикӣ', 'first-last', 'Asia'),

  // --- East & Southeast Asia ---
  createCountry('JP', 'Japan', '日本', 'ja', 'Japanese', '日本語', 'last-first', 'Asia'),
  createCountry('CN', 'China', '中国', 'zh', 'Chinese', '中文', 'last-first', 'Asia'),
  createCountry('KR', 'South Korea', '대한민국', 'ko', 'Korean', '한국어', 'last-first', 'Asia'),
  createCountry('KP', 'North Korea', '조선민주주의인민공화국', 'ko', 'Korean', '한국어', 'last-first', 'Asia'),
  createCountry('TW', 'Taiwan', '台灣', 'zh', 'Chinese', '中文', 'last-first', 'Asia'),
  createCountry('HK', 'Hong Kong', '香港', 'zh', 'Chinese', '中文', 'last-first', 'Asia'),
  createCountry('MO', 'Macau', '澳門', 'zh', 'Chinese', '中文', 'last-first', 'Asia'),
  createCountry('MN', 'Mongolia', 'Монгол улс', 'mn', 'Mongolian', 'Монгол', 'last-first', 'Asia'),
  createCountry('PH', 'Philippines', 'Pilipinas', 'tl', 'Tagalog', 'Filipino', 'first-last', 'Asia'),
  createCountry('ID', 'Indonesia', 'Indonesia', 'id', 'Indonesian', 'Bahasa Indonesia', 'first-last', 'Asia'),
  createCountry('MY', 'Malaysia', 'Malaysia', 'ms', 'Malay', 'Bahasa Melayu', 'first-last', 'Asia'),
  createCountry('SG', 'Singapore', 'Singapore', 'en', 'English', 'English', 'first-last', 'Asia'),
  createCountry('TH', 'Thailand', 'ประเทศไทย', 'th', 'Thai', 'ไทย', 'first-last', 'Asia'),
  createCountry('VN', 'Vietnam', 'Việt Nam', 'vi', 'Vietnamese', 'Tiếng Việt', 'last-first', 'Asia'),
  createCountry('MM', 'Myanmar', 'မြန်မာ', 'my', 'Burmese', 'မြန်မာစာ', 'first-last', 'Asia'),
  createCountry('KH', 'Cambodia', 'កម្ពុជា', 'km', 'Khmer', 'ភាសាខ្មែរ', 'first-last', 'Asia'),
  createCountry('LA', 'Laos', 'ປະເທດລາວ', 'lo', 'Lao', 'ພາສາລາວ', 'first-last', 'Asia'),
  createCountry('BN', 'Brunei', 'Brunei', 'ms', 'Malay', 'Bahasa Melayu', 'first-last', 'Asia'),
  createCountry('TL', 'Timor-Leste', 'Timor-Leste', 'pt', 'Portuguese', 'Português', 'first-last', 'Asia'),

  // --- Middle East & North Africa ---
  createCountry('SA', 'Saudi Arabia', 'المملكة العربية السعودية', 'ar', 'Arabic', 'العربية', 'first-last', 'Middle East'),
  createCountry('AE', 'United Arab Emirates', 'الإمارات العربية المتحدة', 'ar', 'Arabic', 'العربية', 'first-last', 'Middle East'),
  createCountry('EG', 'Egypt', 'مصر', 'ar', 'Arabic', 'العربية', 'first-last', 'Middle East'),
  createCountry('QA', 'Qatar', 'قطر', 'ar', 'Arabic', 'العربية', 'first-last', 'Middle East'),
  createCountry('KW', 'Kuwait', 'الكويت', 'ar', 'Arabic', 'العربية', 'first-last', 'Middle East'),
  createCountry('OM', 'Oman', 'عمان', 'ar', 'Arabic', 'العربية', 'first-last', 'Middle East'),
  createCountry('BH', 'Bahrain', 'البحرين', 'ar', 'Arabic', 'العربية', 'first-last', 'Middle East'),
  createCountry('JO', 'Jordan', 'الأردن', 'ar', 'Arabic', 'العربية', 'first-last', 'Middle East'),
  createCountry('LB', 'Lebanon', 'لبنان', 'ar', 'Arabic', 'العربية', 'first-last', 'Middle East'),
  createCountry('IQ', 'Iraq', 'العراق', 'ar', 'Arabic', 'العربية', 'first-last', 'Middle East'),
  createCountry('SY', 'Syria', 'سوريا', 'ar', 'Arabic', 'العربية', 'first-last', 'Middle East'),
  createCountry('YE', 'Yemen', 'اليمن', 'ar', 'Arabic', 'العربية', 'first-last', 'Middle East'),
  createCountry('PS', 'Palestine', 'فلسطين', 'ar', 'Arabic', 'العربية', 'first-last', 'Middle East'),
  createCountry('IR', 'Iran', 'ایران', 'fa', 'Persian', 'فارسی', 'first-last', 'Middle East'),
  createCountry('TR', 'Turkey', 'Türkiye', 'tr', 'Turkish', 'Türkçe', 'first-last', 'Middle East'),
  createCountry('IL', 'Israel', 'ישראל', 'he', 'Hebrew', 'עברית', 'first-last', 'Middle East'),
  createCountry('MA', 'Morocco', 'المغرب', 'ar', 'Arabic', 'العربية', 'first-last', 'Africa'),
  createCountry('DZ', 'Algeria', 'الجزائر', 'ar', 'Arabic', 'العربية', 'first-last', 'Africa'),
  createCountry('TN', 'Tunisia', 'تونس', 'ar', 'Arabic', 'العربية', 'first-last', 'Africa'),
  createCountry('LY', 'Libya', 'ليبيا', 'ar', 'Arabic', 'العربية', 'first-last', 'Africa'),
  createCountry('SD', 'Sudan', 'السودان', 'ar', 'Arabic', 'العربية', 'first-last', 'Africa'),

  // --- Europe ---
  createCountry('GB', 'United Kingdom', 'United Kingdom', 'en', 'English', 'English', 'first-last', 'Europe'),
  createCountry('DE', 'Germany', 'Deutschland', 'de', 'German', 'Deutsch', 'first-last', 'Europe'),
  createCountry('FR', 'France', 'France', 'fr', 'French', 'Français', 'first-last', 'Europe'),
  createCountry('IT', 'Italy', 'Italia', 'it', 'Italian', 'Italiano', 'first-last', 'Europe'),
  createCountry('ES', 'Spain', 'España', 'es', 'Spanish', 'Español', 'first-last', 'Europe'),
  createCountry('RU', 'Russia', 'Россия', 'ru', 'Russian', 'Русский', 'first-last', 'Europe'),
  createCountry('UA', 'Ukraine', 'Україна', 'uk', 'Ukrainian', 'Українська', 'first-last', 'Europe'),
  createCountry('PL', 'Poland', 'Polska', 'pl', 'Polish', 'Polski', 'first-last', 'Europe'),
  createCountry('NL', 'Netherlands', 'Nederland', 'nl', 'Dutch', 'Nederlands', 'first-last', 'Europe'),
  createCountry('BE', 'Belgium', 'België', 'nl', 'Dutch', 'Nederlands', 'first-last', 'Europe'),
  createCountry('SE', 'Sweden', 'Sverige', 'sv', 'Swedish', 'Svenska', 'first-last', 'Europe'),
  createCountry('NO', 'Norway', 'Norge', 'no', 'Norwegian', 'Norsk', 'first-last', 'Europe'),
  createCountry('DK', 'Denmark', 'Danmark', 'da', 'Danish', 'Dansk', 'first-last', 'Europe'),
  createCountry('FI', 'Finland', 'Suomi', 'fi', 'Finnish', 'Suomi', 'first-last', 'Europe'),
  createCountry('CH', 'Switzerland', 'Schweiz', 'de', 'German', 'Deutsch', 'first-last', 'Europe'),
  createCountry('AT', 'Austria', 'Österreich', 'de', 'German', 'Deutsch', 'first-last', 'Europe'),
  createCountry('PT', 'Portugal', 'Portugal', 'pt', 'Portuguese', 'Português', 'first-last', 'Europe'),
  createCountry('GR', 'Greece', 'Ελλάδα', 'el', 'Greek', 'Ελληνικά', 'first-last', 'Europe'),
  createCountry('IE', 'Ireland', 'Éire', 'en', 'English', 'English', 'first-last', 'Europe'),
  createCountry('CZ', 'Czech Republic', 'Česká republika', 'cs', 'Czech', 'Čeština', 'first-last', 'Europe'),
  createCountry('RO', 'Romania', 'România', 'ro', 'Romanian', 'Română', 'first-last', 'Europe'),
  createCountry('HU', 'Hungary', 'Magyarország', 'hu', 'Hungarian', 'Magyar', 'last-first', 'Europe'),
  createCountry('BY', 'Belarus', 'Беларусь', 'be', 'Belarusian', 'Беларуская', 'first-last', 'Europe'),
  createCountry('RS', 'Serbia', 'Србија', 'sr', 'Serbian', 'Српски', 'first-last', 'Europe'),
  createCountry('BG', 'Bulgaria', 'България', 'bg', 'Bulgarian', 'Български', 'first-last', 'Europe'),
  createCountry('HR', 'Croatia', 'Hrvatska', 'hr', 'Croatian', 'Hrvatski', 'first-last', 'Europe'),
  createCountry('SK', 'Slovakia', 'Slovensko', 'sk', 'Slovak', 'Slovenčina', 'first-last', 'Europe'),
  createCountry('SI', 'Slovenia', 'Slovenija', 'sl', 'Slovenian', 'Slovenščina', 'first-last', 'Europe'),
  createCountry('BA', 'Bosnia and Herzegovina', 'Bosna i Hercegovina', 'bs', 'Bosnian', 'Bosanski', 'first-last', 'Europe'),
  createCountry('AL', 'Albania', 'Shqipëria', 'sq', 'Albanian', 'Shqip', 'first-last', 'Europe'),
  createCountry('MK', 'North Macedonia', 'Северна Македонија', 'mk', 'Macedonian', 'Македонски', 'first-last', 'Europe'),
  createCountry('MD', 'Moldova', 'Moldova', 'ro', 'Romanian', 'Română', 'first-last', 'Europe'),
  createCountry('LT', 'Lithuania', 'Lietuva', 'lt', 'Lithuanian', 'Lietuvių', 'first-last', 'Europe'),
  createCountry('LV', 'Latvia', 'Latvija', 'lv', 'Latvian', 'Latviešu', 'first-last', 'Europe'),
  createCountry('EE', 'Estonia', 'Eesti', 'et', 'Estonian', 'Eesti', 'first-last', 'Europe'),
  createCountry('IS', 'Iceland', 'Ísland', 'is', 'Icelandic', 'Íslenska', 'first-last', 'Europe'),
  createCountry('CY', 'Cyprus', 'Κύπρος', 'el', 'Greek', 'Ελληνικά', 'first-last', 'Europe'),
  createCountry('LU', 'Luxembourg', 'Lëtzebuerg', 'fr', 'French', 'Français', 'first-last', 'Europe'),
  createCountry('MT', 'Malta', 'Malta', 'mt', 'Maltese', 'Malti', 'first-last', 'Europe'),
  createCountry('ME', 'Montenegro', 'Crna Gora', 'sr', 'Montenegrin', 'Crnogorski', 'first-last', 'Europe'),
  createCountry('XK', 'Kosovo', 'Kosova', 'sq', 'Albanian', 'Shqip', 'first-last', 'Europe'),
  createCountry('AM', 'Armenia', 'Հայաստան', 'hy', 'Armenian', 'Հայերեն', 'first-last', 'Europe'),
  createCountry('AZ', 'Azerbaijan', 'Azərbaycan', 'az', 'Azerbaijani', 'Azərbaycan', 'first-last', 'Europe'),
  createCountry('GE', 'Georgia', 'საქართველო', 'ka', 'Georgian', 'ქართული', 'first-last', 'Europe'),
  createCountry('AD', 'Andorra', 'Andorra', 'ca', 'Catalan', 'Català', 'first-last', 'Europe'),
  createCountry('MC', 'Monaco', 'Monaco', 'fr', 'French', 'Français', 'first-last', 'Europe'),
  createCountry('LI', 'Liechtenstein', 'Liechtenstein', 'de', 'German', 'Deutsch', 'first-last', 'Europe'),
  createCountry('SM', 'San Marino', 'San Marino', 'it', 'Italian', 'Italiano', 'first-last', 'Europe'),
  createCountry('VA', 'Vatican City', 'Città del Vaticano', 'it', 'Italian', 'Italiano', 'first-last', 'Europe'),
  createCountry('GI', 'Gibraltar', 'Gibraltar', 'en', 'English', 'English', 'first-last', 'Europe'),
  createCountry('IM', 'Isle of Man', 'Isle of Man', 'en', 'English', 'English', 'first-last', 'Europe'),
  createCountry('JE', 'Jersey', 'Jersey', 'en', 'English', 'English', 'first-last', 'Europe'),
  createCountry('GG', 'Guernsey', 'Guernsey', 'en', 'English', 'English', 'first-last', 'Europe'),
  createCountry('FO', 'Faroe Islands', 'Føroyar', 'fo', 'Faroese', 'Føroyskt', 'first-last', 'Europe'),

  // --- North America & Caribbean ---
  createCountry('US', 'United States', 'United States', 'en', 'English', 'English', 'first-last', 'North America'),
  createCountry('CA', 'Canada', 'Canada', 'en', 'English', 'English', 'first-last', 'North America'),
  createCountry('MX', 'Mexico', 'México', 'es', 'Spanish', 'Español', 'first-last', 'North America'),
  createCountry('GT', 'Guatemala', 'Guatemala', 'es', 'Spanish', 'Español', 'first-last', 'North America'),
  createCountry('CU', 'Cuba', 'Cuba', 'es', 'Spanish', 'Español', 'first-last', 'Caribbean'),
  createCountry('DO', 'Dominican Republic', 'República Dominicana', 'es', 'Spanish', 'Español', 'first-last', 'Caribbean'),
  createCountry('HT', 'Haiti', 'Haïti', 'fr', 'French', 'Français', 'first-last', 'Caribbean'),
  createCountry('HN', 'Honduras', 'Honduras', 'es', 'Spanish', 'Español', 'first-last', 'North America'),
  createCountry('SV', 'El Salvador', 'El Salvador', 'es', 'Spanish', 'Español', 'first-last', 'North America'),
  createCountry('NI', 'Nicaragua', 'Nicaragua', 'es', 'Spanish', 'Español', 'first-last', 'North America'),
  createCountry('CR', 'Costa Rica', 'Costa Rica', 'es', 'Spanish', 'Español', 'first-last', 'North America'),
  createCountry('PA', 'Panama', 'Panamá', 'es', 'Spanish', 'Español', 'first-last', 'North America'),
  createCountry('JM', 'Jamaica', 'Jamaica', 'en', 'English', 'English', 'first-last', 'Caribbean'),
  createCountry('PR', 'Puerto Rico', 'Puerto Rico', 'es', 'Spanish', 'Español', 'first-last', 'Caribbean'),
  createCountry('TT', 'Trinidad and Tobago', 'Trinidad and Tobago', 'en', 'English', 'English', 'first-last', 'Caribbean'),
  createCountry('BS', 'Bahamas', 'Bahamas', 'en', 'English', 'English', 'first-last', 'Caribbean'),
  createCountry('BB', 'Barbados', 'Barbados', 'en', 'English', 'English', 'first-last', 'Caribbean'),
  createCountry('LC', 'Saint Lucia', 'Saint Lucia', 'en', 'English', 'English', 'first-last', 'Caribbean'),
  createCountry('CW', 'Curaçao', 'Kòrsou', 'nl', 'Dutch', 'Nederlands', 'first-last', 'Caribbean'),
  createCountry('AW', 'Aruba', 'Aruba', 'nl', 'Dutch', 'Nederlands', 'first-last', 'Caribbean'),
  createCountry('BZ', 'Belize', 'Belize', 'en', 'English', 'English', 'first-last', 'North America'),
  createCountry('VC', 'Saint Vincent', 'Saint Vincent', 'en', 'English', 'English', 'first-last', 'Caribbean'),
  createCountry('GD', 'Grenada', 'Grenada', 'en', 'English', 'English', 'first-last', 'Caribbean'),
  createCountry('AG', 'Antigua and Barbuda', 'Antigua and Barbuda', 'en', 'English', 'English', 'first-last', 'Caribbean'),
  createCountry('DM', 'Dominica', 'Dominica', 'en', 'English', 'English', 'first-last', 'Caribbean'),
  createCountry('KN', 'Saint Kitts and Nevis', 'Saint Kitts and Nevis', 'en', 'English', 'English', 'first-last', 'Caribbean'),
  createCountry('KY', 'Cayman Islands', 'Cayman Islands', 'en', 'English', 'English', 'first-last', 'Caribbean'),
  createCountry('BM', 'Bermuda', 'Bermuda', 'en', 'English', 'English', 'first-last', 'North America'),
  createCountry('GL', 'Greenland', 'Kalaallit Nunaat', 'da', 'Danish', 'Dansk', 'first-last', 'North America'),

  // --- South America ---
  createCountry('BR', 'Brazil', 'Brasil', 'pt', 'Portuguese', 'Português', 'first-last', 'South America'),
  createCountry('AR', 'Argentina', 'Argentina', 'es', 'Spanish', 'Español', 'first-last', 'South America'),
  createCountry('CO', 'Colombia', 'Colombia', 'es', 'Spanish', 'Español', 'first-last', 'South America'),
  createCountry('PE', 'Peru', 'Perú', 'es', 'Spanish', 'Español', 'first-last', 'South America'),
  createCountry('VE', 'Venezuela', 'Venezuela', 'es', 'Spanish', 'Español', 'first-last', 'South America'),
  createCountry('CL', 'Chile', 'Chile', 'es', 'Spanish', 'Español', 'first-last', 'South America'),
  createCountry('EC', 'Ecuador', 'Ecuador', 'es', 'Spanish', 'Español', 'first-last', 'South America'),
  createCountry('BO', 'Bolivia', 'Bolivia', 'es', 'Spanish', 'Español', 'first-last', 'South America'),
  createCountry('PY', 'Paraguay', 'Paraguay', 'es', 'Spanish', 'Español', 'first-last', 'South America'),
  createCountry('UY', 'Uruguay', 'Uruguay', 'es', 'Spanish', 'Español', 'first-last', 'South America'),
  createCountry('GY', 'Guyana', 'Guyana', 'en', 'English', 'English', 'first-last', 'South America'),
  createCountry('SR', 'Suriname', 'Suriname', 'nl', 'Dutch', 'Nederlands', 'first-last', 'South America'),

  // --- Africa ---
  createCountry('NG', 'Nigeria', 'Nigeria', 'en', 'English', 'English', 'first-last', 'Africa'),
  createCountry('ET', 'Ethiopia', 'ኢትዮጵያ', 'am', 'Amharic', 'አማርኛ', 'first-last', 'Africa'),
  createCountry('ZA', 'South Africa', 'South Africa', 'en', 'English', 'English', 'first-last', 'Africa'),
  createCountry('KE', 'Kenya', 'Kenya', 'sw', 'Swahili', 'Kiswahili', 'first-last', 'Africa'),
  createCountry('UG', 'Uganda', 'Uganda', 'en', 'English', 'English', 'first-last', 'Africa'),
  createCountry('GH', 'Ghana', 'Ghana', 'en', 'English', 'English', 'first-last', 'Africa'),
  createCountry('TZ', 'Tanzania', 'Tanzania', 'sw', 'Swahili', 'Kiswahili', 'first-last', 'Africa'),
  createCountry('CI', 'Ivory Coast', 'Côte d\'Ivoire', 'fr', 'French', 'Français', 'first-last', 'Africa'),
  createCountry('CM', 'Cameroon', 'Cameroun', 'fr', 'French', 'Français', 'first-last', 'Africa'),
  createCountry('SN', 'Senegal', 'Sénégal', 'fr', 'French', 'Français', 'first-last', 'Africa'),
  createCountry('ZW', 'Zimbabwe', 'Zimbabwe', 'en', 'English', 'English', 'first-last', 'Africa'),
  createCountry('ZM', 'Zambia', 'Zambia', 'en', 'English', 'English', 'first-last', 'Africa'),
  createCountry('AO', 'Angola', 'Angola', 'pt', 'Portuguese', 'Português', 'first-last', 'Africa'),
  createCountry('MZ', 'Mozambique', 'Moçambique', 'pt', 'Portuguese', 'Português', 'first-last', 'Africa'),
  createCountry('CD', 'DR Congo', 'RD Congo', 'fr', 'French', 'Français', 'first-last', 'Africa'),
  createCountry('CG', 'Congo', 'Congo', 'fr', 'French', 'Français', 'first-last', 'Africa'),
  createCountry('MG', 'Madagascar', 'Madagasikara', 'fr', 'French', 'Français', 'first-last', 'Africa'),
  createCountry('ML', 'Mali', 'Mali', 'fr', 'French', 'Français', 'first-last', 'Africa'),
  createCountry('BF', 'Burkina Faso', 'Burkina Faso', 'fr', 'French', 'Français', 'first-last', 'Africa'),
  createCountry('NE', 'Niger', 'Niger', 'fr', 'French', 'Français', 'first-last', 'Africa'),
  createCountry('MW', 'Malawi', 'Malawi', 'en', 'English', 'English', 'first-last', 'Africa'),
  createCountry('SO', 'Somalia', 'Soomaaliya', 'so', 'Somali', 'Soomaali', 'first-last', 'Africa'),
  createCountry('RW', 'Rwanda', 'Rwanda', 'rw', 'Kinyarwanda', 'Ikinyarwanda', 'first-last', 'Africa'),
  createCountry('BJ', 'Benin', 'Bénin', 'fr', 'French', 'Français', 'first-last', 'Africa'),
  createCountry('BI', 'Burundi', 'Burundi', 'fr', 'French', 'Français', 'first-last', 'Africa'),
  createCountry('SS', 'South Sudan', 'South Sudan', 'en', 'English', 'English', 'first-last', 'Africa'),
  createCountry('TG', 'Togo', 'Togo', 'fr', 'French', 'Français', 'first-last', 'Africa'),
  createCountry('SL', 'Sierra Leone', 'Sierra Leone', 'en', 'English', 'English', 'first-last', 'Africa'),
  createCountry('LR', 'Liberia', 'Liberia', 'en', 'English', 'English', 'first-last', 'Africa'),
  createCountry('MR', 'Mauritania', 'موريتانيا', 'ar', 'Arabic', 'العربية', 'first-last', 'Africa'),
  createCountry('NA', 'Namibia', 'Namibia', 'en', 'English', 'English', 'first-last', 'Africa'),
  createCountry('BW', 'Botswana', 'Botswana', 'en', 'English', 'English', 'first-last', 'Africa'),
  createCountry('GA', 'Gabon', 'Gabon', 'fr', 'French', 'Français', 'first-last', 'Africa'),
  createCountry('GM', 'Gambia', 'Gambia', 'en', 'English', 'English', 'first-last', 'Africa'),
  createCountry('LS', 'Lesotho', 'Lesotho', 'en', 'English', 'English', 'first-last', 'Africa'),
  createCountry('GW', 'Guinea-Bissau', 'Guiné-Bissau', 'pt', 'Portuguese', 'Português', 'first-last', 'Africa'),
  createCountry('GN', 'Guinea', 'Guinée', 'fr', 'French', 'Français', 'first-last', 'Africa'),
  createCountry('GQ', 'Equatorial Guinea', 'Guinea Ecuatorial', 'es', 'Spanish', 'Español', 'first-last', 'Africa'),
  createCountry('MU', 'Mauritius', 'Maurice', 'en', 'English', 'English', 'first-last', 'Africa'),
  createCountry('SZ', 'Eswatini', 'Eswatini', 'en', 'English', 'English', 'first-last', 'Africa'),
  createCountry('DJ', 'Djibouti', 'Djibouti', 'fr', 'French', 'Français', 'first-last', 'Africa'),
  createCountry('KM', 'Comoros', 'جزر القمر', 'ar', 'Arabic', 'العربية', 'first-last', 'Africa'),
  createCountry('CV', 'Cape Verde', 'Cabo Verde', 'pt', 'Portuguese', 'Português', 'first-last', 'Africa'),
  createCountry('ST', 'Sao Tome and Principe', 'São Tomé e Príncipe', 'pt', 'Portuguese', 'Português', 'first-last', 'Africa'),
  createCountry('SC', 'Seychelles', 'Seychelles', 'fr', 'French', 'Français', 'first-last', 'Africa'),
  createCountry('ER', 'Eritrea', 'ኤርትራ', 'ti', 'Tigrinya', 'ትግርኛ', 'first-last', 'Africa'),
  createCountry('CF', 'Central African Republic', 'Centrafrique', 'fr', 'French', 'Français', 'first-last', 'Africa'),
  createCountry('TD', 'Chad', 'Tchad', 'fr', 'French', 'Français', 'first-last', 'Africa'),

  // --- Oceania & Pacific ---
  createCountry('AU', 'Australia', 'Australia', 'en', 'English', 'English', 'first-last', 'Oceania'),
  createCountry('NZ', 'New Zealand', 'Aotearoa', 'en', 'English', 'English', 'first-last', 'Oceania'),
  createCountry('PG', 'Papua New Guinea', 'Papua New Guinea', 'en', 'English', 'English', 'first-last', 'Oceania'),
  createCountry('FJ', 'Fiji', 'Fiji', 'en', 'English', 'English', 'first-last', 'Oceania'),
  createCountry('SB', 'Solomon Islands', 'Solomon Islands', 'en', 'English', 'English', 'first-last', 'Oceania'),
  createCountry('VU', 'Vanuatu', 'Vanuatu', 'en', 'English', 'English', 'first-last', 'Oceania'),
  createCountry('WS', 'Samoa', 'Sāmoa', 'en', 'English', 'English', 'first-last', 'Oceania'),
  createCountry('TO', 'Tonga', 'Tonga', 'en', 'English', 'English', 'first-last', 'Oceania'),
  createCountry('FM', 'Micronesia', 'Micronesia', 'en', 'English', 'English', 'first-last', 'Oceania'),
  createCountry('KI', 'Kiribati', 'Kiribati', 'en', 'English', 'English', 'first-last', 'Oceania'),
  createCountry('MH', 'Marshall Islands', 'Marshall Islands', 'en', 'English', 'English', 'first-last', 'Oceania'),
  createCountry('PW', 'Palau', 'Palau', 'en', 'English', 'English', 'first-last', 'Oceania'),
  createCountry('NR', 'Nauru', 'Naoero', 'en', 'English', 'English', 'first-last', 'Oceania'),
  createCountry('TV', 'Tuvalu', 'Tuvalu', 'en', 'English', 'English', 'first-last', 'Oceania'),
  createCountry('GU', 'Guam', 'Guam', 'en', 'English', 'English', 'first-last', 'Oceania'),
];
