/**
 * Single-source-of-truth content repository & live sync engine.
 *
 * Strategy:
 * - Ships with real build-time snapshots generated from `theavhishek/abhishek-credit-cards`
 *   so every screen works instantly and offline on first launch.
 * - At runtime, fetches live JSON feeds directly from https://avhishek.in with ETag
 *   conditional headers and Zod validation, persisting validated snapshots in SQLite.
 * - Full Markdown bodies for newly published updates are fetched on demand from
 *   GitHub raw content and cached locally for offline reading.
 * - Zero runtime HTML scraping; zero eval; zero JS execution from remote origins.
 */

import Constants from 'expo-constants';

import dealsSeed from '@/data/generated/deals.json';
import emiIssuersSeed from '@/data/generated/emi-issuers.json';
import legalSeed from '@/data/generated/legal.json';
import manifestSeed from '@/data/generated/manifest.json';
import movieOffersSeed from '@/data/generated/movie-offers.json';
import payMethodsSeed from '@/data/generated/pay-methods.json';
import portfolioSeed from '@/data/generated/portfolio.json';
import recapsSeed from '@/data/generated/recaps.json';
import reviewsSeed from '@/data/generated/reviews.json';
import searchSeed from '@/data/generated/search-index.json';
import supportSeed from '@/data/generated/support.json';
import txChargesSeed from '@/data/generated/tx-charges.json';
import updatesSeed from '@/data/generated/updates.json';

import type { DealDrop } from '@/features/calculators/core/deals';
import type { EmiIssuerProgram } from '@/features/calculators/core/emi';
import type { MovieOffer } from '@/features/calculators/core/movie-offers';
import type { TxCategoryMeta, TxRule } from '@/features/calculators/core/tx-charges';
import type { PayBankEntry } from '@/features/calculators/core/upi';

import { kvClearByPrefix, kvGet, kvSet } from '../storage/kv';
import { isSafeSlug } from '../utils/links';
import {
  DealsBarResponseSchema,
  SearchIndexResponseSchema,
  SyncCacheMetaSchema,
  UpdatesIndexResponseSchema,
  type DealsBarSummary,
  type SearchIndexEntry,
  type SyncCacheMeta,
  type UpdateItem,
} from './schemas';

const extra = (Constants.expoConfig?.extra ?? {}) as {
  siteBaseUrl?: string;
  rawContentUrl?: string;
};

export const SITE_BASE_URL = extra.siteBaseUrl || 'https://avhishek.in';
export const RAW_CONTENT_URL =
  extra.rawContentUrl || 'https://raw.githubusercontent.com/theavhishek/abhishek-credit-cards/main';

const CACHE_PREFIX = 'avhishek-sync:';
const KEY_UPDATES = `${CACHE_PREFIX}updates-v1`;
const KEY_DEALS_BAR = `${CACHE_PREFIX}deals-bar-v1`;
const KEY_SEARCH = `${CACHE_PREFIX}search-v1`;
const KEY_META = `${CACHE_PREFIX}meta-v1`;
const KEY_MD_PREFIX = `${CACHE_PREFIX}md:`;

export interface ContentSection {
  id: string;
  heading: string;
  blocks: (
    | { kind: 'paragraph'; text: string }
    | { kind: 'subheading'; text: string }
    | { kind: 'callout'; text: string }
    | { kind: 'list'; items: { text: string; url?: string }[] }
    | { kind: 'table'; headers: string[]; rows: string[][] }
  )[];
  links: { label: string; url: string }[];
}

export interface ReviewItem {
  id: string;
  slug: string;
  kind: 'card' | 'account';
  title: string;
  shortTitle: string;
  category: string;
  summary: string;
  verdict: string;
  feeSummary: string;
  date: string;
  updated: string;
  readTime: number;
  imageUrl: string;
  bankLogoUrl: string;
  canonicalUrl: string;
  tags: string[];
  applyLinks: { label: string; url: string }[];
  officialSources: { label: string; url: string }[];
  faqs: { question: string; answer: string }[];
  hasAffiliate: boolean;
  sections: ContentSection[];
}

export interface PortfolioCard {
  id: string;
  bank: string;
  card: string;
  network?: string;
  status?: string;
  annualFee?: string;
  rewardType?: string;
  tag?: string | null;
  bestFor?: string[];
  favorite?: boolean;
}

export interface SupportContact {
  care?: string[];
  helplineExtras?: { label: string; values: string[] }[];
  l1Email?: string[];
  l2Email?: string[];
  l3Email?: string[];
  l1Extras?: { label: string; emails: string[] }[];
  whatsapp?: { number?: string; wa?: string };
  portal?: string;
  note?: string;
}

