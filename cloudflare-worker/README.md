# UA GEN Cloudflare Worker Setup (Workers AI + KV + Optional Gemini)

This Cloudflare Worker connects your static `uagenpro.cv` GitHub Pages frontend to:
- **Free Cloudflare Workers AI** (`env.AI`) right out of the box (no external API key needed).
- **Optional Gemini Upgrade** — just add one Secret (`GEMINI_API_KEY`) to switch automatically.
- **Firebase ID Token Verification** (`projectId: "test-3df62"`).
- **Per-User Daily Rate Limit** (`DAILY_AI_LIMIT`, stored in `LP_KV`).
- **Cloudflare KV Edge Publishing** (`lp:<slug>`), serving `/p/<slug>` and `<slug>.uagenpro.cv` directly from the edge.

## Quick Setup Commands

1. Create your KV namespace:
   ```bash
   cd cloudflare-worker
   npx wrangler kv namespace create LP_KV
   ```
2. Paste the returned `id` into `cloudflare-worker/wrangler.toml`.
3. Deploy the Worker:
   ```bash
   npx wrangler deploy
   ```
4. Attach Worker Routes in Cloudflare Dashboard (or `wrangler.toml`) for `uagenpro.cv/api/*`, `uagenpro.cv/p/*`, and `*.uagenpro.cv/*`.
5. **(Optional)** To upgrade AI output to Gemini later, just add the secret:
   ```bash
   npx wrangler secret put GEMINI_API_KEY
   ```
   (And optionally set `VITE_AI_API_BASE_URL` if your Worker is hosted on a separate workers.dev URL instead of `uagenpro.cv/api/*`.)
