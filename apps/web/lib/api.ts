/**
 * Lightweight fetch wrapper for the NewsFlow .NET API.
 * Reads the access token from localStorage and injects it as a Bearer header.
 * On 401, attempts a token refresh then retries once.
 */

export const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? '';

// ── Current user (decoded from the access token; display only, not trusted) ──

export interface CurrentUser { name: string; email: string; plan: string }

const CLAIM_NAME  = 'http://schemas.xmlsoap.org/ws/2005/05/identity/claims/name';
const CLAIM_EMAIL = 'http://schemas.xmlsoap.org/ws/2005/05/identity/claims/emailaddress';

export function getCurrentUser(): CurrentUser | null {
  if (typeof window === 'undefined') return null;
  const token = localStorage.getItem('access_token');
  if (!token) return null;
  try {
    const part = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    const json = decodeURIComponent(
      atob(part).split('').map((c) => '%' + c.charCodeAt(0).toString(16).padStart(2, '0')).join(''),
    );
    const claims = JSON.parse(json) as Record<string, string>;
    return {
      name:  claims[CLAIM_NAME]  ?? claims.name  ?? '',
      email: claims[CLAIM_EMAIL] ?? claims.email ?? '',
      plan:  claims.plan ?? '',
    };
  } catch {
    return null;
  }
}

/** Turns an API/auth failure into a message a person can act on. */
export function friendlyAuthError(status: number, body: { error?: string; title?: string; errors?: Record<string, string[]> } | null, kind: 'login' | 'register'): string {
  if (body?.errors) {
    const first = Object.values(body.errors).flat()[0];
    if (first) return first;
  }
  if (body?.error && !/^HTTP \d+$/.test(body.error)) return body.error;
  if (status === 401) return kind === 'login' ? 'Incorrect email or password.' : 'You are not allowed to do that.';
  if (status === 409) return 'An account with this email already exists.';
  if (status === 429) return 'Too many attempts. Wait a minute and try again.';
  if (status >= 500) return 'The server had a problem. Try again in a moment.';
  if (status === 0) return 'Cannot reach the server. Check your connection.';
  return kind === 'login' ? 'Sign-in failed. Check your details and try again.' : 'Could not create your account. Check your details and try again.';
}

// ── Domain types ──────────────────────────────────────────────────────────────

export interface Flag {
  id: string;
  title: string;
  reason: string;
  severity: number;
  category: string;
  triggerKeywords: string[];
  source: string;
  sourceUrl: string | null;
  status: string;
  time: string; // ISO datetime
}

export interface FlagDetail {
  id: string;
  articleTitle: string;
  contentMd: string;
  flagReason: string;
  severityScore: number;
  category: string;
  triggerKeywords: string[];
  sourceName: string;
  status: string;
  auditLogs: { action: string; actorId: string; notes: string | null; timestamp: string }[];
}

export interface Article {
  id: string;
  title: string;
  contentMd: string;
  category: string;
  template: string;
  wordCount: number;
  status: string;
  updatedAt: string;
  sourceName: string | null;
  sourceUrl: string | null;
  thumbnailUrl: string | null;
  videoUrl: string | null;
}

export interface OverviewStats {
  totalPosts: number;
  totalPublished: number;
  totalViews: number;
  totalLikes: number;
  totalShares: number;
  totalRevenue: number;
}

export interface Account {
  id: string;
  platform: 'tiktok' | 'twitter' | 'instagram' | 'youtube';
  handle: string;
  followers: string;
  posts: string;
  estimatedRevenue: string;
  active: boolean;
}

export interface Source {
  id: string;
  name: string;
  url: string;
  type: string;
  isActive: boolean;
  isTrusted: boolean;
  lastFetchedAt: string | null;
}

export interface FeedItem {
  id: string;
  title: string;
  sourceName: string | null;
  category: string;
  updatedAt: string;
  status: string;
  wordCount?: number;
  template?: string;
  thumbnailUrl?: string | null;
  videoUrl?: string | null;
}

export interface FeedPage {
  items: FeedItem[];
  total: number;
  page: number;
  perPage: number;
  /** Articles that exist but are hidden because their source is paused or removed. */
  hiddenCount?: number;
}

/** Decisions the safety pipeline can take for a category. Must match the API ContentDecision enum. */
export type ContentDecision = 'AutoPost' | 'FlagForReview' | 'Block';

