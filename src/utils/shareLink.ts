import { doc, getDoc, setDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '../lib/firebase';

// Readable alphabet (no 0/o/1/l/i) so IDs are easy to read out or paste.
const ID_ALPHABET = 'abcdefghjkmnpqrstuvwxyz23456789';
const ID_LENGTH = 10;

// Main site domain. Landing page links become  https://<page-name>[-<id>].<this domain>
// when the site is opened on this domain (needs the Cloudflare wildcard + Worker setup).
export const LANDING_BASE_DOMAIN = 'uagenpro.cv';
// Set to false to go back to path style links (/<page-name>/<id>) without touching anything else.
export const USE_SUBDOMAIN_LINKS = true;

/** If the current page is <label>.uagenpro.cv (not www) returns the label, otherwise null. */
export function getLandingHostLabel(): string | null {
  if (typeof window === 'undefined') return null;
  const host = window.location.hostname.toLowerCase();
  const suffix = `.${LANDING_BASE_DOMAIN}`;
  if (!host.endsWith(suffix)) return null;
  const label = host.slice(0, -suffix.length);
  if (!label || label === 'www' || label.includes('.')) return null;
  return label;
}

/** True when the app runs on the real site domain, so subdomain links will actually resolve. */
export function canUseSubdomainLinks(): boolean {
  if (!USE_SUBDOMAIN_LINKS || typeof window === 'undefined') return false;
  const host = window.location.hostname.toLowerCase();
  return host === LANDING_BASE_DOMAIN || host === `www.${LANDING_BASE_DOMAIN}`;
}

// First path segments the app already uses. A landing page name must never equal one of these.
export const RESERVED_SLUGS = ['tools', 'admin', 'login', 'view', 'p', 'assets', 'api', 'www'];

/** Turns a landing page title into a URL-friendly name, e.g. "Gift Card $500!" -> "gift-card-500". */
export function slugify(title: string): string {
  const slug = (title || '')
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40)
    .replace(/-+$/g, '');
  const result = slug || 'offer';
  return RESERVED_SLUGS.includes(result) ? `${result}-offer` : result;
}

/** Random, unguessable short id (10 chars from a 31-letter alphabet). */
export function generateShortId(): string {
  const bytes = new Uint8Array(ID_LENGTH);
  crypto.getRandomValues(bytes);
  let id = '';
  for (let i = 0; i < ID_LENGTH; i++) {
    id += ID_ALPHABET[bytes[i] % ID_ALPHABET.length];
  }
  return id;
}

/**
 * Returns the permanent short id for this (user, landing page) pair.
 * - Different user  -> different id
 * - Different page  -> different id
 * - Same user + same page -> always the same id (so links never change)
 */
export async function getOrCreateShortId(userId: string, offerId: string): Promise<string> {
  const overrideRef = doc(db, 'user_offers', `${userId}_${offerId}`);

  const existing = await getDoc(overrideRef);
  const existingId = existing.exists() ? existing.data().shortId : null;
  if (typeof existingId === 'string' && existingId.length > 0) {
    return existingId;
  }

  let lastError: unknown = null;
  for (let attempt = 0; attempt < 4; attempt++) {
    const shortId = generateShortId();
    try {
      // Create-only: the rules reject this if the id is already taken (collision).
      await setDoc(doc(db, 'short_links', shortId), {
        userId,
        offerId,
        createdAt: serverTimestamp(),
      });
      await setDoc(
        overrideRef,
        { userId, offerId, shortId, updatedAt: serverTimestamp() },
        { merge: true }
      );
      return shortId;
    } catch (err) {
      lastError = err;
    }
  }
  throw lastError ?? new Error('Could not create a short link');
}

/**
 * Admin / sub-admin links have NO unique id: just https://site/<page-name>.
 * The name is reserved for that page (first come, first served; a clash gets -2, -3 ...)
 * and stays the same afterwards.
 */
