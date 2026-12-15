/**
 * Client-side Name, Username, Email & Cryptographic Password Generator.
 * All generation runs strictly in the browser using window.crypto.getRandomValues().
 */

import { NAME_DATASETS, CountryNameDataset, NameLanguageMode } from './nameDataset';

export type { NameLanguageMode };
export type GenderOption = 'male' | 'female' | 'random';
export type UsernameStyle = 'name_numbers' | 'name_dot_name' | 'name_year' | 'random_mix';

export interface PasswordOptions {
  length: number;
  uppercase: boolean;
  lowercase: boolean;
  numbers: boolean;
  symbols: boolean;
  excludeSimilar: boolean;
}

export interface NameGeneratorConfig {
  countryCode: string; // ISO code (e.g., 'BD', 'US') or 'RANDOM'
  languageMode?: NameLanguageMode; // 'english' or 'native'
  gender: GenderOption;
  quantity: number; // 1 to 1000
  usernameStyle: UsernameStyle;
  passwordOptions: PasswordOptions;
  includeEmail: boolean;
  emailDomain: string;
}

export interface GeneratedIdentity {
  id: string;
  index: number;
  firstName: string;
  lastName: string;
  fullName: string;
  gender: 'male' | 'female';
  username: string;
  email?: string;
  password: string;
  countryCode: string;
  countryName: string;
  languageMode?: NameLanguageMode;
  languageLabel?: string;
  cardName?: string;
  siteUrl?: string;
  note?: string;
  savedHistoryId?: string;
}

export interface SavedIdentityCard {
  id: string;
  userId: string;
  cardName: string;
  siteUrl: string;
  email: string;
  note?: string;
  firstName: string;
  lastName: string;
  fullName: string;
  gender: 'male' | 'female';
  username: string;
  password: string;
  countryCode: string;
  countryName: string;
  savedAt: string;
  updatedAt: string;
}

const UPPERCASE_CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
const LOWERCASE_CHARS = 'abcdefghijklmnopqrstuvwxyz';
const NUMBER_CHARS = '0123456789';
const SYMBOL_CHARS = '&@$%';
const SIMILAR_CHARS_REGEX = /[0Ol1]/g;

/**
 * Unbiased cryptographically secure random integer in [0, max).
 * Uses rejection sampling over Uint32Array to avoid modulo bias.
 */
export function cryptoRandomInt(max: number): number {
  if (max <= 1) return 0;
  const cryptoObj = window.crypto;
  const range = 0x100000000; // 2^32
  const limit = range - (range % max);
  const buf = new Uint32Array(1);

  let value: number;
  do {
    cryptoObj.getRandomValues(buf);
    value = buf[0];
  } while (value >= limit);

  return value % max;
}

/**
 * Picks a random element from a non-empty array using cryptoRandomInt.
 */
function pickRandom<T>(items: T[]): T {
  return items[cryptoRandomInt(items.length)];
}

/**
 * Cryptographically shuffles an array in place (Fisher-Yates).
 */
