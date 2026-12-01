import fs from 'node:fs';
import path from 'node:path';
import { fetchAndVerifyCandidates } from './lib/rss-fetcher.ts';

async function main(): Promise<void> {
  console.log('[fetch-candidates] Fetching whitelisted RSS feeds and verifying HTTP 200 URLs...');
  const result = await fetchAndVerifyCandidates();
  const tw = result.candidates.filter((c) => c.region === 'taiwan');
  const gl = result.candidates.filter((c) => c.region === 'world');

  console.log(
    `[fetch-candidates] Feeds: ${result.stats.succeededFeeds}/${result.stats.feedCount} ok | Fetched: ${result.stats.totalCandidatesFetched} | Verified HTTP 200: ${result.stats.totalVerifiedUrls} (TW=${tw.length}, GL=${gl.length})`,
  );

  if (result.stats.failedFeeds.length > 0) {
    console.warn(`[fetch-candidates] Failed feeds: ${result.stats.failedFeeds.join(', ')}`);
  }

  const outPath = path.resolve(process.cwd(), '.cache/verified-candidates.json');
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(
    outPath,
    JSON.stringify({ stats: result.stats, candidates: result.candidates }, null, 2),
    'utf-8',
  );
  console.log(`[fetch-candidates] Saved verified candidates to ${outPath}`);
}

main().catch((err) => {
  console.error('[fetch-candidates] Failed:', err);
  process.exit(1);
});