export interface EmiIssuer {
  id: string;
  name: string;
  short: string;
  logo: string;
  programs: EmiIssuerProgram[];
}

export interface RecapItem {
  slug: string;
  title: string;
  summary: string;
  canonicalUrl: string;
  sections: ContentSection[];
}

export interface LegalPage {
  slug: string;
  title: string;
  canonicalUrl: string;
  sections: ContentSection[];
}

function absolutizeAsset(url: string | undefined): string | undefined {
  if (!url) return undefined;
  if (/^https?:\/\//i.test(url)) return url;
  return `${SITE_BASE_URL}${url.startsWith('/') ? '' : '/'}${url}`;
}

export const bundledManifest = manifestSeed;

export const portfolioData = portfolioSeed as {
  meta: {
    owner: string;
    title: string;
    cardCount: number;
    issuerCount: number;
    ltfCount: number;
    rupayCount: number;
    favoriteCount: number;
    updated: string;
  };
  cards: PortfolioCard[];
};

export const reviewsData = reviewsSeed.items as unknown as ReviewItem[];

export const supportByIssuer = (supportSeed as { issuers: Record<string, SupportContact> }).issuers;

export const payData = payMethodsSeed as unknown as {
  checked: string;
  bbpsChecked: string;
  bbpsOthers: string[];
  methods: Record<string, PayBankEntry>;
};

export const movieOffersData = movieOffersSeed as unknown as {
  updated: string;
  platforms: Record<string, { name: string; url: string }>;
  issuers: Record<string, { name: string; aliases?: string[]; logo?: string }>;
  cardArt: Record<string, string>;
  offers: MovieOffer[];
};

export const dealsData = dealsSeed as unknown as {
  updated: string;
  totalDropsInSource: number;
  drops: DealDrop[];
};

export const emiIssuersData = emiIssuersSeed as unknown as {
  updated: string;
  merchants: Record<string, unknown>;
  issuers: EmiIssuer[];
};

export const txChargesData = txChargesSeed as unknown as {
  asOf: string;
  gst: number;
  categories: Record<string, TxCategoryMeta>;
  issuers: Record<string, { name: string; short?: string; logo?: string; cards?: string[] }>;
  rules: Record<string, TxRule>;
  sources: Record<string, { title?: string; url: string }>;
};

export const recapsData = recapsSeed.items as unknown as RecapItem[];
export const legalPages = legalSeed as unknown as Record<string, LegalPage>;

export const bundledUpdates = updatesSeed.items as unknown as UpdateItem[];
export const bundledSearchEntries = searchSeed.entries as SearchIndexEntry[];

export function getSyncMeta(): SyncCacheMeta {
  const raw = kvGet(KEY_META);
  if (!raw) {
    return { lastSyncedAt: null, status: 'bundled', lastError: null };
  }
  try {
    const parsed = SyncCacheMetaSchema.safeParse(JSON.parse(raw));
    if (parsed.success) return parsed.data;
  } catch {
    // Fallback below
  }
  return { lastSyncedAt: null, status: 'bundled', lastError: null };
}

function saveSyncMeta(meta: SyncCacheMeta): void {
  kvSet(KEY_META, JSON.stringify(meta));
}

export function getCachedUpdates(): UpdateItem[] {
  const raw = kvGet(KEY_UPDATES);
  if (!raw) return bundledUpdates;
  try {
    const parsed = UpdatesIndexResponseSchema.safeParse(JSON.parse(raw));
    if (!parsed.success || parsed.data.items.length === 0) return bundledUpdates;
    const bundledBySlug = new Map(bundledUpdates.map((u) => [u.slug, u]));
    return parsed.data.items.map((item) => {
      const local = bundledBySlug.get(item.slug);
      return {
        ...item,
        canonicalUrl: `${SITE_BASE_URL}/updates/${item.slug}`,
        image: item.image?.src
          ? { ...item.image, src: absolutizeAsset(item.image.src) || item.image.src }
          : local?.image,
        tile: item.tile?.logo
          ? { ...item.tile, logo: absolutizeAsset(item.tile.logo) || item.tile.logo }
          : local?.tile,
        bodyMarkdown:
          item.bodyMarkdown ||
          local?.bodyMarkdown ||
          kvGet(`${KEY_MD_PREFIX}${item.slug}`) ||
          undefined,
      };
    });
  } catch {
    return bundledUpdates;
  }
}

export function getCachedDealsBar(): DealsBarSummary | null {
  const raw = kvGet(KEY_DEALS_BAR);
  if (!raw) return null;
  try {
    const parsed = DealsBarResponseSchema.safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}

export function getCachedSearchEntries(): SearchIndexEntry[] {
  const raw = kvGet(KEY_SEARCH);
  if (!raw) return bundledSearchEntries;
  try {
    const parsed = SearchIndexResponseSchema.safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data.entries : bundledSearchEntries;
  } catch {
    return bundledSearchEntries;
  }
}

async function fetchJsonConditional(
  url: string,
  prevEtag: string | null | undefined,
  signal?: AbortSignal,
): Promise<{ status: 'not-modified' } | { status: 'updated'; data: unknown; etag: string | null }> {
  const headers: Record<string, string> = { Accept: 'application/json' };
  if (prevEtag) headers['If-None-Match'] = prevEtag;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 9000);
  if (signal) {
    signal.addEventListener('abort', () => controller.abort(), { once: true });
  }
  try {
    const res = await fetch(url, { headers, signal: controller.signal });
    if (res.status === 304) return { status: 'not-modified' };
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    return { status: 'updated', data, etag: res.headers.get('etag') };
  } finally {
    clearTimeout(timeout);
  }
}

export async function syncLiveContent(signal?: AbortSignal): Promise<{
  ok: boolean;
  updates: UpdateItem[];
  dealsBar: DealsBarSummary | null;
  searchEntries: SearchIndexEntry[];
  meta: SyncCacheMeta;
}> {
  const prevMeta = getSyncMeta();
  let etagUpdates = prevMeta.etagUpdates ?? null;
  let etagDealsBar = prevMeta.etagDealsBar ?? null;
  let etagSearch = prevMeta.etagSearch ?? null;
  const errors: string[] = [];

  try {
    const r = await fetchJsonConditional(
      `${SITE_BASE_URL}/assets/updates-index.json`,
      etagUpdates,
      signal,
    );
    if (r.status === 'updated') {
      const parsed = UpdatesIndexResponseSchema.safeParse(r.data);
      if (parsed.success) {
        kvSet(KEY_UPDATES, JSON.stringify(parsed.data));
        etagUpdates = r.etag;
      } else {
        errors.push('updates schema mismatch');
      }
    }
  } catch (err) {
    errors.push(`updates: ${err instanceof Error ? err.message : 'offline'}`);
  }

  try {
    const r = await fetchJsonConditional(
      `${SITE_BASE_URL}/assets/deals-bar.json`,
      etagDealsBar,
      signal,
    );
    if (r.status === 'updated') {
      const parsed = DealsBarResponseSchema.safeParse(r.data);
      if (parsed.success) {
        kvSet(KEY_DEALS_BAR, JSON.stringify(parsed.data));
        etagDealsBar = r.etag;
      }
    }
  } catch {
    // Non-blocking secondary feed
  }

  try {
    const r = await fetchJsonConditional(
      `${SITE_BASE_URL}/assets/search-index.json`,
      etagSearch,
      signal,
    );
    if (r.status === 'updated') {
      const parsed = SearchIndexResponseSchema.safeParse(r.data);
      if (parsed.success) {
        kvSet(KEY_SEARCH, JSON.stringify(parsed.data));
        etagSearch = r.etag;
      }
    }
  } catch {
    // Non-blocking secondary feed
  }

  const ok = errors.length === 0;
  const meta: SyncCacheMeta = {
    lastSyncedAt: ok ? new Date().toISOString() : prevMeta.lastSyncedAt,
    etagUpdates,
    etagDealsBar,
    etagSearch,
    status: ok ? 'fresh' : prevMeta.lastSyncedAt ? 'stale' : 'error',
    lastError: ok ? null : errors.join('; '),
  };
  saveSyncMeta(meta);

  return {
    ok,
    updates: getCachedUpdates(),
    dealsBar: getCachedDealsBar(),
    searchEntries: getCachedSearchEntries(),
    meta,
  };
}

/**
 * Fetches full Markdown body for a live update article (for newly published posts
 * not yet in the bundled snapshot) and caches it in SQLite for offline reading.
 */
export async function fetchUpdateMarkdown(slug: string): Promise<string | null> {
  if (!isSafeSlug(slug)) return null;
  const cached = kvGet(`${KEY_MD_PREFIX}${slug}`);
  const local = bundledUpdates.find((u) => u.slug === slug)?.bodyMarkdown;
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);
    const res = await fetch(`${RAW_CONTENT_URL}/content/updates/${slug}.md`, {
      signal: controller.signal,
    });
    clearTimeout(timer);
    if (res.ok) {
      const raw = await res.text();
      const body = raw.replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n?/, '').trim();
      if (body.length > 0) {
        kvSet(`${KEY_MD_PREFIX}${slug}`, body);
        return body;
      }
    }
  } catch {
    // Offline fallback below
  }
  return cached || local || null;
}

export function clearSyncCache(): void {
  kvClearByPrefix(CACHE_PREFIX);
}