export async function getOrCreateAdminSlug(
  userId: string,
  offerId: string,
  title: string
): Promise<string> {
  const overrideRef = doc(db, 'user_offers', `${userId}_${offerId}`);

  const existing = await getDoc(overrideRef);
  const existingSlug = existing.exists() ? existing.data().adminSlug : null;
  if (typeof existingSlug === 'string' && existingSlug.length > 0) {
    return existingSlug;
  }

  const base = slugify(title);
  for (let n = 1; n <= 50; n++) {
    const candidate = n === 1 ? base : `${base}-${n}`;
    const taken = await getDoc(doc(db, 'admin_links', candidate));
    if (taken.exists()) continue;
    // If this write fails it is a real error (e.g. rules not published), so let it throw.
    await setDoc(doc(db, 'admin_links', candidate), {
      userId,
      offerId,
      createdAt: serverTimestamp(),
    });
    await setDoc(
      overrideRef,
      { userId, offerId, adminSlug: candidate, updatedAt: serverTimestamp() },
      { merge: true }
    );
    return candidate;
  }
  throw new Error('Could not find a free page name for this link');
}

/**
 * Public path for a landing page.
 *  - normal user: /<page-name>/<unique-id>
 *  - admin / sub-admin: /<page-name>
 */
export async function getPublicPath(
  userId: string,
  offerId: string,
  title: string,
  isAdminUser: boolean
): Promise<string> {
  if (isAdminUser) {
    const slug = await getOrCreateAdminSlug(userId, offerId, title);
    return `/${slug}`;
  }
  const shortId = await getOrCreateShortId(userId, offerId);
  return `/${slugify(title)}/${shortId}`;
}

/**
 * Final link to share:
 *  - subdomain style (when available):  https://gift-card-offer-k7x2m9qwr4.uagenpro.cv  (user)
 *                                       https://gift-card-offer.uagenpro.cv              (admin)
 *  - otherwise path style: https://<site>/<page-name>/<id>  or  https://<site>/<page-name>
 */
export async function getPublicUrl(
  userId: string,
  offerId: string,
  title: string,
  isAdminUser: boolean
): Promise<string> {
  const path = await getPublicPath(userId, offerId, title, isAdminUser);
  if (!canUseSubdomainLinks()) return `${window.location.origin}${path}`;
  // path is "/slug" (admin) or "/slug/id" (user) -> one hostname label "slug" or "slug-id"
  const label = path.replace(/^\//, '').replace('/', '-');
  return `https://${label}.${LANDING_BASE_DOMAIN}`;
}

/** Readable error text for toasts (shows the real reason instead of a generic failure). */
export function describeError(err: unknown): string {
  const e = err as { code?: string; message?: string };
  if (e?.code === 'permission-denied') {
    return 'Permission denied. Publish the latest firestore.rules in Firebase Console (Firestore > Rules).';
  }
  return e?.message || String(err);
}

/** Final public URL that visitors (and CPA networks) see: https://site/<page-name>/<unique-id> */
export function buildShareUrl(origin: string, title: string, shortId: string): string {
  return `${origin}/${slugify(title)}/${shortId}`;
}

/**
 * Copies text to the clipboard even when the text is produced asynchronously
 * (Safari only allows clipboard writes that start inside the click handler).
 */
export async function copyTextAsync(textPromise: Promise<string>): Promise<string> {
  try {
    const ClipboardItemCtor = (window as any).ClipboardItem;
    if (ClipboardItemCtor && navigator.clipboard && 'write' in navigator.clipboard) {
      const item = new ClipboardItemCtor({
        'text/plain': textPromise.then((t) => new Blob([t], { type: 'text/plain' })),
      });
      await (navigator.clipboard as any).write([item]);
      return await textPromise;
    }
  } catch {
    // fall through to the simple path
  }
  const text = await textPromise;
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    document.execCommand('copy');
    document.body.removeChild(ta);
  }
  return text;
}

/**
 * Public link of an AI-built page (user_sites / published_sites): https://<page-name>-<id>.uagenpro.cv
 * Only the <id> part (last 10 characters) is used to find the page, so the name part may change
 * without breaking older links.
 */
export function buildSiteUrl(siteId: string, title: string): string {
  return `https://${slugify(title)}-${siteId}.${LANDING_BASE_DOMAIN}`;
}
