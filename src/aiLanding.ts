export type AiProjectStatus = 'draft' | 'published';

export interface AiDailyLimitInfo {
  used: number;
  limit: number;
  remaining: number;
}

export interface AiChatMessage {
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  imageCount?: number;
}

export interface AiLandingImages {
  attachedImages: string[];
}

export interface AiLandingProject {
  projectId: string;
  ownerUid: string;
  offerName: string;
  html: string;
  css: string;
  js: string;
  ctaUrl: string;
  hasPlaceholderCta: boolean;
  images: AiLandingImages;
  aiHistory: AiChatMessage[];
  status: AiProjectStatus;
  publicSlug: string | null;
  publishedUrl: string | null;
  thumbnail: string | null;
  createdAt: any;
  updatedAt: any;
  publishedAt: any | null;
}

export interface AiPublishedPage {
  publicSlug: string;
  projectId: string;
  ownerUid: string;
  offerName: string;
  html: string;
  css: string;
  js: string;
  images: AiLandingImages;
  status: 'published';
  publishedAt: any;
  updatedAt: any;
}