function cryptoShuffle<T>(arr: T[]): T[] {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = cryptoRandomInt(i + 1);
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/**
 * Safely takes up to `count` user-perceived characters (grapheme clusters)
 * without splitting combining vowel signs/diacritics.
 */
function takeGraphemes(value: string, count: number): string {
  if (!value || count <= 0) return '';
  if (typeof Intl !== 'undefined' && 'Segmenter' in Intl) {
    const segmenter = new Intl.Segmenter(undefined, { granularity: 'grapheme' });
    const out: string[] = [];
    for (const seg of segmenter.segment(value)) {
      out.push(seg.segment);
      if (out.length >= count) break;
    }
    return out.join('');
  }
  return Array.from(value).slice(0, count).join('');
}

/**
 * Normalizes a name fragment for username/email use in either English ASCII
 * or the selected country's native language script.
 */
function normalizeForUsername(
  value: string,
  mode: NameLanguageMode = 'english',
  locale?: string
): string {
  if (mode === 'native') {
    let lower = value.normalize('NFC');
    try {
      lower = locale ? lower.toLocaleLowerCase(locale) : lower.toLowerCase();
    } catch {
      lower = lower.toLowerCase();
    }
    const cleaned = lower.replace(/[^\p{L}\p{M}\p{N}]/gu, '');
    if (cleaned.length > 0) return cleaned;
  }

  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');
}

/**
 * Generates a strong password using window.crypto.getRandomValues().
 * Guarantees at least one character from each enabled character set when length permits.
 */
export function generateSecurePassword(options: PasswordOptions): string {
  const length = Math.max(8, Math.min(32, Math.round(options.length)));

  const filterSet = (chars: string): string =>
    options.excludeSimilar ? chars.replace(SIMILAR_CHARS_REGEX, '') : chars;

  const activePools: string[] = [];
  if (options.uppercase) activePools.push(filterSet(UPPERCASE_CHARS));
  if (options.lowercase) activePools.push(filterSet(LOWERCASE_CHARS));
  if (options.numbers) activePools.push(filterSet(NUMBER_CHARS));
  if (options.symbols) activePools.push(filterSet(SYMBOL_CHARS));

  // Fallback to lowercase + numbers if every pool was somehow disabled
  const pools =
    activePools.filter((p) => p.length > 0).length > 0
      ? activePools.filter((p) => p.length > 0)
      : [filterSet(LOWERCASE_CHARS), filterSet(NUMBER_CHARS)];

  const combinedPool = pools.join('');
  const chars: string[] = [];

  // Ensure at least one character from each selected character class
  for (let i = 0; i < pools.length && chars.length < length; i++) {
    const pool = pools[i];
    chars.push(pool[cryptoRandomInt(pool.length)]);
  }

  // Fill remaining positions from the combined pool
  while (chars.length < length) {
    chars.push(combinedPool[cryptoRandomInt(combinedPool.length)]);
  }

  return cryptoShuffle(chars).join('');
}

/**
 * Generates a unique username derived from firstName and lastName in the chosen language.
 */
function generateUniqueUsername(
  firstName: string,
  lastName: string,
  style: UsernameStyle,
  usedUsernames: Set<string>,
  mode: NameLanguageMode = 'english',
  locale?: string
): string {
  const cleanFirst = normalizeForUsername(firstName, mode, locale) || 'user';
  const cleanLast = normalizeForUsername(lastName, mode, locale) || 'name';

  const resolveStyle = (): Exclude<UsernameStyle, 'random_mix'> => {
    if (style !== 'random_mix') return style;
    const styles: Exclude<UsernameStyle, 'random_mix'>[] = [
      'name_numbers',
      'name_dot_name',
      'name_year',
    ];
    return pickRandom(styles);
  };

  const chosenStyle = resolveStyle();

  const buildCandidate = (attempt: number): string => {
    const twoDigit = String(cryptoRandomInt(90) + 10);
    const threeFourDigit = String(cryptoRandomInt(9000) + 100);
    const year = String(1975 + cryptoRandomInt(33)); // 1975 - 2007

    if (chosenStyle === 'name_dot_name') {
      if (attempt === 0) return `${cleanFirst}.${cleanLast}`;
      if (attempt === 1) return `${cleanFirst}.${cleanLast}${twoDigit}`;
      return `${cleanFirst}.${cleanLast}${threeFourDigit}`;
    }

    if (chosenStyle === 'name_year') {
      if (attempt === 0) {
        return cryptoRandomInt(2) === 0
          ? `${cleanFirst}${year}`
          : `${cleanFirst}.${cleanLast}${year}`;
      }
      if (attempt === 1) return `${cleanFirst}${takeGraphemes(cleanLast, 3)}${year}`;
      return `${cleanFirst}${year}${twoDigit}`;
    }

    // Default: name_numbers
    if (attempt === 0) {
      return cryptoRandomInt(2) === 0
        ? `${cleanFirst}${threeFourDigit}`
        : `${cleanFirst}${takeGraphemes(cleanLast, 4)}${twoDigit}`;
    }
    return `${cleanFirst}${cleanLast}${threeFourDigit}`;
  };

  let attempt = 0;
  let candidate = buildCandidate(attempt);
  while (usedUsernames.has(candidate)) {
    attempt += 1;
    if (attempt > 8) {
      candidate = `${cleanFirst}.${cleanLast}${cryptoRandomInt(900000) + 100000}`;
    } else {
      candidate = buildCandidate(attempt);
    }
  }

  usedUsernames.add(candidate);
  return candidate;
}

/**
 * Generates a batch of 1–1000 identity records locally in the browser.
 * Guarantees no duplicate usernames within the generated batch.
 */
export function generateIdentities(config: NameGeneratorConfig): GeneratedIdentity[] {
  const safeQty = Math.max(1, Math.min(1000, Math.round(config.quantity) || 1));
  const usedUsernames = new Set<string>();
  const usedEmailLocals = new Set<string>();
  const cleanDomain = config.emailDomain.trim().toLowerCase().replace(/^@+/, '');
  const shouldIncludeEmail = config.includeEmail && cleanDomain.length > 0;
  const languageMode: NameLanguageMode = config.languageMode === 'native' ? 'native' : 'english';

  const selectedDataset: CountryNameDataset | null =
    config.countryCode === 'RANDOM'
      ? null
      : NAME_DATASETS.find((c) => c.code === config.countryCode) || NAME_DATASETS[0];

  const results: GeneratedIdentity[] = [];

  for (let i = 0; i < safeQty; i++) {
    const dataset = selectedDataset || pickRandom(NAME_DATASETS);
    const resolvedGender: 'male' | 'female' =
      config.gender === 'random'
        ? cryptoRandomInt(2) === 0
          ? 'male'
          : 'female'
        : config.gender;

    const firstPool = resolvedGender === 'male' ? dataset.maleFirst : dataset.femaleFirst;
    const firstEntry = pickRandom(firstPool);
    const lastEntry = pickRandom(dataset.lastNames);

    const firstName = languageMode === 'native' ? firstEntry.native : firstEntry.en;
    const lastName = languageMode === 'native' ? lastEntry.native : lastEntry.en;
    const fullName = `${firstName} ${lastName}`;

    const username = generateUniqueUsername(
      firstName,
      lastName,
      config.usernameStyle,
      usedUsernames,
      languageMode,
      dataset.nativeLanguageCode
    );

    const password = generateSecurePassword(config.passwordOptions);

    let email: string | undefined;
    if (shouldIncludeEmail) {
      const emailLocal =
        languageMode === 'english'
          ? username
          : generateUniqueUsername(
              firstEntry.en,
              lastEntry.en,
              config.usernameStyle,
              usedEmailLocals,
              'english'
            );
      email = `${emailLocal}@${cleanDomain}`;
    }

    results.push({
      id: `${Date.now()}-${i}-${cryptoRandomInt(1000000)}`,
      index: i + 1,
      firstName,
      lastName,
      fullName,
      gender: resolvedGender,
      username,
      email,
      password,
      countryCode: dataset.code,
      countryName: dataset.name,
      languageMode,
      languageLabel: languageMode === 'native' ? dataset.nativeLanguageName : 'English',
    });
  }

  return results;
}

/**
 * Formats a single identity row for clipboard copy.
 */
export function formatRowForCopy(item: GeneratedIdentity): string {
  const parts = [
    ...(item.cardName ? [`Card: ${item.cardName}`] : []),
    ...(item.note ? [`Note: ${item.note}`] : []),
    ...(item.siteUrl ? [`Site: ${item.siteUrl}`] : []),
    item.fullName,
    item.username,
    ...(item.email ? [item.email] : []),
    item.password,
    item.countryName,
  ];
  return parts.join(' | ');
}

/**
 * Formats all generated identities for "Copy All" (tab-separated with headers).
 */
export function formatAllForCopy(items: GeneratedIdentity[], includeEmail: boolean): string {
  const headers = [
    '#',
    'First Name',
    'Last Name',
    'Full Name',
    'Username',
    ...(includeEmail ? ['Email'] : []),
    'Password',
    'Country',
  ];
  const rows = items.map((item) =>
    [
      item.index,
      item.firstName,
      item.lastName,
      item.fullName,
      item.username,
      ...(includeEmail ? [item.email || ''] : []),
      item.password,
      item.countryName,
    ].join('\t')
  );
  return [headers.join('\t'), ...rows].join('\n');
}

function escapeCsvCell(value: string | number): string {
  const str = String(value);
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

/**
 * Exports generated identities to CSV string.
 */
export function exportIdentitiesToCSV(items: GeneratedIdentity[], includeEmail: boolean): string {
  const headers = [
    '#',
    'First Name',
    'Last Name',
    'Full Name',
    'Username',
    ...(includeEmail ? ['Email'] : []),
    'Password',
    'Country',
  ];
  const lines = items.map((item) =>
    [
      item.index,
      item.firstName,
      item.lastName,
      item.fullName,
      item.username,
      ...(includeEmail ? [item.email || ''] : []),
      item.password,
      item.countryName,
    ]
      .map(escapeCsvCell)
      .join(',')
  );
  return [headers.join(','), ...lines].join('\n');
}

/**
 * Exports generated identities to readable TXT string.
 */
export function exportIdentitiesToTXT(items: GeneratedIdentity[], includeEmail: boolean): string {
  return items
    .map((item) => {
      const fields = [
        `#${item.index}`,
        `Name: ${item.fullName}`,
        `Username: ${item.username}`,
        ...(includeEmail && item.email ? [`Email: ${item.email}`] : []),
        `Password: ${item.password}`,
        `Country: ${item.countryName}`,
      ];
      return fields.join(' | ');
    })
    .join('\n');
}

/**
 * Exports generated identities to formatted JSON string.
 */
export function exportIdentitiesToJSON(items: GeneratedIdentity[], includeEmail: boolean): string {
  const sanitized = items.map((item) => ({
    index: item.index,
    firstName: item.firstName,
    lastName: item.lastName,
    fullName: item.fullName,
    username: item.username,
    ...(includeEmail ? { email: item.email || '' } : {}),
    password: item.password,
    country: item.countryName,
  }));
  return JSON.stringify(sanitized, null, 2);
}

/**
 * Triggers a client-side file download via Blob URL.
 */
export function downloadTextFile(content: string, filename: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

/**
 * Formats an ISO date string into a readable date + time badge label.
 */
export function formatSavedDateTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleString(undefined, {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatSavedCardForCopy(card: SavedIdentityCard): string {
  const parts = [
    `Card: ${card.cardName}`,
    ...(card.note ? [`Note: ${card.note}`] : []),
    ...(card.siteUrl ? [`Site: ${card.siteUrl}`] : []),
    `Name: ${card.fullName}`,
    `Username: ${card.username}`,
    ...(card.email ? [`Email: ${card.email}`] : []),
    `Password: ${card.password}`,
    `Country: ${card.countryName}`,
    `Saved: ${formatSavedDateTime(card.savedAt)}`,
  ];
  return parts.join(' | ');
}

export function formatAllSavedForCopy(cards: SavedIdentityCard[]): string {
  const headers = [
    'Card Name',
    'Extra Note',
    'Site Link',
    'Email',
    'Full Name',
    'Username',
    'Password',
    'Country',
    'Saved Date',
  ];
  const rows = cards.map((card) =>
    [
      card.cardName,
      card.note || '',
      card.siteUrl,
      card.email,
      card.fullName,
      card.username,
      card.password,
      card.countryName,
      formatSavedDateTime(card.savedAt),
    ].join('\t')
  );
  return [headers.join('\t'), ...rows].join('\n');
}

export function exportSavedToCSV(cards: SavedIdentityCard[]): string {
  const headers = [
    'Card Name',
    'Extra Note',
    'Site Link',
    'Email',
    'First Name',
    'Last Name',
    'Full Name',
    'Username',
    'Password',
    'Country',
    'Saved Date',
  ];
  const lines = cards.map((card) =>
    [
      card.cardName,
      card.note || '',
      card.siteUrl,
      card.email,
      card.firstName,
      card.lastName,
      card.fullName,
      card.username,
      card.password,
      card.countryName,
      formatSavedDateTime(card.savedAt),
    ]
      .map(escapeCsvCell)
      .join(',')
  );
  return [headers.join(','), ...lines].join('\n');
}

export function exportSavedToTXT(cards: SavedIdentityCard[]): string {
  return cards.map(formatSavedCardForCopy).join('\n');
}

export function exportSavedToJSON(cards: SavedIdentityCard[]): string {
  return JSON.stringify(cards, null, 2);
}
