/**
 * UA GEN — Cloudflare Worker
 *
 * Features:
 * 1. Switchable AI Provider (`callAiProvider`):
 *    - Default (Free, built-in): Cloudflare Workers AI (`env.AI`) — no API key needed.
 *    - Optional Upgrade: Google Gemini (`env.GEMINI_API_KEY` Secret) — switchable with 1 Secret or env var.
 * 2. Firebase ID Token verification (`Authorization: Bearer <token>`) using Web Crypto + Google JWKS.
 * 3. Per-user daily AI generation limit stored in Cloudflare KV (`LP_KV`).
 * 4. Cloudflare KV publishing (`/api/lp/publish`, `/api/lp/unpublish`) & instant edge serving
 *    for both `https://uagenpro.cv/p/<slug>` and `https://<slug>.uagenpro.cv`.
 */

const GOOGLE_JWKS_URL =
  'https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com';

let memoryJwksCache = { keys: null, expiresAt: 0 };

function decodeBase64Url(segment) {
  const padded = segment.replace(/-/g, '+').replace(/_/g, '/');
  const padLength = (4 - (padded.length % 4)) % 4;
  const bin = atob(padded + '='.repeat(padLength));
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) {
    bytes[i] = bin.charCodeAt(i);
  }
  return bytes;
}

function decodeBase64UrlJson(segment) {
  const bytes = decodeBase64Url(segment);
  return JSON.parse(new TextDecoder().decode(bytes));
}

async function getGoogleJwks() {
  const now = Date.now();
  if (memoryJwksCache.keys && now < memoryJwksCache.expiresAt) {
    return memoryJwksCache.keys;
  }
  const resp = await fetch(GOOGLE_JWKS_URL);
  if (!resp.ok) {
    throw new Error(`Failed to fetch Firebase JWKS (${resp.status})`);
  }
  const cacheControl = resp.headers.get('cache-control') || '';
  const match = cacheControl.match(/max-age=(\d+)/);
  const maxAgeSec = match ? parseInt(match[1], 10) : 3600;
  const data = await resp.json();
  memoryJwksCache = {
    keys: data.keys || [],
    expiresAt: now + maxAgeSec * 1000,
  };
  return memoryJwksCache.keys;
}

async function verifyFirebaseIdToken(token, projectId) {
  const parts = token.split('.');
  if (parts.length !== 3) {
    throw new Error('Malformed Firebase ID token.');
  }
  const [headerB64, payloadB64, signatureB64] = parts;
  const header = decodeBase64UrlJson(headerB64);
  const payload = decodeBase64UrlJson(payloadB64);

  if (header.alg !== 'RS256' || !header.kid) {
    throw new Error('Unsupported token algorithm.');
  }
  const nowSec = Math.floor(Date.now() / 1000);
  if (!payload.exp || payload.exp <= nowSec) {
    throw new Error('Firebase token expired. Please refresh your session.');
  }
  const expectedIss = `https://securetoken.google.com/${projectId}`;
  if (payload.aud !== projectId || payload.iss !== expectedIss) {
    throw new Error('Token Firebase project mismatch.');
  }
  const uid = payload.sub || payload.user_id;
  if (!uid) {
    throw new Error('Token missing user UID.');
  }

  const keys = await getGoogleJwks();
  const jwk = keys.find((k) => k.kid === header.kid);
  if (!jwk) {
    throw new Error('Unknown signing key ID.');
  }

  const cryptoKey = await crypto.subtle.importKey(
    'jwk',
    jwk,
    { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' },
    false,
    ['verify']
  );

  const signedBytes = new TextEncoder().encode(`${headerB64}.${payloadB64}`);
  const sigBytes = decodeBase64Url(signatureB64);
  const valid = await crypto.subtle.verify(
    'RSASSA-PKCS1-v1_5',
    cryptoKey,
    sigBytes,
    signedBytes
  );
  if (!valid) {
    throw new Error('Invalid Firebase ID token signature.');
  }

  return { uid, email: payload.email || '' };
}

function getCorsHeaders(request, env) {
  const origin = request.headers.get('Origin') || '';
  const allowedList = (env.ALLOWED_ORIGIN || 'https://uagenpro.cv,https://www.uagenpro.cv')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);

  const isAllowed =
    origin &&
    (allowedList.includes(origin) ||
      origin === 'https://uagenpro.cv' ||
      origin === 'https://www.uagenpro.cv' ||
      origin.endsWith('.uagenpro.cv') ||
      origin.endsWith('.run.app') ||
      origin.startsWith('http://localhost:'));

  const headers = {
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    Vary: 'Origin',
  };
  if (isAllowed) {
    headers['Access-Control-Allow-Origin'] = origin;
  }
  return headers;
}

