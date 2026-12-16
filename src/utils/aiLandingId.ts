import { LANDING_BASE_DOMAIN, RESERVED_SLUGS } from './shareLink';

const PROJECT_ID_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const SLUG_SUFFIX_ALPHABET = 'abcdefghjkmnpqrstuvwxyz23456789';

/**
 * Generates a cryptographically secure unique Project ID, e.g. LP-A82K91XQ.
 */
export function generateAiProjectId(): string {
  const bytes = new Uint8Array(8);
  crypto.getRandomValues(bytes);
  let code = '';
  for (let i = 0; i < bytes.length; i++) {
    code += PROJECT_ID_ALPHABET[bytes[i] % PROJECT_ID_ALPHABET.length];
  }
  return `LP-${code}`;
}

/**
 * Generates a cryptographically secure lowercase suffix for unique public slugs.
 */
export function generateUniqueSlugSuffix(length = 6): string {
  const bytes = new Uint8Array(length);
  crypto.getRandomValues(bytes);
  let out = '';
  for (let i = 0; i < length; i++) {
    out += SLUG_SUFFIX_ALPHABET[bytes[i] % SLUG_SUFFIX_ALPHABET.length];
  }
  return out;
}

/**
 * Generates a unique URL-safe slug like "walmart-gift-card-x82k91".
 */
export function buildUniqueAiSlug(offerName: string): string {
  const cleaned = (offerName || '')
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48)
    .replace(/-+$/g, '');

  const base = cleaned && !RESERVED_SLUGS.includes(cleaned) ? cleaned : 'landing-page';
  return `${base}-${generateUniqueSlugSuffix(6)}`;
}

/**
 * Canonical public URL on uagenpro.cv:
 * https://uagenpro.cv/p/<UNIQUE_SLUG>
 */
export function buildCanonicalAiPublicUrl(publicSlug: string): string {
  return `https://${LANDING_BASE_DOMAIN}/p/${publicSlug}`;
}

/**
 * Runtime preview URL that resolves on the current origin (AI Studio Preview or uagenpro.cv).
 */
export function buildPreviewOriginAiUrl(publicSlug: string): string {
  if (typeof window === 'undefined') {
    return buildCanonicalAiPublicUrl(publicSlug);
  }
  return `${window.location.origin}/p/${publicSlug}`;
}
