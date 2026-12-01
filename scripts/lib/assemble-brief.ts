import {
  GeminiBriefOutputSchema,
  MorningBriefSchema,
  type GeminiBriefOutput,
  type GeminiClusteredStory,
  type MorningBrief,
  type NewsItem,
  type NewsRegion,
  type NewsSource,
} from '../../src/types/news.ts';
import type { VerifiedCandidate } from './rss-fetcher.ts';
import { formatTaipeiIso, getTaipeiEditionInfo } from './time-tw.ts';

interface AssembleOptions {
  model: string;
  totalCandidatesFetched: number;
  totalVerifiedUrls: number;
  feedCount: number;
  generatedAt?: Date;
}

function resolveSourcesFromRefIds(
  sourceRefIds: string[],
  refMap: Map<string, VerifiedCandidate>,
  storyTitle: string,
): { sources: NewsSource[]; distinctOutletCount: number; latestPublishedAt: string } {
  const uniqueIds = [...new Set(sourceRefIds.map((id) => id.trim()))];
  const resolvedCandidates: VerifiedCandidate[] = [];

  for (const refId of uniqueIds) {
    const candidate = refMap.get(refId);
    if (!candidate) {
      console.warn(`[assemble] Ignoring unknown refId "${refId}" for story "${storyTitle}"`);
      continue;
    }
    resolvedCandidates.push(candidate);
  }

  if (resolvedCandidates.length === 0) {
    throw new Error(
      `Anti-hallucination check failed: story "${storyTitle}" has zero valid verified refIds (got: ${sourceRefIds.join(', ')})`,
    );
  }

  // Deduplicate by outletKey so we showcase distinct media outlets side-by-side for cross-verification.
  const byOutlet = new Map<string, VerifiedCandidate>();
  for (const candidate of resolvedCandidates) {
    const existing = byOutlet.get(candidate.outletKey);
    if (!existing || candidate.publishedAt > existing.publishedAt) {
      byOutlet.set(candidate.outletKey, candidate);
    }
  }

  const distinctCandidates = [...byOutlet.values()].slice(0, 4);
  const sources: NewsSource[] = distinctCandidates.map((c) => ({
    refId: c.refId,
    outletKey: c.outletKey,
    outletName: c.outletName,
    articleTitle: c.title,
    url: c.url,
    publishedAt: c.publishedAt,
    verifiedAt: c.verifiedAt,
  }));

  const latestPublishedAt = sources
    .map((s) => s.publishedAt)
    .sort((a, b) => (a > b ? -1 : 1))[0];

  return {
    sources,
    distinctOutletCount: sources.length,
    latestPublishedAt,
  };
}

function buildSectionItems(
  stories: GeminiClusteredStory[],
  region: NewsRegion,
  refMap: Map<string, VerifiedCandidate>,
): NewsItem[] {
  const prefix = region === 'taiwan' ? 'tw' : 'world';
  return stories.map((story, idx) => {
    const { sources, distinctOutletCount, latestPublishedAt } = resolveSourcesFromRefIds(
      story.sourceRefIds,
      refMap,
      story.title,
    );

    return {
      id: `${prefix}-${idx + 1}`,
      rank: idx + 1,
      region,
      category: story.category,
      title: story.title.trim(),
      summaryBullets: story.summaryBullets.map((b) => b.trim()),
      context: story.context.trim(),
      sources,
      distinctOutletCount,
      latestPublishedAt,
    };
  });
}

/**
 * Strictly maps AI-returned `sourceRefIds` back to verified real media URLs from `refMap`,
 * guaranteeing zero AI-invented URLs and validating the complete payload via Zod.
 */
export function assembleMorningBrief(
  rawAiOutput: GeminiBriefOutput,
  refMap: Map<string, VerifiedCandidate>,
  options: AssembleOptions,
): MorningBrief {
  const validatedAi = GeminiBriefOutputSchema.parse(rawAiOutput);
  const now = options.generatedAt ?? new Date();
  const { editionDate, editionLabel } = getTaipeiEditionInfo(now);

  const brief: MorningBrief = {
    schemaVersion: '1.0',
    editionDate,
    editionLabel,
    generatedAt: formatTaipeiIso(now),
    generator: {
      model: options.model,
      totalCandidatesFetched: options.totalCandidatesFetched,
      totalVerifiedUrls: options.totalVerifiedUrls,
      feedCount: options.feedCount,
    },
    taiwan: buildSectionItems(validatedAi.taiwan, 'taiwan', refMap),
    world: buildSectionItems(validatedAi.world, 'world', refMap),
  };

  return MorningBriefSchema.parse(brief);
}
