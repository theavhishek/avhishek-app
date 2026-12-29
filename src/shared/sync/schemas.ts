import { z } from 'zod';

/**
 * Runtime validation schemas for live JSON fetched from https://avhishek.in.
 * Additive fields are stripped/ignored gracefully so website updates do not break the app.
 */
export const UpdateEffectiveSchema = z.object({
  date: z.string(),
  label: z.string(),
});

export const UpdateSourceSchema = z.object({
  label: z.string(),
  url: z.string(),
  kind: z.string().optional(),
});

export const UpdateItemSchema = z.object({
  slug: z.string().min(1),
  type: z.string().default('news'),
  title: z.string().min(1),
  summary: z.string().default(''),
  category: z.string().default('news'),
  published: z.string().default(''),
  updated: z.string().optional(),
  effective: z.array(UpdateEffectiveSchema).optional(),
  expires: z.string().optional(),
  issuer: z.string().optional(),
  cards: z.array(z.string()).optional(),
  tags: z.array(z.string()).optional(),
  reviews: z.array(z.string()).optional(),
  confirmation: z.string().optional(),
  image: z
    .object({
      src: z.string(),
      width: z.number().optional(),
      height: z.number().optional(),
      alt: z.string().optional(),
    })
    .optional(),
  tile: z
    .object({
      figure: z.string().optional(),
      caption: z.string().optional(),
      logo: z.string().optional(),
    })
    .optional(),
  sources: z.array(UpdateSourceSchema).optional(),
  canonicalUrl: z.string().optional(),
  bodyMarkdown: z.string().optional(),
});

export const UpdatesIndexResponseSchema = z.object({
  items: z.array(UpdateItemSchema),
});

export const DealsBarResponseSchema = z.object({
  updated: z.string(),
  drops: z.array(
    z.object({
      source: z.string(),
      start: z.number(),
      end: z.number(),
      count: z.number(),
      best: z.string().optional(),
    }),
  ),
});

export const SearchIndexResponseSchema = z.object({
  entries: z.array(
    z.object({
      k: z.string(),
      t: z.string(),
      d: z.string().optional(),
      u: z.string(),
      w: z.string().optional(),
    }),
  ),
});

export const SyncCacheMetaSchema = z.object({
  lastSyncedAt: z.string().nullable(),
  etagUpdates: z.string().nullable().optional(),
  etagDealsBar: z.string().nullable().optional(),
  etagSearch: z.string().nullable().optional(),
  status: z.enum(['bundled', 'fresh', 'stale', 'error']),
  lastError: z.string().nullable().optional(),
});

export type UpdateItem = z.infer<typeof UpdateItemSchema>;
export type DealsBarSummary = z.infer<typeof DealsBarResponseSchema>;
export type SearchIndexEntry = z.infer<typeof SearchIndexResponseSchema>['entries'][number];
export type SyncCacheMeta = z.infer<typeof SyncCacheMetaSchema>;