/** Article categories the API recognises. Must match the API ArticleCategory enum. */
export const ARTICLE_CATEGORIES = [
  'Politics', 'Finance', 'Technology', 'Sports', 'Health', 'Entertainment',
  'Weather', 'Science', 'ConflictAndWar', 'Terrorism', 'General',
] as const;
export type ArticleCategory = (typeof ARTICLE_CATEGORIES)[number];

/** A per-category content-filter rule (GET /api/flags/rules). */
export interface FlagRule {
  id: string;
  category: ArticleCategory;
  defaultDecision: ContentDecision;
  trustedSources: string[];
  blockedKeywords: string[];
  severityThreshold: number;
  escalationEmail: string | null;
  autoPostTrustedSources: boolean;
}

/** Payload for PUT /api/flags/rules (UserId is injected server-side from the JWT). */
export interface FlagRuleUpdate {
  category: ArticleCategory;
  defaultDecision: ContentDecision;
  trustedSources: string[];
  blockedKeywords: string[];
  severityThreshold: number;
  escalationEmail: string | null;
  autoPostTrustedSources: boolean;
}

/** User-level preferences (GET/PUT /api/settings). */
export interface UserSettings {
  aiModel: string;
  outputLanguage: string;
  ingestFrequency: string;
  voice: string;
  stockFootage: string;
  aspectRatio: string;
  emailAlerts: string;
  reviewAlerts: string;
}

// ── Token helpers ─────────────────────────────────────────────────────────────

function getToken() {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem('access_token');
}

function getRefreshToken() {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem('refresh_token');
}

async function refreshTokens() {
  const refreshToken = getRefreshToken();
  if (!refreshToken) throw new Error('No refresh token');

  const res = await fetch(`${API_BASE}/api/auth/refresh`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ refreshToken }),
  });

  if (!res.ok) throw new Error('Token refresh failed');

  const { accessToken, refreshToken: newRefresh } = await res.json();
  localStorage.setItem('access_token',  accessToken);
  localStorage.setItem('refresh_token', newRefresh);
  return accessToken;
}

// ── Core fetch wrapper ────────────────────────────────────────────────────────

export async function apiFetch<T>(
  path: string,
  init: RequestInit = {},
): Promise<T> {
  const token = getToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(init.headers as Record<string, string> ?? {}),
  };
  if (token) headers['Authorization'] = `Bearer ${token}`;

  let res = await fetch(`${API_BASE}${path}`, { ...init, headers });

  if (res.status === 401) {
    try {
      const newToken = await refreshTokens();
      headers['Authorization'] = `Bearer ${newToken}`;
      res = await fetch(`${API_BASE}${path}`, { ...init, headers });
    } catch {
      if (typeof window !== 'undefined') window.location.href = '/login';
      throw new Error('Unauthenticated');
    }
  }

  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body?.error ?? body?.title ?? `HTTP ${res.status}`);
  }

  // 204 No Content
  if (res.status === 204) return undefined as T;

  return res.json() as Promise<T>;
}

// ── Typed API helpers ─────────────────────────────────────────────────────────

