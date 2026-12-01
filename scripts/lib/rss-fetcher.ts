import fs from 'node:fs';
import path from 'node:path';
import Parser from 'rss-parser';
import {
  SourcesConfigSchema,
  type FeedSourceEntry,
  type NewsRegion,
  type SourcesConfig,
} from '../../src/types/news.ts';
import { formatTaipeiIso } from './time-tw.ts';

export interface VerifiedCandidate {
  refId: string;
  region: NewsRegion;
  feedId: string;
  outletKey: string;
  outletName: string;
  topic: string;
  language: string;
  title: string;
  snippet: string;
  url: string;
  publishedAt: string;
  verifiedAt: string;
}

export interface FetchCandidatesResult {
  candidates: VerifiedCandidate[];
  refMap: Map<string, VerifiedCandidate>;
  stats: {
    feedCount: number;
    succeededFeeds: number;
    failedFeeds: string[];
    totalCandidatesFetched: number;
    totalVerifiedUrls: number;
  };
}

interface RawCandidate {
  feed: FeedSourceEntry;
  title: string;
  snippet: string;
  rawUrl: string;
  cleanedUrl: string;
  publishedAt: string;
  publishedMs: number;
}

const REQUEST_HEADERS: Record<string, string> = {
  'User-Agent':
    'Mozilla/5.0 (compatible; MorningBriefBot/1.0; +https://kerkerlai.github.io/morning-brief/)',
  Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
  'Accept-Language': 'zh-TW,zh;q=0.9,en-US;q=0.8,en;q=0.7',
};

const MAX_ITEMS_PER_FEED = 14;
const VERIFY_CONCURRENCY = 12;
const MAX_AGE_HOURS = 48;

export function loadSourcesConfig(
  configPath = path.resolve(process.cwd(), 'config/sources.json'),
): SourcesConfig {
  const raw = fs.readFileSync(configPath, 'utf-8');
  return SourcesConfigSchema.parse(JSON.parse(raw));
}

export function stripHtml(input: string | undefined): string {
  if (!input) return '';
  return input
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/\s+/g, ' ')
    .trim();
}

export function cleanArticleUrl(rawUrl: string, trackingParams: Set<string>): string | null {
  try {
    const parsed = new URL(rawUrl.trim());
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return null;
    }

    for (const key of [...parsed.searchParams.keys()]) {
      const lower = key.toLowerCase();
      if (trackingParams.has(lower) || lower.startsWith('utm_') || lower.startsWith('at_')) {
        parsed.searchParams.delete(key);
      }
    }

    parsed.hash = '';
    return parsed.toString();
  } catch {
    return null;
  }
}

export function isAllowedDomain(urlString: string, allowedDomains: string[]): boolean {
  try {
    const hostname = new URL(urlString).hostname.toLowerCase();
    return allowedDomains.some((domain) => {
      const target = domain.toLowerCase();
      return hostname === target || hostname.endsWith(`.${target}`);
    });
  } catch {
    return false;
  }
}

function isLikelySoft404(originalUrl: string, finalUrl: string): boolean {
  try {
    const orig = new URL(originalUrl);
    const fin = new URL(finalUrl);
    const pathLower = fin.pathname.toLowerCase();

    if (
      pathLower.includes('/404') ||
      pathLower.includes('/not-found') ||
      pathLower.includes('/error')
    ) {
      return true;
    }

    if (orig.pathname.length > 8 && (fin.pathname === '/' || fin.pathname === '')) {
      return true;
    }

    return false;
  } catch {
    return true;
  }
}

export async function verifyUrlHttp200(
  url: string,
  allowedDomains: string[],
  trackingParams: Set<string>,
): Promise<{ ok: boolean; finalUrl?: string; verifiedAt?: string; status?: number }> {
  const attempt = async (method: 'HEAD' | 'GET') => {
    const response = await fetch(url, {
      method,
      redirect: 'follow',
      headers: REQUEST_HEADERS,
      signal: AbortSignal.timeout(9000),
    });

    // Release response body immediately if GET was used so sockets aren't held open.
    if (method === 'GET' && response.body) {
      try {
        await response.body.cancel();
      } catch {
        // Ignore stream cancel errors
      }
    }

    return response;
  };

  try {
    let response = await attempt('HEAD');
    if (response.status !== 200) {
      response = await attempt('GET');
    }

    if (response.status !== 200) {
      return { ok: false, status: response.status };
    }

    const finalRaw = response.url || url;
    const cleanedFinal = cleanArticleUrl(finalRaw, trackingParams);
    if (!cleanedFinal) {
      return { ok: false, status: response.status };
    }

    if (!isAllowedDomain(cleanedFinal, allowedDomains)) {
      return { ok: false, status: response.status };
    }

    if (isLikelySoft404(url, cleanedFinal)) {
      return { ok: false, status: response.status };
    }

    return {
      ok: true,
      finalUrl: cleanedFinal,
      verifiedAt: formatTaipeiIso(new Date()),
      status: response.status,
    };
  } catch {
    return { ok: false };
  }
}

async function runWithConcurrency<T, R>(
  items: T[],
  limit: number,
  worker: (item: T) => Promise<R>,
): Promise<R[]> {
  const results: R[] = new Array(items.length);
  let cursor = 0;

  const workers = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (cursor < items.length) {
      const idx = cursor++;
      results[idx] = await worker(items[idx]);
    }
  });

  await Promise.all(workers);
  return results;
}

