import { AiLandingImages } from '../types/aiLanding';

/**
 * Validates that a user-provided CTA/tracking URL is safe (only http/https or #anchor).
 */
export function sanitizeCtaUrl(url: string | undefined | null): string {
  const trimmed = (url || '').trim();
  if (!trimmed) return '#cta-placeholder';
  if (trimmed.startsWith('#')) return trimmed;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed.toString();
    }
  } catch {
    if (/^[a-z0-9.-]+\.[a-z]{2,}(\/.*)?$/i.test(trimmed)) {
      return `https://${trimmed}`;
    }
  }
  return '#cta-placeholder';
}

function escapeHtmlAttr(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

/**
 * Replaces {{IMAGE_1}}, {{IMAGE_2}}, {{IMAGE_3}}, {{HERO_IMAGE}}, {{BG_IMAGE}} tokens
 * with user-attached image data URLs.
 */
export function resolveImageTokens(markup: string, images: AiLandingImages): string {
  let out = markup || '';
  const list = images?.attachedImages || [];
  out = out.replace(/\{\{HERO_IMAGE\}\}/g, list[0] || '');
  out = out.replace(/\{\{BG_IMAGE\}\}/g, list[1] || list[0] || '');
  for (let i = 0; i < 5; i++) {
    const token = new RegExp(`\\{\\{IMAGE_${i + 1}\\}\\}`, 'g');
    const extraToken = new RegExp(`\\{\\{EXTRA_IMAGE_${i + 1}\\}\\}`, 'g');
    out = out.replace(token, list[i] || '').replace(extraToken, list[i] || '');
  }
  return out;
}

/**
 * Updates CTA links inside the generated HTML when the user supplies a real affiliate/destination URL.
 */
export function applyCtaUrlToHtml(rawHtml: string, ctaUrl: string): string {
  const safeUrl = sanitizeCtaUrl(ctaUrl);
  if (!rawHtml || safeUrl === '#cta-placeholder') return rawHtml;
  try {
    const parser = new DOMParser();
    const doc = parser.parseFromString(`<div id="__root">${rawHtml}</div>`, 'text/html');
    const root = doc.getElementById('__root');
    if (!root) return rawHtml;

    const anchors = root.querySelectorAll(
      'a.uagen-cta-btn, a[data-cta-placeholder="true"], a[href="#cta-placeholder"], a[href="#"]'
    );
    anchors.forEach((a) => {
      a.setAttribute('href', safeUrl);
      a.removeAttribute('data-cta-placeholder');
    });

    // If no placeholder anchors were matched, update primary non-hash buttons/links
    if (anchors.length === 0) {
      root.querySelectorAll('a[href]').forEach((a) => {
        const href = a.getAttribute('href') || '';
        if (!href.startsWith('#') || href === '#offer-claim') {
          a.setAttribute('href', safeUrl);
        }
      });
    }

    return root.innerHTML;
  } catch {
    return rawHtml;
  }
}

/**
 * Checks whether the HTML still contains placeholder CTA links.
 */
export function detectPlaceholderCta(rawHtml: string): boolean {
  if (!rawHtml) return false;
  return (
    rawHtml.includes('data-cta-placeholder="true"') ||
    rawHtml.includes('href="#cta-placeholder"')
  );
}

/**
 * Compiles a complete standalone HTML5 document from HTML body, CSS, JS, and attached images.
 */
export function compileFullLandingHtml(params: {
  title: string;
  html: string;
  css: string;
  js: string;
  images: AiLandingImages;
  forPublicView?: boolean;
}): string {
  const { title, html, css, js, images, forPublicView = false } = params;

  const processedHtml = resolveImageTokens(html, images);
  const processedCss = resolveImageTokens(css, images);
  const safeTitle = escapeHtmlAttr(title || 'Landing Page');

  const safePublicBehaviorJs = forPublicView
    ? `
    document.querySelectorAll('a[href]').forEach(function(a) {
      var h = a.getAttribute('href') || '';
      if (h && !h.startsWith('#')) {
        a.setAttribute('target', '_blank');
        a.setAttribute('rel', 'noopener noreferrer');
      }
    });`
    : '';

  const safeJs = (js || '').replace(/<\/script>/gi, '<\\/script>');

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <meta name="referrer" content="no-referrer-when-downgrade" />
  <title>${safeTitle}</title>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap" rel="stylesheet" />
  <style>
${processedCss}
img[src=""], img:not([src]) {
  display: none !important;
}
  </style>
</head>
<body>
${processedHtml}
  <script>
(function() {
  try {
    ${safePublicBehaviorJs}
    ${safeJs}
  } catch (e) {
    console.warn('Landing page script notice:', e);
  }
})();
  </script>
</body>
</html>`;
}
