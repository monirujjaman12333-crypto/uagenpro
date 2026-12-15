export interface CountryInfo {
  code: string; // ISO 2 code (e.g. US, BD, GB)
  name: string;
  dialCode: string; // e.g. +1, +880
  flag: string; // Emoji flag
  formatTemplate?: string; // Optional custom format
  areaCodes?: string[]; // Typical area or mobile operator codes
}

export interface GeneratedPhoneNumber {
  id: string;
  index: number;
  countryCode: string;
  countryName: string;
  flag: string;
  dialCode: string;
  rawNumber: string;
  formattedNumber: string;
}

export const COUNTRIES: CountryInfo[] = [
  {
    code: 'US',
    name: 'United States of America',
    dialCode: '+1',
    flag: '🇺🇸',
    areaCodes: ['202', '212', '305', '415', '650', '702', '312', '713', '404', '206', '512', '617', '786', '347', '917', '408', '818', '949', '619', '310'],
    formatTemplate: '+1 ({area})-{p1}-{p2}'
  },
  {
    code: 'GB',
    name: 'United Kingdom',
    dialCode: '+44',
    flag: '🇬🇧',
    areaCodes: ['7911', '7700', '7821', '7401', '7502', '7398', '7109', '7984', '7765'],
    formatTemplate: '+44 {area} {p2}'
  },
  {
    code: 'CA',
    name: 'Canada',
    dialCode: '+1',
    flag: '🇨🇦',
    areaCodes: ['416', '604', '514', '403', '613', '905', '780', '587', '250', '306'],
    formatTemplate: '+1 ({area})-{p1}-{p2}'
  },
  {
    code: 'BD',
    name: 'Bangladesh',
    dialCode: '+880',
    flag: '🇧🇩',
    areaCodes: ['17', '18', '19', '16', '13', '14', '15'],
    formatTemplate: '+880 {area}{p1}-{p2}'
  },
  {
    code: 'IN',
    name: 'India',
    dialCode: '+91',
    flag: '🇮🇳',
    areaCodes: ['98', '97', '96', '94', '91', '88', '87', '70', '79', '80'],
    formatTemplate: '+91 {area}{p1} {p2}'
  },
  {
    code: 'DE',
    name: 'Germany',
    dialCode: '+49',
    flag: '🇩🇪',
    areaCodes: ['151', '160', '170', '171', '175', '152', '162', '172', '173', '174'],
    formatTemplate: '+49 {area} {p1}{p2}'
  },
  {
    code: 'FR',
    name: 'France',
    dialCode: '+33',
    flag: '🇫🇷',
    areaCodes: ['6', '7'],
    formatTemplate: '+33 {area} {p1} {p2}'
  },
  {
    code: 'AU',
    name: 'Australia',
    dialCode: '+61',
    flag: '🇦🇺',
    areaCodes: ['412', '423', '434', '445', '456', '467', '478', '489', '490'],
    formatTemplate: '+61 {area} {p1} {p2}'
  },
  {
    code: 'AF',
    name: 'Afghanistan',
    dialCode: '+93',
    flag: '🇦🇫',
    areaCodes: ['70', '77', '78', '79'],
    formatTemplate: '+93 {area} {p1} {p2}'
  },
  {
    code: 'AL',
    name: 'Albania',
    dialCode: '+355',
    flag: '🇦🇱',
    areaCodes: ['67', '68', '69'],
    formatTemplate: '+355 {area} {p1} {p2}'
  },
  {
    code: 'DZ',
    name: 'Algeria',
    dialCode: '+213',
    flag: '🇩🇿',
    areaCodes: ['55', '56', '66', '77'],
    formatTemplate: '+213 {area} {p1} {p2}'
  },
  {
    code: 'AD',
    name: 'Andorra',
    dialCode: '+376',
    flag: '🇦🇩',
    areaCodes: ['3', '6', '8'],
    formatTemplate: '+376 {area}{p1} {p2}'
  },
  {
    code: 'AO',
    name: 'Angola',
    dialCode: '+244',
    flag: '🇦🇴',
    areaCodes: ['92', '93', '94', '99'],
    formatTemplate: '+244 {area} {p1} {p2}'
  },
  {
    code: 'AG',
    name: 'Antigua and Barbuda',
    dialCode: '+1-268',
    flag: '🇦🇬',
    areaCodes: ['464', '720', '721', '723', '724'],
    formatTemplate: '+1 (268) {p1}-{p2}'
  },
  {
    code: 'AR',
    name: 'Argentina',
    dialCode: '+54',
    flag: '🇦🇷',
    areaCodes: ['11', '351', '341', '221'],
    formatTemplate: '+54 9 {area} {p1}-{p2}'
  },
  {
    code: 'AM',
    name: 'Armenia',
    dialCode: '+374',
    flag: '🇦🇲',
    areaCodes: ['77', '91', '93', '94', '98'],
    formatTemplate: '+374 {area} {p1} {p2}'
  },
  {
    code: 'AT',
    name: 'Austria',
    dialCode: '+43',
    flag: '🇦🇹',
    areaCodes: ['650', '660', '664', '676', '699'],
    formatTemplate: '+43 {area} {p1}{p2}'
  },
  {
    code: 'AZ',
    name: 'Azerbaijan',
    dialCode: '+994',
    flag: '🇦🇿',
    areaCodes: ['50', '51', '55', '70', '77'],
    formatTemplate: '+994 {area} {p1} {p2}'
  },
  {
    code: 'BH',
    name: 'Bahrain',
    dialCode: '+973',
    flag: '🇧🇭',
    areaCodes: ['33', '34', '36', '39', '66'],
    formatTemplate: '+973 {area}{p1} {p2}'
  },
  {
    code: 'BE',
    name: 'Belgium',
    dialCode: '+32',
    flag: '🇧🇪',
    areaCodes: ['470', '471', '472', '484', '485', '486'],
    formatTemplate: '+32 {area} {p1} {p2}'
  },
  {
    code: 'BR',
    name: 'Brazil',
    dialCode: '+55',
    flag: '🇧🇷',
    areaCodes: ['11', '21', '31', '41', '51', '61', '71', '81', '85'],
    formatTemplate: '+55 ({area}) 9{p1}-{p2}'
  },
  {
    code: 'BG',
    name: 'Bulgaria',
    dialCode: '+359',
    flag: '🇧🇬',
    areaCodes: ['87', '88', '89'],
    formatTemplate: '+359 {area} {p1} {p2}'
  },
  {
    code: 'CL',
    name: 'Chile',
    dialCode: '+56',
    flag: '🇨🇱',
    areaCodes: ['9'],
    formatTemplate: '+56 {area} {p1} {p2}'
  },
  {
    code: 'CN',
    name: 'China',
    dialCode: '+86',
    flag: '🇨🇳',
    areaCodes: ['138', '139', '150', '188', '133', '189'],
    formatTemplate: '+86 {area} {p1} {p2}'
  },
  {
    code: 'CO',
    name: 'Colombia',
    dialCode: '+57',
    flag: '🇨🇴',
    areaCodes: ['300', '310', '315', '320'],
    formatTemplate: '+57 {area} {p1} {p2}'
  },
  {
    code: 'CR',
    name: 'Costa Rica',
    dialCode: '+506',
    flag: '🇨🇷',
    areaCodes: ['83', '87', '88', '70'],
    formatTemplate: '+506 {area}{p1}-{p2}'
  },
  {
    code: 'HR',
    name: 'Croatia',
    dialCode: '+385',
    flag: '🇭🇷',
    areaCodes: ['91', '92', '95', '98'],
    formatTemplate: '+385 {area} {p1} {p2}'
  },
  {
    code: 'CY',
    name: 'Cyprus',
    dialCode: '+357',
    flag: '🇨🇾',
    areaCodes: ['96', '97', '99'],
    formatTemplate: '+357 {area} {p1}{p2}'
  },
  {
    code: 'CZ',
    name: 'Czech Republic',
    dialCode: '+420',
    flag: '🇨🇿',
    areaCodes: ['601', '602', '721', '773', '777'],
    formatTemplate: '+420 {area} {p1} {p2}'
  },
  {
    code: 'DK',
    name: 'Denmark',
    dialCode: '+45',
    flag: '🇩🇰',
    areaCodes: ['20', '30', '40', '50', '60'],
    formatTemplate: '+45 {area} {p1} {p2}'
  },
  {
    code: 'EG',
    name: 'Egypt',
    dialCode: '+20',
    flag: '🇪🇬',
    areaCodes: ['10', '11', '12', '15'],
    formatTemplate: '+20 {area}{p1} {p2}'
  },
  {
    code: 'EE',
    name: 'Estonia',
    dialCode: '+372',
    flag: '🇪🇪',
    areaCodes: ['50', '51', '52', '55', '58'],
    formatTemplate: '+372 {area}{p1} {p2}'
  },
  {
    code: 'FI',
    name: 'Finland',
    dialCode: '+358',
    flag: '🇫🇮',
    areaCodes: ['40', '41', '44', '45', '50'],
    formatTemplate: '+358 {area} {p1} {p2}'
  },
  {
    code: 'GE',
    name: 'Georgia',
    dialCode: '+995',
    flag: '🇬🇪',
    areaCodes: ['555', '577', '599', '591'],
    formatTemplate: '+995 {area} {p1} {p2}'
  },
  {
    code: 'GH',
    name: 'Ghana',
    dialCode: '+233',
    flag: '🇬🇭',
    areaCodes: ['24', '54', '55', '20', '50'],
    formatTemplate: '+233 {area} {p1} {p2}'
  },
  {
    code: 'GR',
    name: 'Greece',
    dialCode: '+30',
    flag: '🇬🇷',
    areaCodes: ['693', '694', '697', '698'],
    formatTemplate: '+30 {area} {p1} {p2}'
  },
  {
    code: 'HK',
    name: 'Hong Kong',
    dialCode: '+852',
    flag: '🇭🇰',
    areaCodes: ['5', '6', '9'],
    formatTemplate: '+852 {area}{p1} {p2}'
  },
  {
    code: 'HU',
    name: 'Hungary',
    dialCode: '+36',
    flag: '🇭🇺',
    areaCodes: ['20', '30', '70'],
    formatTemplate: '+36 {area} {p1} {p2}'
  },
  {
    code: 'IS',
    name: 'Iceland',
    dialCode: '+354',
    flag: '🇮🇸',
    areaCodes: ['6', '7', '8'],
    formatTemplate: '+354 {area}{p1} {p2}'
  },
  {
    code: 'ID',
    name: 'Indonesia',
    dialCode: '+62',
    flag: '🇮🇩',
    areaCodes: ['812', '813', '821', '857', '878'],
    formatTemplate: '+62 {area}-{p1}-{p2}'
  },
  {
    code: 'IE',
    name: 'Ireland',
    dialCode: '+353',
    flag: '🇮🇪',
    areaCodes: ['83', '85', '86', '87', '89'],
    formatTemplate: '+353 {area} {p1} {p2}'
  },
  {
    code: 'IL',
    name: 'Israel',
    dialCode: '+972',
    flag: '🇮🇱',
    areaCodes: ['50', '52', '53', '54', '58'],
    formatTemplate: '+972 {area}-{p1}-{p2}'
  },
  {
    code: 'IT',
    name: 'Italy',
    dialCode: '+39',
    flag: '🇮🇹',
    areaCodes: ['320', '330', '340', '347', '366', '380'],
    formatTemplate: '+39 {area} {p1}{p2}'
  },
  {
    code: 'JP',
    name: 'Japan',
    dialCode: '+81',
    flag: '🇯🇵',
    areaCodes: ['70', '80', '90'],
    formatTemplate: '+81 {area}-{p1}-{p2}'
  },
  {
    code: 'JO',
    name: 'Jordan',
    dialCode: '+962',
    flag: '🇯🇴',
    areaCodes: ['77', '78', '79'],
    formatTemplate: '+962 {area} {p1} {p2}'
  },
  {
    code: 'KZ',
    name: 'Kazakhstan',
    dialCode: '+7',
    flag: '🇰🇿',
    areaCodes: ['701', '702', '775', '777', '778'],
    formatTemplate: '+7 ({area}) {p1}-{p2}'
  },
  {
    code: 'KE',
    name: 'Kenya',
    dialCode: '+254',
    flag: '🇰🇪',
    areaCodes: ['710', '722', '733', '790'],
    formatTemplate: '+254 {area} {p1}{p2}'
  },
  {
    code: 'KW',
    name: 'Kuwait',
    dialCode: '+965',
    flag: '🇰🇼',
    areaCodes: ['5', '6', '9'],
    formatTemplate: '+965 {area}{p1} {p2}'
  },
  {
    code: 'LV',
    name: 'Latvia',
    dialCode: '+371',
    flag: '🇱🇻',
    areaCodes: ['2', '26', '29'],
    formatTemplate: '+371 {area}{p1} {p2}'
  },
  {
    code: 'LB',
    name: 'Lebanon',
    dialCode: '+961',
    flag: '🇱🇧',
    areaCodes: ['3', '70', '71', '76', '81'],
    formatTemplate: '+961 {area} {p1} {p2}'
  },
  {
    code: 'LT',
    name: 'Lithuania',
    dialCode: '+370',
    flag: '🇱🇹',
    areaCodes: ['60', '61', '67', '68'],
    formatTemplate: '+370 {area} {p1} {p2}'
  },
  {
    code: 'LU',
    name: 'Luxembourg',
    dialCode: '+352',
    flag: '🇱🇺',
    areaCodes: ['621', '661', '691'],
    formatTemplate: '+352 {area} {p1} {p2}'
  },
  {
    code: 'MY',
    name: 'Malaysia',
    dialCode: '+60',
    flag: '🇲🇾',
    areaCodes: ['12', '13', '14', '16', '17', '18', '19'],
    formatTemplate: '+60 {area}-{p1} {p2}'
  },
  {
    code: 'MX',
    name: 'Mexico',
    dialCode: '+52',
    flag: '🇲🇽',
    areaCodes: ['55', '81', '33', '222', '442', '664', '998'],
    formatTemplate: '+52 {area} {p1} {p2}'
  },
  {
    code: 'MA',
    name: 'Morocco',
    dialCode: '+212',
    flag: '🇲🇦',
    areaCodes: ['6', '7'],
    formatTemplate: '+212 {area}{p1}-{p2}'
  },
  {
    code: 'NL',
    name: 'Netherlands',
    dialCode: '+31',
    flag: '🇳🇱',
    areaCodes: ['6'],
    formatTemplate: '+31 {area} {p1}{p2}'
  },
  {
    code: 'NZ',
    name: 'New Zealand',
    dialCode: '+64',
    flag: '🇳🇿',
    areaCodes: ['21', '22', '27'],
    formatTemplate: '+64 {area} {p1} {p2}'
  },
  {
    code: 'NG',
    name: 'Nigeria',
    dialCode: '+234',
    flag: '🇳🇬',
    areaCodes: ['803', '802', '805', '809', '703', '706', '813'],
    formatTemplate: '+234 {area} {p1} {p2}'
  },
  {
    code: 'NO',
    name: 'Norway',
    dialCode: '+47',
    flag: '🇳🇴',
    areaCodes: ['4', '9'],
    formatTemplate: '+47 {area}{p1} {p2}'
  },
  {
    code: 'OM',
    name: 'Oman',
    dialCode: '+968',
    flag: '🇴🇲',
    areaCodes: ['9', '7'],
    formatTemplate: '+968 {area}{p1} {p2}'
  },
  {
    code: 'PK',
    name: 'Pakistan',
    dialCode: '+92',
    flag: '🇵🇰',
    areaCodes: ['300', '301', '312', '321', '333', '345'],
    formatTemplate: '+92 {area} {p1}{p2}'
  },
  {
    code: 'PA',
    name: 'Panama',
    dialCode: '+507',
    flag: '🇵🇦',
    areaCodes: ['6'],
    formatTemplate: '+507 {area}{p1}-{p2}'
  },
  {
    code: 'PE',
    name: 'Peru',
    dialCode: '+51',
    flag: '🇵🇪',
    areaCodes: ['91', '92', '93', '94', '95', '98', '99'],
    formatTemplate: '+51 {area} {p1} {p2}'
  },
  {
    code: 'PH',
    name: 'Philippines',
    dialCode: '+63',
    flag: '🇵🇭',
    areaCodes: ['917', '918', '922', '905', '927', '939'],
    formatTemplate: '+63 {area} {p1} {p2}'
  },
  {
    code: 'PL',
    name: 'Poland',
    dialCode: '+48',
    flag: '🇵🇱',
    areaCodes: ['50', '51', '53', '60', '66', '69', '72', '79', '88'],
    formatTemplate: '+48 {area}{p1} {p2}'
  },
  {
    code: 'PT',
    name: 'Portugal',
    dialCode: '+351',
    flag: '🇵🇹',
    areaCodes: ['91', '92', '93', '96'],
    formatTemplate: '+351 {area} {p1} {p2}'
  },
  {
    code: 'QA',
    name: 'Qatar',
    dialCode: '+974',
    flag: '🇶🇦',
    areaCodes: ['33', '55', '66', '77'],
    formatTemplate: '+974 {area}{p1} {p2}'
  },
  {
    code: 'RO',
    name: 'Romania',
    dialCode: '+40',
    flag: '🇷🇴',
    areaCodes: ['72', '73', '74', '75', '76', '78'],
    formatTemplate: '+40 {area} {p1} {p2}'
  },
  {
    code: 'RU',
    name: 'Russia',
    dialCode: '+7',
    flag: '🇷🇺',
    areaCodes: ['912', '916', '926', '936', '985', '999'],
    formatTemplate: '+7 ({area}) {p1}-{p2}'
  },
  {
    code: 'SA',
    name: 'Saudi Arabia',
    dialCode: '+966',
    flag: '🇸🇦',
    areaCodes: ['50', '53', '54', '55', '56', '58', '59'],
    formatTemplate: '+966 {area} {p1} {p2}'
  },
  {
    code: 'RS',
    name: 'Serbia',
    dialCode: '+381',
    flag: '🇷🇸',
    areaCodes: ['60', '61', '62', '63', '64', '65'],
    formatTemplate: '+381 {area} {p1} {p2}'
  },
  {
    code: 'SG',
    name: 'Singapore',
    dialCode: '+65',
    flag: '🇸🇬',
    areaCodes: ['8', '9'],
    formatTemplate: '+65 {area}{p1} {p2}'
  },
  {
    code: 'SK',
    name: 'Slovakia',
    dialCode: '+421',
    flag: '🇸🇰',
    areaCodes: ['901', '905', '910', '940'],
    formatTemplate: '+421 {area} {p1} {p2}'
  },
  {
    code: 'SI',
    name: 'Slovenia',
    dialCode: '+386',
    flag: '🇸🇮',
    areaCodes: ['31', '40', '41', '51', '64'],
    formatTemplate: '+386 {area} {p1} {p2}'
  },
  {
    code: 'ZA',
    name: 'South Africa',
    dialCode: '+27',
    flag: '🇿🇦',
    areaCodes: ['71', '72', '73', '74', '76', '79', '82', '83'],
    formatTemplate: '+27 {area} {p1} {p2}'
  },
  {
    code: 'KR',
    name: 'South Korea',
    dialCode: '+82',
    flag: '🇰🇷',
    areaCodes: ['10', '11', '16', '17', '19'],
    formatTemplate: '+82 {area}-{p1}-{p2}'
  },
  {
    code: 'ES',
    name: 'Spain',
    dialCode: '+34',
    flag: '🇪🇸',
    areaCodes: ['6', '7'],
    formatTemplate: '+34 {area}{p1} {p2}'
  },
  {
    code: 'SE',
    name: 'Sweden',
    dialCode: '+46',
    flag: '🇸🇪',
    areaCodes: ['70', '72', '73', '76', '79'],
    formatTemplate: '+46 {area} {p1} {p2}'
  },
  {
    code: 'CH',
    name: 'Switzerland',
    dialCode: '+41',
    flag: '🇨🇭',
    areaCodes: ['76', '77', '78', '79'],
    formatTemplate: '+41 {area} {p1} {p2}'
  },
  {
    code: 'TW',
    name: 'Taiwan',
    dialCode: '+886',
    flag: '🇹🇼',
    areaCodes: ['912', '920', '932', '955', '970'],
    formatTemplate: '+886 {area} {p1} {p2}'
  },
  {
    code: 'TH',
    name: 'Thailand',
    dialCode: '+66',
    flag: '🇹🇭',
    areaCodes: ['81', '82', '86', '89', '90', '95'],
    formatTemplate: '+66 {area} {p1} {p2}'
  },
  {
    code: 'TR',
    name: 'Turkey',
    dialCode: '+90',
    flag: '🇹🇷',
    areaCodes: ['532', '533', '542', '543', '505', '555'],
    formatTemplate: '+90 {area} {p1} {p2}'
  },
  {
    code: 'UA',
    name: 'Ukraine',
    dialCode: '+380',
    flag: '🇺🇦',
    areaCodes: ['50', '66', '67', '68', '73', '93', '97'],
    formatTemplate: '+380 {area} {p1} {p2}'
  },
  {
    code: 'AE',
    name: 'United Arab Emirates',
    dialCode: '+971',
    flag: '🇦🇪',
    areaCodes: ['50', '52', '54', '55', '56', '58'],
    formatTemplate: '+971 {area} {p1} {p2}'
  },
  {
    code: 'UY',
    name: 'Uruguay',
    dialCode: '+598',
    flag: '🇺🇾',
    areaCodes: ['94', '95', '98', '99'],
    formatTemplate: '+598 {area} {p1} {p2}'
  },
  {
    code: 'UZ',
    name: 'Uzbekistan',
    dialCode: '+998',
    flag: '🇺🇿',
    areaCodes: ['90', '91', '93', '94', '97', '99'],
    formatTemplate: '+998 {area} {p1} {p2}'
  },
  {
    code: 'VN',
    name: 'Vietnam',
    dialCode: '+84',
    flag: '🇻🇳',
    areaCodes: ['90', '91', '93', '94', '97', '98', '86', '88'],
    formatTemplate: '+84 {area} {p1} {p2}'
  },
  {
    code: 'YE',
    name: 'Yemen',
    dialCode: '+967',
    flag: '🇾🇪',
    areaCodes: ['71', '73', '77'],
    formatTemplate: '+967 {area} {p1} {p2}'
  }
];