export async function fetchAndVerifyCandidates(
  configPath?: string,
): Promise<FetchCandidatesResult> {
  const config = loadSourcesConfig(configPath);
  const trackingParams = new Set(config.trackingParamsToStrip.map((p) => p.toLowerCase()));
  const parser = new Parser({
    timeout: 12000,
    headers: REQUEST_HEADERS,
  });

  const failedFeeds: string[] = [];
  const rawCandidates: RawCandidate[] = [];
  const nowMs = Date.now();
  const maxAgeMs = MAX_AGE_HOURS * 60 * 60 * 1000;

  await Promise.all(
    config.sources.map(async (feed) => {
      try {
        const response = await fetch(feed.rssUrl, {
          headers: REQUEST_HEADERS,
          redirect: 'follow',
          signal: AbortSignal.timeout(12000),
        });
        if (!response.ok) {
          throw new Error(`HTTP ${response.status}`);
        }
        const xmlText = await response.text();
        const parsed = await parser.parseString(xmlText);

        let acceptedForFeed = 0;
        for (const item of parsed.items ?? []) {
          if (acceptedForFeed >= MAX_ITEMS_PER_FEED) break;
          const rawLink = item.link?.trim();
          const title = stripHtml(item.title);
          if (!rawLink || !title || title.length < 4) continue;

          const cleanedUrl = cleanArticleUrl(rawLink, trackingParams);
          if (!cleanedUrl) continue;

          // Allow FeedBurner redirect links to be verified during HTTP resolution,
          // otherwise enforce domain whitelist up front.
          const host = new URL(cleanedUrl).hostname.toLowerCase();
          const isFeedProxy =
            host.includes('feedburner.com') || host.includes('feedproxy.google.com');
          if (!isFeedProxy && !isAllowedDomain(cleanedUrl, feed.allowedDomains)) {
            continue;
          }

          const rawDate = item.isoDate || item.pubDate;
          const parsedDate = rawDate ? new Date(rawDate) : new Date();
          const publishedMs = Number.isNaN(parsedDate.getTime())
            ? nowMs
            : Math.min(parsedDate.getTime(), nowMs);

          // Skip stale items older than 48h (still allow up to 3 fallback items if feed is quiet)
          if (nowMs - publishedMs > maxAgeMs && acceptedForFeed >= 3) {
            continue;
          }

          const snippet = stripHtml(
            item.contentSnippet || item.summary || item.content || '',
          ).slice(0, 260);

          rawCandidates.push({
            feed,
            title,
            snippet,
            rawUrl: rawLink,
            cleanedUrl,
            publishedAt: formatTaipeiIso(new Date(publishedMs)),
            publishedMs,
          });
          acceptedForFeed++;
        }
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        failedFeeds.push(`${feed.id} (${message})`);
      }
    }),
  );

  // Deduplicate by cleanedUrl keeping the newest entry
  const uniqueByUrl = new Map<string, RawCandidate>();
  for (const candidate of rawCandidates.sort((a, b) => b.publishedMs - a.publishedMs)) {
    if (!uniqueByUrl.has(candidate.cleanedUrl)) {
      uniqueByUrl.set(candidate.cleanedUrl, candidate);
    }
  }

  const dedupedRaw = [...uniqueByUrl.values()];
  const verificationResults = await runWithConcurrency(
    dedupedRaw,
    VERIFY_CONCURRENCY,
    async (raw) => {
      const check = await verifyUrlHttp200(
        raw.cleanedUrl,
        raw.feed.allowedDomains,
        trackingParams,
      );
      return { raw, check };
    },
  );

  // Deduplicate again on final resolved URL (e.g., feedburner redirects pointing to same CNA article)
  const seenFinalUrls = new Set<string>();
  const verifiedTaiwan: VerifiedCandidate[] = [];
  const verifiedWorld: VerifiedCandidate[] = [];

  for (const { raw, check } of verificationResults) {
    if (!check.ok || !check.finalUrl || !check.verifiedAt) continue;
    if (seenFinalUrls.has(check.finalUrl)) continue;
    seenFinalUrls.add(check.finalUrl);

    const entry: Omit<VerifiedCandidate, 'refId'> = {
      region: raw.feed.region,
      feedId: raw.feed.id,
      outletKey: raw.feed.outletKey,
      outletName: raw.feed.outletName,
      topic: raw.feed.topic,
      language: raw.feed.language,
      title: raw.title,
      snippet: raw.snippet,
      url: check.finalUrl,
      publishedAt: raw.publishedAt,
      verifiedAt: check.verifiedAt,
    };

    if (raw.feed.region === 'taiwan') {
      verifiedTaiwan.push({
        ...entry,
        refId: `TW-${String(verifiedTaiwan.length + 1).padStart(3, '0')}`,
      });
    } else {
      verifiedWorld.push({
        ...entry,
        refId: `GL-${String(verifiedWorld.length + 1).padStart(3, '0')}`,
      });
    }
  }

  const candidates = [...verifiedTaiwan, ...verifiedWorld];
  const refMap = new Map(candidates.map((c) => [c.refId, c]));

  return {
    candidates,
    refMap,
    stats: {
      feedCount: config.sources.length,
      succeededFeeds: config.sources.length - failedFeeds.length,
      failedFeeds,
      totalCandidatesFetched: dedupedRaw.length,
      totalVerifiedUrls: candidates.length,
    },
  };
}