function jsonResponse(data, status, corsHeaders) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      ...corsHeaders,
    },
  });
}

function sanitizeJsonText(raw) {
  let trimmed = String(raw || '').trim();
  if (trimmed.startsWith('```')) {
    trimmed = trimmed.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '').trim();
  }
  const firstBrace = trimmed.indexOf('{');
  const lastBrace = trimmed.lastIndexOf('}');
  if (firstBrace !== -1 && lastBrace > firstBrace) {
    trimmed = trimmed.slice(firstBrace, lastBrace + 1);
  }
  return trimmed;
}

function resolveProviderName(env) {
  const configured = String(env.AI_PROVIDER || 'auto').toLowerCase();
  if (configured === 'gemini' && env.GEMINI_API_KEY) return 'gemini';
  if (configured === 'cloudflare' || configured === 'workers-ai') return 'cloudflare-workers-ai';
  // auto mode: use Gemini automatically if secret is added, otherwise free Cloudflare Workers AI
  if (env.GEMINI_API_KEY && env.GEMINI_API_KEY !== 'MY_GEMINI_API_KEY') {
    return 'gemini';
  }
  return 'cloudflare-workers-ai';
}

/**
 * SWITCHABLE AI PROVIDER ADAPTER
 * Change provider in one place:
 *  - Default: Cloudflare Workers AI (`env.AI`) — free, no key needed.
 *  - Optional: Google Gemini (`env.GEMINI_API_KEY` Secret).
 */
async function callAiProvider(env, { systemInstruction, userPrompt, attachedImages = [] }) {
  const provider = resolveProviderName(env);

  if (provider === 'gemini') {
    const model = env.GEMINI_MODEL || 'gemini-2.5-flash';
    const parts = [];
    for (const img of attachedImages.slice(0, 3)) {
      const m = String(img).match(/^data:(image\/(?:png|jpeg|jpg|webp|gif));base64,([A-Za-z0-9+/=]+)$/);
      if (m) {
        parts.push({
          inlineData: {
            mimeType: m[1] === 'image/jpg' ? 'image/jpeg' : m[1],
            data: m[2],
          },
        });
      }
    }
    parts.push({ text: userPrompt });

    const geminiResp = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(env.GEMINI_API_KEY)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: systemInstruction }] },
          contents: [{ role: 'user', parts }],
          generationConfig: {
            responseMimeType: 'application/json',
          },
        }),
      }
    );

    if (!geminiResp.ok) {
      const errBody = await geminiResp.text();
      throw new Error(`Gemini API error (${geminiResp.status}): ${errBody.slice(0, 200)}`);
    }
    const geminiJson = await geminiResp.json();
    const text =
      geminiJson?.candidates?.[0]?.content?.parts?.map((p) => p.text || '').join('') || '';
    const parsed = JSON.parse(sanitizeJsonText(text));
    return { parsed, provider: 'gemini', model };
  }

  // Default: Cloudflare Workers AI (Free & built-in via env.AI)
  if (!env.AI) {
    throw new Error('Cloudflare Workers AI binding (env.AI) is not configured in wrangler.toml.');
  }

  const cfModel = env.CF_AI_MODEL || '@cf/meta/llama-3.3-70b-instruct-fp8-fast';
  const aiResult = await env.AI.run(cfModel, {
    messages: [
      { role: 'system', content: systemInstruction },
      { role: 'user', content: userPrompt },
    ],
    max_tokens: Math.min(7500, parseInt(env.CF_MAX_TOKENS || '6000', 10) || 6000),
    temperature: 0.4,
  });

  const rawOut =
    typeof aiResult === 'string'
      ? aiResult
      : aiResult?.response || JSON.stringify(aiResult);
  const parsed = JSON.parse(sanitizeJsonText(rawOut));
  return { parsed, provider: 'cloudflare-workers-ai', model: cfModel };
}

/**
 * Per-user daily limit check & increment stored in LP_KV.
 */
