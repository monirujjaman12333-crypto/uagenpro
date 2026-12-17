import { auth } from '../lib/firebase';

/** Cloudflare Worker route that generates landing pages with AI (see worker.js). */
export const AI_API_BASE = 'https://api.uagenpro.cv';

export interface AiQuota {
  used: number;
  limit: number;
}

export class AiApiError extends Error {
  status: number;
  quota?: AiQuota;
  constructor(status: number, message: string, quota?: AiQuota) {
    super(message);
    this.status = status;
    this.quota = quota;
  }
}

async function authHeaders(): Promise<Record<string, string>> {
  const user = auth.currentUser;
  if (!user) throw new AiApiError(401, 'Please log in first.');
  const token = await user.getIdToken();
  return { Authorization: `Bearer ${token}` };
}

async function readError(res: Response): Promise<AiApiError> {
  let message = `Request failed (${res.status}).`;
  let quota: AiQuota | undefined;
  try {
    const j = await res.json();
    if (j && typeof j.error === 'string') message = j.error;
    if (j && typeof j.used === 'number' && typeof j.limit === 'number') {
      quota = { used: j.used, limit: j.limit };
    }
  } catch {
    /* ignore */
  }
  return new AiApiError(res.status, message, quota);
}

/** Today's AI usage of the logged in user. */
export async function fetchQuota(): Promise<AiQuota> {
  const res = await fetch(`${AI_API_BASE}/quota`, { headers: await authHeaders() });
  if (!res.ok) throw await readError(res);
  const j = await res.json();
  return { used: Number(j.used) || 0, limit: Number(j.limit) || 0 };
}

function textFromEvent(data: string): string {
  try {
    const j = JSON.parse(data);
    const choice = j?.choices?.[0];
    const piece = choice?.delta?.content ?? choice?.text ?? j?.response;
    return typeof piece === 'string' ? piece : '';
  } catch {
    return '';
  }
}

export interface StreamOptions {
  prompt: string;
  /** Pass the current page HTML to EDIT it instead of creating a new page. */
  currentHtml?: string;
  /** Optional reference image as a data URL. */
  image?: string;
  signal?: AbortSignal;
  /** Called (throttled) with all text received so far. */
  onText: (textSoFar: string) => void;
}

/** Calls the Worker and streams the model output. Resolves with the full raw text. */
export async function streamLandingPage(
  opts: StreamOptions
): Promise<{ raw: string; quota: AiQuota | null }> {
  const res = await fetch(`${AI_API_BASE}/generate`, {
    method: 'POST',
    headers: { ...(await authHeaders()), 'Content-Type': 'application/json' },
    body: JSON.stringify({ prompt: opts.prompt, currentHtml: opts.currentHtml || '', image: opts.image || '' }),
    signal: opts.signal,
  });
  if (!res.ok) throw await readError(res);
  if (!res.body) throw new AiApiError(502, 'The AI service returned an empty response.');

  const used = Number(res.headers.get('X-Usage-Used'));
  const limit = Number(res.headers.get('X-Usage-Limit'));
  const quota = used >= 0 && limit > 0 ? { used, limit } : null;

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  let raw = '';
  let lastEmit = 0;

  const handleLine = (line: string) => {
    const trimmed = line.trim();
    if (!trimmed.startsWith('data:')) return;
    const data = trimmed.slice(5).trim();
    if (!data || data === '[DONE]') return;
    raw += textFromEvent(data);
  };

  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split('\n');
    buffer = lines.pop() ?? '';
    lines.forEach(handleLine);

    const now = Date.now();
    if (now - lastEmit > 150) {
      lastEmit = now;
      opts.onText(raw);
    }
  }
  if (buffer) handleLine(buffer);
  opts.onText(raw);

  return { raw, quota };
}

/**
 * Pulls the HTML document out of the model output (removes ``` fences, <think> blocks and any
 * text before/after the document). `complete` is false when the output was cut off.
 */
export function extractHtml(raw: string): { html: string; complete: boolean } {
  let text = raw.replace(/<think>[\s\S]*?<\/think>/gi, '').trim();
  text = text.replace(/```[a-zA-Z]*\s*/g, '').replace(/```/g, '');

  const startMatch = text.search(/<!doctype html|<html[\s>]/i);
  if (startMatch === -1) return { html: '', complete: false };
  text = text.slice(startMatch);

  const endIdx = text.toLowerCase().lastIndexOf('</html>');
  if (endIdx !== -1) {
    return { html: text.slice(0, endIdx + 7).trim(), complete: true };
  }
  // cut off: close the document so the browser can still show it
  return { html: `${text.trim()}\n</body>\n</html>`, complete: false };
}

export function titleFromHtml(html: string): string {
  try {
    const doc = new DOMParser().parseFromString(html, 'text/html');
    return (doc.querySelector('title')?.textContent || '').trim().slice(0, 120);
  } catch {
    return '';
  }
}

/** True for a normal web link (https or http). */
export function isValidCtaUrl(value: string): boolean {
  try {
    const u = new URL(value);
    return u.protocol === 'https:' || u.protocol === 'http:';
  } catch {
    return false;
  }
}

/** Builds the preview HTML: same CTA replacement the live page gets. */
export function applyCtaForPreview(html: string, cta: string): string {
  if (!html) return '';
  try {
    const doc = new DOMParser().parseFromString(html, 'text/html');
    doc.querySelectorAll('a').forEach((a) => {
      const href = a.getAttribute('href') || '';
      const isCta = a.classList.contains('cta') || (href && !href.startsWith('#'));
      if (cta && isCta) a.setAttribute('href', cta);
      a.setAttribute('target', '_blank');
      a.setAttribute('rel', 'noopener');
    });
    return `<!DOCTYPE html>\n${doc.documentElement.outerHTML}`;
  } catch {
    return html;
  }
}

/** Shrinks an uploaded image to a small JPEG data URL before sending it to the AI. */
export async function fileToReferenceImage(file: File): Promise<string> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, 1024 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas not available');
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return canvas.toDataURL('image/jpeg', 0.8);
}
