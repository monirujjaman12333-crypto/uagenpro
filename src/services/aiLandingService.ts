import { auth } from '../lib/firebase';
import { AiChatMessage, AiDailyLimitInfo } from '../types/aiLanding';

export interface AiChatGenerationResult {
  offerName: string;
  html: string;
  css: string;
  js: string;
  hasPlaceholderCta: boolean;
  assistantMessage: string;
  model: string;
  provider?: string;
  dailyLimit?: AiDailyLimitInfo;
}

export interface AiChatModifyPayload {
  instruction: string;
  offerName: string;
  currentHtml: string;
  currentCss: string;
  currentJs: string;
  conversationHistory: AiChatMessage[];
  attachedImages?: string[];
  ctaUrl?: string;
}

export class AIBackendUnavailableError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'AIBackendUnavailableError';
  }
}

export interface AILandingProvider {
  readonly id: string;
  readonly label: string;
  generateFromPrompt(
    prompt: string,
    attachedImages?: string[],
    ctaUrl?: string
  ): Promise<AiChatGenerationResult>;
  modifyWithChat(payload: AiChatModifyPayload): Promise<AiChatGenerationResult>;
}

const API_BASE = ((import.meta as any).env?.VITE_AI_API_BASE_URL || '').replace(/\/+$/, '');

async function getAuthHeaders(): Promise<Record<string, string>> {
  const user = auth.currentUser;
  if (!user) {
    throw new Error('You must be logged in to use the AI Landing Page Builder.');
  }
  const token = await user.getIdToken();
  return {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${token}`,
  };
}

async function postAiEndpoint<T>(path: string, body: unknown): Promise<T> {
  const headers = await getAuthHeaders();
  const endpoint = `${API_BASE}${path}`;

  let response: Response;
  try {
    response = await fetch(endpoint, {
      method: 'POST',
      headers,
      body: JSON.stringify(body),
    });
  } catch (networkErr: any) {
    throw new AIBackendUnavailableError(
      `Could not reach the AI server (${endpoint}). Deploy the Cloudflare Worker (cloudflare-worker/) or companion server.ts backend to enable AI generation. (${networkErr?.message || 'Network error'})`
    );
  }

  const contentType = response.headers.get('content-type') || '';
  if (!contentType.includes('application/json')) {
    if (response.status === 404 || response.status === 405 || contentType.includes('text/html')) {
      throw new AIBackendUnavailableError(
        'AI API endpoint is not connected on static hosting yet. Deploy cloudflare-worker/ (with free Workers AI or Gemini secret) to handle /api/ai/* on uagenpro.cv.'
      );
    }
    throw new Error(`Unexpected response from AI server (${response.status}).`);
  }

  const data = await response.json();
  if (!response.ok) {
    throw new Error(data?.error || `AI request failed with status ${response.status}.`);
  }
  return data as T;
}

class SwitchableEdgeAiProvider implements AILandingProvider {
  readonly id = 'edge-ai';
  readonly label = 'Workers AI / Gemini';

  async generateFromPrompt(
    prompt: string,
    attachedImages: string[] = [],
    ctaUrl = ''
  ): Promise<AiChatGenerationResult> {
    return postAiEndpoint<AiChatGenerationResult>('/api/ai/generate-landing-page', {
      prompt,
      attachedImages,
      ctaUrl,
    });
  }

  async modifyWithChat(payload: AiChatModifyPayload): Promise<AiChatGenerationResult> {
    return postAiEndpoint<AiChatGenerationResult>('/api/ai/modify-landing-page', payload);
  }
}

export const defaultAiProvider: AILandingProvider = new SwitchableEdgeAiProvider();

export async function checkAiBackendHealth(): Promise<{
  available: boolean;
  configured: boolean;
  provider?: string;
  model?: string;
  kvEnabled?: boolean;
  dailyLimitDefault?: number;
  message?: string;
}> {
  try {
    const resp = await fetch(`${API_BASE}/api/ai/health`);
    const ct = resp.headers.get('content-type') || '';
    if (!resp.ok || !ct.includes('application/json')) {
      return {
        available: false,
        configured: false,
        message:
          'Static hosting detected — deploy cloudflare-worker/ (with free Workers AI + KV) or configure VITE_AI_API_BASE_URL to enable live AI generation.',
      };
    }
    const data = await resp.json();
    return {
      available: Boolean(data.ok),
      configured: Boolean(data.configured),
      provider: data.provider,
      model: data.model,
      kvEnabled: Boolean(data.kvEnabled),
      dailyLimitDefault: data.dailyLimitDefault,
      message: data.configured
        ? undefined
        : 'AI backend is reachable, but the active AI provider is not configured yet.',
    };
  } catch {
    return {
      available: false,
      configured: false,
      message: 'AI backend server is unreachable.',
    };
  }
}

export async function fetchAiDailyQuota(): Promise<AiDailyLimitInfo | null> {
  try {
    const headers = await getAuthHeaders();
    const resp = await fetch(`${API_BASE}/api/ai/quota`, { headers });
    const ct = resp.headers.get('content-type') || '';
    if (!resp.ok || !ct.includes('application/json')) return null;
    const data = await resp.json();
    return data?.dailyLimit || null;
  } catch {
    return null;
  }
}

export async function publishToEdgeKv(params: {
  publicSlug: string;
  projectId: string;
  offerName: string;
  compiledHtml: string;
}): Promise<boolean> {
  try {
    const data = await postAiEndpoint<{ ok?: boolean; kvStored?: boolean }>(
      '/api/lp/publish',
      params
    );
    return Boolean(data?.kvStored);
  } catch {
    return false;
  }
}

export async function unpublishFromEdgeKv(publicSlug: string): Promise<void> {
  try {
    await postAiEndpoint('/api/lp/unpublish', { publicSlug });
  } catch {
    // Non-fatal fallback: Firestore ai_published_pages has already been updated
  }
}
