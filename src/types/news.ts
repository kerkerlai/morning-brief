import { z } from 'zod';

export const NewsRegionSchema = z.enum(['taiwan', 'world']);
export type NewsRegion = z.infer<typeof NewsRegionSchema>;

export const NewsCategorySchema = z.enum([
  '財經',
  '科技',
  '產業',
  '政經',
  '政策',
  '國際',
  '市場',
  '社會',
  '能源',
  '民生',
]);
export type NewsCategory = z.infer<typeof NewsCategorySchema>;

export const NewsSourceSchema = z.object({
  refId: z.string().min(1),
  outletKey: z.string().min(1),
  outletName: z.string().min(1),
  articleTitle: z.string().min(1),
  url: z
    .string()
    .url()
    .refine((value) => value.startsWith('https://') || value.startsWith('http://'), {
      message: 'Source URL must use http or https protocol',
    }),
  publishedAt: z.string().datetime({ offset: true }),
  verifiedAt: z.string().datetime({ offset: true }),
});
export type NewsSource = z.infer<typeof NewsSourceSchema>;

export const NewsItemSchema = z.object({
  id: z.string().min(1),
  rank: z.number().int().min(1).max(5),
  region: NewsRegionSchema,
  category: NewsCategorySchema,
  title: z.string().min(6).max(60),
  summaryBullets: z.array(z.string().min(10).max(200)).min(2).max(3),
  context: z.string().min(30).max(500),
  sources: z.array(NewsSourceSchema).min(1).max(4),
  distinctOutletCount: z.number().int().min(1),
  latestPublishedAt: z.string().datetime({ offset: true }),
});
export type NewsItem = z.infer<typeof NewsItemSchema>;

export const BriefGeneratorMetaSchema = z.object({
  model: z.string().min(1),
  totalCandidatesFetched: z.number().int().nonnegative(),
  totalVerifiedUrls: z.number().int().nonnegative(),
  feedCount: z.number().int().positive(),
});
export type BriefGeneratorMeta = z.infer<typeof BriefGeneratorMetaSchema>;

export const MorningBriefSchema = z.object({
  schemaVersion: z.literal('1.0'),
  editionDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Must be YYYY-MM-DD in Asia/Taipei'),
  editionLabel: z.string().min(1),
  generatedAt: z.string().datetime({ offset: true }),
  generator: BriefGeneratorMetaSchema,
  taiwan: z.array(NewsItemSchema).length(5),
  world: z.array(NewsItemSchema).length(5),
});
export type MorningBrief = z.infer<typeof MorningBriefSchema>;

/**
 * Schema strictly enforced on Gemini Structured Output.
 * Notice: NO URL field exists here by design — the model may ONLY return verified `sourceRefIds`
 * from the candidate pool, preventing URL hallucination.
 */
export const GeminiClusteredStorySchema = z.object({
  category: NewsCategorySchema,
  title: z.string().min(6).max(52),
  summaryBullets: z.array(z.string().min(10).max(160)).min(2).max(3),
  context: z.string().min(30).max(420),
  sourceRefIds: z.array(z.string().min(1)).min(1).max(4),
});
export type GeminiClusteredStory = z.infer<typeof GeminiClusteredStorySchema>;

export const GeminiBriefOutputSchema = z.object({
  taiwan: z.array(GeminiClusteredStorySchema).length(5),
  world: z.array(GeminiClusteredStorySchema).length(5),
});
export type GeminiBriefOutput = z.infer<typeof GeminiBriefOutputSchema>;

export const FeedSourceEntrySchema = z.object({
  id: z.string().min(1),
  outletKey: z.string().min(1),
  outletName: z.string().min(1),
  region: NewsRegionSchema,
  topic: z.string().min(1),
  rssUrl: z.string().url(),
  allowedDomains: z.array(z.string().min(1)).min(1),
  language: z.string().min(2),
});
export type FeedSourceEntry = z.infer<typeof FeedSourceEntrySchema>;

export const SourcesConfigSchema = z.object({
  version: z.string().min(1),
  description: z.string().optional(),
  trackingParamsToStrip: z.array(z.string()),
  sources: z.array(FeedSourceEntrySchema).min(1),
});
export type SourcesConfig = z.infer<typeof SourcesConfigSchema>;