// Helper to generate a random n-digit string
function randomDigits(length: number, avoidLeadingZero = false): string {
  let result = '';
  for (let i = 0; i < length; i++) {
    if (i === 0 && avoidLeadingZero) {
      result += Math.floor(Math.random() * 8 + 2).toString(); // 2-9
    } else {
      result += Math.floor(Math.random() * 10).toString();
    }
  }
  return result;
}

// Generate an individual phone number for a country
export function generateSinglePhoneNumber(country: CountryInfo, index: number): GeneratedPhoneNumber {
  const areaCodeList = country.areaCodes && country.areaCodes.length > 0
    ? country.areaCodes
    : ['20', '30', '40', '50', '70', '80'];
  
  const chosenArea = areaCodeList[Math.floor(Math.random() * areaCodeList.length)];
  const p1 = randomDigits(3, true);
  const p2 = randomDigits(4);

  let formattedNumber = '';

  if (country.code === 'US' || country.code === 'CA') {
    formattedNumber = `+1 (${chosenArea})-${p1}-${p2}`;
  } else if (country.code === 'BD') {
    const bdPrefix = randomDigits(2);
    const bdSubscriber = randomDigits(6);
    formattedNumber = `+880 ${chosenArea}${bdPrefix}-${bdSubscriber}`;
  } else if (country.formatTemplate) {
    formattedNumber = country.formatTemplate
      .replace('{area}', chosenArea)
      .replace('{p1}', p1)
      .replace('{p2}', p2);
  } else {
    formattedNumber = `${country.dialCode} ${chosenArea} ${p1} ${p2}`;
  }

  const rawNumber = formattedNumber.replace(/[^\d+]/g, '');

  return {
    id: `num-${Date.now()}-${index}-${Math.random().toString(36).substring(2, 7)}`,
    index,
    countryCode: country.code,
    countryName: country.name,
    flag: country.flag,
    dialCode: country.dialCode,
    rawNumber,
    formattedNumber,
  };
}

// Bulk generator
export function generatePhoneNumbers(country: CountryInfo, quantity: number): GeneratedPhoneNumber[] {
  const list: GeneratedPhoneNumber[] = [];
  const safeQty = Math.max(1, Math.min(100, quantity));

  for (let i = 1; i <= safeQty; i++) {
    list.push(generateSinglePhoneNumber(country, i));
  }

  return list;
}