async function enforceAndIncrementDailyLimit(env, uid) {
  const limit = Math.max(1, parseInt(env.DAILY_AI_LIMIT || '25', 10) || 25);
  if (!env.LP_KV) {
    return { used: 1, limit, remaining: Math.max(0, limit - 1) };
  }
  const today = new Date().toISOString().slice(0, 10);
  const key = `rl:${uid}:${today}`;
  const currentRaw = await env.LP_KV.get(key);
  const used = currentRaw ? parseInt(currentRaw, 10) || 0 : 0;

  if (used >= limit) {
    const err = new Error(
      `Daily AI generation limit reached (${limit}/${limit} for today). Try again tomorrow.`
    );
    err.status = 429;
    throw err;
  }

  const nextUsed = used + 1;
  // Expire rate-limit key automatically after 26 hours
  await env.LP_KV.put(key, String(nextUsed), { expirationTtl: 93600 });
  return {
    used: nextUsed,
    limit,
    remaining: Math.max(0, limit - nextUsed),
  };
}

async function getDailyQuotaStatus(env, uid) {
  const limit = Math.max(1, parseInt(env.DAILY_AI_LIMIT || '25', 10) || 25);
  if (!env.LP_KV || !uid) {
    return { used: 0, limit, remaining: limit };
  }
  const today = new Date().toISOString().slice(0, 10);
  const currentRaw = await env.LP_KV.get(`rl:${uid}:${today}`);
  const used = currentRaw ? parseInt(currentRaw, 10) || 0 : 0;
  return { used, limit, remaining: Math.max(0, limit - used) };
}

