import fs from 'node:fs';
import path from 'node:path';
import { MorningBriefSchema, type MorningBrief } from '../src/types/news.ts';
import { assembleMorningBrief } from './lib/assemble-brief.ts';
import { curateBriefWithGemini, getGeminiModelCandidates } from './lib/gemini-curator.ts';
import { fetchAndVerifyCandidates } from './lib/rss-fetcher.ts';

const OUTPUT_PATH = path.resolve(process.cwd(), 'public/data/latest.json');
const TEMP_PATH = `${OUTPUT_PATH}.tmp`;

const ATTEMPTS_PER_MODEL = 2;

function isModelNotFoundError(error: unknown): boolean {
  const msg = error instanceof Error ? error.message : String(error);
  return msg.includes('"code":404') || msg.includes('NOT_FOUND');
}

async function main(): Promise<void> {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    console.error(
      '[update-news] GEMINI_API_KEY environment variable is missing. Aborting without modifying public/data/latest.json.',
    );
    process.exit(1);
  }

  console.log('[update-news] Step 1/3: Fetching whitelisted RSS feeds and verifying HTTP 200 URLs...');
  const { candidates, refMap, stats } = await fetchAndVerifyCandidates();

  const twCount = candidates.filter((c) => c.region === 'taiwan').length;
  const glCount = candidates.filter((c) => c.region === 'world').length;

  console.log(
    `[update-news] Feeds: ${stats.succeededFeeds}/${stats.feedCount} succeeded | Candidates: ${stats.totalCandidatesFetched} fetched -> ${stats.totalVerifiedUrls} verified HTTP 200 (TW=${twCount}, GL=${glCount})`,
  );

  if (stats.failedFeeds.length > 0) {
    console.warn(`[update-news] Failed feeds (${stats.failedFeeds.length}): ${stats.failedFeeds.join(', ')}`);
  }

  if (twCount < 5 || glCount < 5) {
    throw new Error(
      `Insufficient verified candidates to build 5+5 brief (TW=${twCount}, GL=${glCount}). Existing latest.json preserved.`,
    );
  }

  const modelCandidates = getGeminiModelCandidates();
  console.log(
    `[update-news] Step 2/3: Clustering and summarizing with Gemini (priority: ${modelCandidates.join(' -> ')})...`,
  );

  let brief: MorningBrief | undefined;
  let lastError: unknown;

  for (const model of modelCandidates) {
    for (let attempt = 1; attempt <= ATTEMPTS_PER_MODEL; attempt++) {
      try {
        console.log(`[update-news] Calling ${model} (attempt ${attempt}/${ATTEMPTS_PER_MODEL})...`);
        const geminiOutput = await curateBriefWithGemini(candidates, apiKey, model);
        brief = assembleMorningBrief(geminiOutput, refMap, {
          model,
          totalCandidatesFetched: stats.totalCandidatesFetched,
          totalVerifiedUrls: stats.totalVerifiedUrls,
          feedCount: stats.feedCount,
        });
        console.log(`[update-news] Model ${model} succeeded and passed anti-hallucination verification.`);
        break;
      } catch (err) {
        lastError = err;
        const message = err instanceof Error ? err.message : String(err);
        console.warn(
          `[update-news] ${model} attempt ${attempt}/${ATTEMPTS_PER_MODEL} failed: ${message}`,
        );
        // If the model itself isn't available (404), skip straight to next fallback model
        if (isModelNotFoundError(err)) {
          break;
        }
        if (attempt < ATTEMPTS_PER_MODEL) {
          const delayMs = 6000 * attempt;
          console.log(`[update-news] Waiting ${delayMs / 1000}s before retry...`);
          await new Promise((r) => setTimeout(r, delayMs));
        }
      }
    }

    if (brief) break;
    console.warn(`[update-news] Falling back from ${model} to next available Gemini model...`);
  }

  if (!brief) {
    throw lastError instanceof Error
      ? lastError
      : new Error('Gemini curation failed across all fallback models. Existing latest.json preserved.');
  }

  console.log('[update-news] Step 3/3: Validating and atomically writing public/data/latest.json...');
  fs.mkdirSync(path.dirname(OUTPUT_PATH), { recursive: true });

  const serialized = `${JSON.stringify(brief, null, 2)}\n`;
  fs.writeFileSync(TEMP_PATH, serialized, 'utf-8');

  // Re-parse written temp file via shared Zod schema before atomic swap
  MorningBriefSchema.parse(JSON.parse(fs.readFileSync(TEMP_PATH, 'utf-8')));
  fs.renameSync(TEMP_PATH, OUTPUT_PATH);

  const multiTw = brief.taiwan.filter((i) => i.distinctOutletCount >= 2).length;
  const multiGl = brief.world.filter((i) => i.distinctOutletCount >= 2).length;

  console.log(
    `[update-news] Success! Edition ${brief.editionDate} (${brief.editionLabel}) via ${brief.generator.model} written to public/data/latest.json | Cross-verified stories: TW=${multiTw}/5, World=${multiGl}/5`,
  );
}

main().catch((error) => {
  if (fs.existsSync(TEMP_PATH)) {
    try {
      fs.unlinkSync(TEMP_PATH);
    } catch {
      // Ignore cleanup error
    }
  }
  console.error(
    `[update-news] ERROR: ${error instanceof Error ? error.message : String(error)}`,
  );
  console.error('[update-news] Existing public/data/latest.json was NOT overwritten.');
  process.exit(1);
});