export const api = {
  // Auth
  login:    (email: string, password: string) =>
    apiFetch<{ accessToken: string; refreshToken: string }>('/api/auth/login', {
      method: 'POST', body: JSON.stringify({ email, password }),
    }),
  register: (name: string, email: string, password: string) =>
    apiFetch<{ accessToken: string; refreshToken: string }>('/api/auth/register', {
      method: 'POST', body: JSON.stringify({ name, email, password }),
    }),
  logout: (refreshToken: string) =>
    apiFetch<void>('/api/auth/logout', { method: 'POST', body: JSON.stringify({ refreshToken }) }),

  // Feed
  getFeed: async (params?: { status?: string; category?: string; page?: number; perPage?: number }) => {
    const qs = new URLSearchParams(params as Record<string, string>).toString();
    const page = await apiFetch<FeedPage>(`/api/feed${qs ? `?${qs}` : ''}`);
    return Array.isArray(page) ? page : (page?.items ?? []);
  },
  /** Like getFeed but returns paging info (total, hiddenCount) as well as the items. */
  getFeedPage: (params: { status?: string; category?: string; page?: number; perPage?: number } = {}) => {
    const clean = Object.fromEntries(
      Object.entries(params).filter(([, v]) => v !== undefined && v !== null && v !== ''),
    ) as Record<string, string>;
    const qs = new URLSearchParams(clean).toString();
    return apiFetch<FeedPage>(`/api/feed${qs ? `?${qs}` : ''}`);
  },

  // Articles
  getArticles: () => apiFetch<Article[]>('/api/articles'),
  getArticle:  (id: string) => apiFetch<Article>(`/api/articles/${id}`),
  createArticle: (data: { title: string; contentMd: string; category: string; template: string }) =>
    apiFetch<Article>('/api/articles', { method: 'POST', body: JSON.stringify(data) }),
  updateArticle: (id: string, data: Partial<Omit<Article, 'id'>>) =>
    apiFetch<Article>(`/api/articles/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  publishArticle: (id: string, accountIds: string[], scheduledAt?: string) =>
    apiFetch<void>(`/api/articles/${id}/publish`, { method: 'POST', body: JSON.stringify({ accountIds, scheduledAt }) }),

  // Flags / review queue
  getFlags: () => apiFetch<Flag[]>('/api/flags'),
  getFlag: (id: string) => apiFetch<FlagDetail>(`/api/flags/${id}`),
  approveFlag: (id: string, notes?: string) =>
    apiFetch<void>(`/api/flags/${id}/approve`, { method: 'PATCH', body: JSON.stringify({ notes: notes ?? '' }) }),
  rejectFlag: (id: string, notes?: string) =>
    apiFetch<void>(`/api/flags/${id}/reject`, { method: 'PATCH', body: JSON.stringify({ notes: notes ?? '' }) }),
  escalateFlag: (id: string, notes?: string) =>
    apiFetch<void>(`/api/flags/${id}/escalate`, { method: 'PATCH', body: JSON.stringify({ notes: notes ?? '' }) }),

  // Flag rules (content filters) — per-category safety configuration
  getFlagRules: () => apiFetch<FlagRule[]>('/api/flags/rules'),
  updateFlagRule: (rule: FlagRuleUpdate) =>
    apiFetch<void>('/api/flags/rules', { method: 'PUT', body: JSON.stringify(rule) }),

  // User preferences (AI, video, notifications)
  getSettings: () => apiFetch<UserSettings>('/api/settings'),
  updateSettings: (settings: UserSettings) =>
    apiFetch<void>('/api/settings', { method: 'PUT', body: JSON.stringify(settings) }),

  // AI
  rewriteHeadline:  (headline: string) =>
    apiFetch<{ headline: string }>('/api/ai/rewrite',  { method: 'POST', body: JSON.stringify({ headline }) }),
  generateCaption:  (content: string, platform: string) =>
    apiFetch<{ caption: string }>('/api/ai/caption', { method: 'POST', body: JSON.stringify({ content, platform }) }),
  generateArticle:  (topic: string, category: string) =>
    apiFetch<{ contentMd: string }>('/api/ai/generate', { method: 'POST', body: JSON.stringify({ topic, category }) }),
  generateScript:   (articleId: string) =>
    apiFetch<{ script: string }>('/api/ai/script', { method: 'POST', body: JSON.stringify({ articleId }) }),

  // Accounts
  getAccounts:      () => apiFetch<Account[]>('/api/accounts'),
  getOAuthPreAuth:  () => apiFetch<{ token: string }>('/api/oauth/pre-auth', { method: 'POST' }),
  connectAccount:   (data: object) => apiFetch<{ id: string }>('/api/accounts', { method: 'POST', body: JSON.stringify(data) }),
  disconnectAccount:(id: string)   => apiFetch<void>(`/api/accounts/${id}`, { method: 'DELETE' }),

  // Analytics
  getOverview: () => apiFetch<OverviewStats>('/api/analytics/overview'),
  getPosts:    (postId?: string) => apiFetch<unknown[]>(`/api/analytics/posts${postId ? `?postId=${postId}` : ''}`),
  getRevenue:  (from: string, to: string) => apiFetch<unknown>(`/api/analytics/revenue?from=${from}&to=${to}`),

  // Sources
  getSources:   () => apiFetch<Source[]>('/api/sources'),
  addSource:    (name: string, url: string, type: string) =>
    apiFetch<{ id: string }>('/api/sources', { method: 'POST', body: JSON.stringify({ name, url, type }) }),
  removeSource: (id: string) => apiFetch<void>(`/api/sources/${id}`, { method: 'DELETE' }),
  toggleSource: (id: string) => apiFetch<{ isActive: boolean }>(`/api/sources/${id}/toggle`, { method: 'PATCH' }),
  trustSource:  (id: string) => apiFetch<void>(`/api/sources/${id}/trust`, { method: 'PATCH' }),
};