async function authenticateRequest(request, env) {
  const authHeader = request.headers.get('Authorization') || '';
  if (!authHeader.startsWith('Bearer ')) {
    const err = new Error('Authentication required. Please sign in first.');
    err.status = 401;
    throw err;
  }
  const token = authHeader.slice(7).trim();
  const projectId = env.FIREBASE_PROJECT_ID || 'test-3df62';
  try {
    return await verifyFirebaseIdToken(token, projectId);
  } catch (e) {
    const err = new Error(e?.message || 'Invalid Firebase auth token.');
    err.status = 401;
    throw err;
  }
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const corsHeaders = getCorsHeaders(request, env);

    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: corsHeaders });
    }

    // 1. Health Endpoint
    if (request.method === 'GET' && url.pathname === '/api/ai/health') {
      const provider = resolveProviderName(env);
      const model =
        provider === 'gemini'
          ? env.GEMINI_MODEL || 'gemini-2.5-flash'
          : env.CF_AI_MODEL || '@cf/meta/llama-3.3-70b-instruct-fp8-fast';
      return jsonResponse(
        {
          ok: true,
          provider,
          model,
          configured: provider === 'gemini' ? Boolean(env.GEMINI_API_KEY) : Boolean(env.AI),
          kvEnabled: Boolean(env.LP_KV),
          dailyLimitDefault: parseInt(env.DAILY_AI_LIMIT || '25', 10) || 25,
        },
        200,
        corsHeaders
      );
    }

    // 2. Daily Quota Status
    if (request.method === 'GET' && url.pathname === '/api/ai/quota') {
      try {
        const user = await authenticateRequest(request, env);
        const dailyLimit = await getDailyQuotaStatus(env, user.uid);
        return jsonResponse({ ok: true, dailyLimit }, 200, corsHeaders);
      } catch (err) {
        return jsonResponse({ error: err.message }, err.status || 401, corsHeaders);
      }
    }

    // 3. AI Generate Landing Page
    if (request.method === 'POST' && url.pathname === '/api/ai/generate-landing-page') {
      try {
        const user = await authenticateRequest(request, env);
        const body = await request.json();
        const cleanPrompt = String(body?.prompt || '').trim().slice(0, 3000);
        if (!cleanPrompt) {
          return jsonResponse({ error: 'Please describe the landing page you want to create.' }, 400, corsHeaders);
        }

        const dailyLimit = await enforceAndIncrementDailyLimit(env, user.uid);
        const attachedImages = Array.isArray(body?.attachedImages) ? body.attachedImages : [];
        const explicitCtaUrl = String(body?.ctaUrl || '').trim().slice(0, 500);

        const systemInstruction = `You are a senior product designer and conversion copywriter. Return STRICT valid JSON only with keys: "offerName", "html", "css", "js", "hasPlaceholderCta", "assistantMessage".
Rules:
1. "html" must contain ONLY inner body markup (no <!DOCTYPE>, <html>, <head>, <body>, <style>, or <script> tags). Include Hero, Benefits, Features/How It Works, interactive FAQ, CTA section, and Footer with clear independent promotional/informational disclaimers.
2. "css" must be a complete responsive stylesheet with mobile/tablet/desktop breakpoints and crisp typography.
3. "js" must be clean vanilla JS (FAQ toggles, smooth scroll) that never touches window.parent, window.top, cookies, or localStorage.
4. HONESTY: Do NOT fabricate fake testimonials, fake user quotes, fake reward payouts, or fake official brand partnerships.
5. CTA URL: ${explicitCtaUrl ? `Use "${explicitCtaUrl}" on primary CTA buttons (class="uagen-cta-btn") and set hasPlaceholderCta=false.` : `If no URL was provided in the prompt, use href="#cta-placeholder" with data-cta-placeholder="true", set hasPlaceholderCta=true, and remind the user in assistantMessage to add their CTA/affiliate link before publishing.`}
6. Images: ${attachedImages.length > 0 ? `Use src="{{IMAGE_1}}" (up to {{IMAGE_${attachedImages.length}}}) where appropriate.` : 'Do not use unverified external image URLs; use inline SVGs or CSS gradients.'}`;

        const { parsed, provider, model } = await callAiProvider(env, {
          systemInstruction,
          userPrompt: `Create a responsive landing page for:\n\n${cleanPrompt}`,
          attachedImages,
        });

        return jsonResponse(
          {
            offerName: String(parsed.offerName || 'AI Landing Page').slice(0, 160),
            html: String(parsed.html || ''),
            css: String(parsed.css || ''),
            js: String(parsed.js || ''),
            hasPlaceholderCta: Boolean(parsed.hasPlaceholderCta),
            assistantMessage: String(parsed.assistantMessage || 'Landing page created.'),
            model,
            provider,
            dailyLimit,
          },
          200,
          corsHeaders
        );
      } catch (err) {
        return jsonResponse({ error: err?.message || 'Generation failed.' }, err?.status || 500, corsHeaders);
      }
    }

    // 4. AI Modify Landing Page
    if (request.method === 'POST' && url.pathname === '/api/ai/modify-landing-page') {
      try {
        const user = await authenticateRequest(request, env);
        const body = await request.json();
        const cleanInstruction = String(body?.instruction || '').trim().slice(0, 2500);
        if (!cleanInstruction) {
          return jsonResponse({ error: 'Please enter what you want to change.' }, 400, corsHeaders);
        }

        const dailyLimit = await enforceAndIncrementDailyLimit(env, user.uid);
        const attachedImages = Array.isArray(body?.attachedImages) ? body.attachedImages : [];

        const systemInstruction = `You are a senior frontend engineer modifying an existing landing page. Return STRICT valid JSON only with keys: "offerName", "html", "css", "js", "hasPlaceholderCta", "assistantMessage".
Rules:
1. Change ONLY what the user asked for while preserving all other sections, layout structure, and existing {{IMAGE_*}} tokens.
2. "html" must contain ONLY inner body markup. "js" must never access window.parent, window.top, cookies, or localStorage.
3. Do NOT fabricate fake testimonials or official brand affiliations.`;

        const userPrompt = JSON.stringify({
          offerName: String(body?.offerName || 'AI Landing Page').slice(0, 160),
          ctaUrl: String(body?.ctaUrl || '').slice(0, 500),
          instruction: cleanInstruction,
          recentConversation: Array.isArray(body?.conversationHistory)
            ? body.conversationHistory.slice(-8)
            : [],
          currentHtml: String(body?.currentHtml || '').slice(0, 150000),
          currentCss: String(body?.currentCss || '').slice(0, 80000),
          currentJs: String(body?.currentJs || '').slice(0, 40000),
        });

        const { parsed, provider, model } = await callAiProvider(env, {
          systemInstruction,
          userPrompt: `Modify this landing page:\n${userPrompt}`,
          attachedImages,
        });

        return jsonResponse(
          {
            offerName: String(parsed.offerName || body?.offerName || 'AI Landing Page').slice(0, 160),
            html: String(parsed.html || ''),
            css: String(parsed.css || ''),
            js: String(parsed.js || ''),
            hasPlaceholderCta: Boolean(parsed.hasPlaceholderCta),
            assistantMessage: String(parsed.assistantMessage || 'Updated your landing page.'),
            model,
            provider,
            dailyLimit,
          },
          200,
          corsHeaders
        );
      } catch (err) {
        return jsonResponse({ error: err?.message || 'Modification failed.' }, err?.status || 500, corsHeaders);
      }
    }

    // 5. Publish Compiled HTML to Cloudflare KV for Instant Edge Serving
    if (request.method === 'POST' && url.pathname === '/api/lp/publish') {
      try {
        const user = await authenticateRequest(request, env);
        if (!env.LP_KV) {
          return jsonResponse({ ok: true, kvStored: false }, 200, corsHeaders);
        }

        const body = await request.json();
        const publicSlug = String(body?.publicSlug || '').trim().toLowerCase();
        const projectId = String(body?.projectId || '').trim();
        const offerName = String(body?.offerName || 'Landing Page').slice(0, 160);
        const compiledHtml = String(body?.compiledHtml || '');

        if (!/^[a-z0-9][a-z0-9-]*-[a-z0-9]{6}$/.test(publicSlug) || !compiledHtml) {
          return jsonResponse({ error: 'Invalid publicSlug or compiled HTML.' }, 400, corsHeaders);
        }

        const kvKey = `lp:${publicSlug}`;
        const existingRaw = await env.LP_KV.get(kvKey);
        if (existingRaw) {
          const existing = JSON.parse(existingRaw);
          if (existing.ownerUid && existing.ownerUid !== user.uid) {
            return jsonResponse({ error: 'This public slug belongs to another user.' }, 403, corsHeaders);
          }
        }

        await env.LP_KV.put(
          kvKey,
          JSON.stringify({
            publicSlug,
            projectId,
            ownerUid: user.uid,
            offerName,
            compiledHtml,
            updatedAt: Date.now(),
          })
        );

        return jsonResponse({ ok: true, kvStored: true, publicSlug }, 200, corsHeaders);
      } catch (err) {
        return jsonResponse({ error: err?.message || 'KV publish failed.' }, err?.status || 500, corsHeaders);
      }
    }

    // 6. Unpublish from Cloudflare KV
    if (request.method === 'POST' && url.pathname === '/api/lp/unpublish') {
      try {
        const user = await authenticateRequest(request, env);
        if (!env.LP_KV) {
          return jsonResponse({ ok: true, kvDeleted: false }, 200, corsHeaders);
        }

        const body = await request.json();
        const publicSlug = String(body?.publicSlug || '').trim().toLowerCase();
        if (!/^[a-z0-9][a-z0-9-]*-[a-z0-9]{6}$/.test(publicSlug)) {
          return jsonResponse({ error: 'Invalid publicSlug.' }, 400, corsHeaders);
        }

        const kvKey = `lp:${publicSlug}`;
        const existingRaw = await env.LP_KV.get(kvKey);
        if (existingRaw) {
          const existing = JSON.parse(existingRaw);
          if (existing.ownerUid && existing.ownerUid !== user.uid) {
            return jsonResponse({ error: 'Forbidden: ownership mismatch.' }, 403, corsHeaders);
          }
          await env.LP_KV.delete(kvKey);
        }

        return jsonResponse({ ok: true, kvDeleted: true }, 200, corsHeaders);
      } catch (err) {
        return jsonResponse({ error: err?.message || 'KV unpublish failed.' }, err?.status || 500, corsHeaders);
      }
    }

    // 7. Instant Edge Serving from Cloudflare KV for /p/<publicSlug> or <publicSlug>.uagenpro.cv
    if (request.method === 'GET' && env.LP_KV) {
      let lookupSlug = null;
      const host = url.hostname.toLowerCase();
      if (host.endsWith('.uagenpro.cv')) {
        const sub = host.slice(0, -'.uagenpro.cv'.length);
        if (sub && sub !== 'www' && !sub.includes('.')) {
          lookupSlug = sub;
        }
      } else if (url.pathname.startsWith('/p/')) {
        const parts = url.pathname.slice(3).split('/').filter(Boolean);
        if (parts.length === 1) {
          lookupSlug = parts[0].toLowerCase();
        }
      }

      if (lookupSlug && /^[a-z0-9][a-z0-9-]*-[a-z0-9]{6}$/.test(lookupSlug)) {
        const kvRaw = await env.LP_KV.get(`lp:${lookupSlug}`);
        if (kvRaw) {
          const parsed = JSON.parse(kvRaw);
          if (parsed?.compiledHtml) {
            return new Response(parsed.compiledHtml, {
              status: 200,
              headers: {
                'Content-Type': 'text/html; charset=utf-8',
                'Cache-Control': 'public, max-age=60, s-maxage=300',
                'Content-Security-Policy':
                  "sandbox allow-scripts allow-forms allow-popups allow-popups-to-escape-sandbox allow-top-navigation-by-user-activation; default-src 'self' 'unsafe-inline' 'unsafe-eval' data: https:; frame-ancestors 'self' https://uagenpro.cv https://*.uagenpro.cv;",
              },
            });
          }
        }
      }
    }

    // 8. Pass all other requests (GitHub Pages SPA / legacy routes) through to origin
    return fetch(request);
  },
};
