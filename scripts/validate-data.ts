import fs from 'node:fs';
import path from 'node:path';
import { MorningBriefSchema } from '../src/types/news.ts';
import { isAllowedDomain, loadSourcesConfig, verifyUrlHttp200 } from './lib/rss-fetcher.ts';

const DATA_PATH = path.resolve(process.cwd(), 'public/data/latest.json');

async function main(): Promise<void> {
  const checkUrls = process.argv.includes('--check-urls');

  if (!fs.existsSync(DATA_PATH)) {
    throw new Error(`Missing data file: ${DATA_PATH}`);
  }

  const config = loadSourcesConfig();
  const allowedDomains = [...new Set(config.sources.flatMap((s) => s.allowedDomains))];
  const trackingParams = new Set(config.trackingParamsToStrip.map((p) => p.toLowerCase()));

  const parsed = MorningBriefSchema.parse(JSON.parse(fs.readFileSync(DATA_PATH, 'utf-8')));
  const allItems = [...parsed.taiwan, ...parsed.world];
  const allSources = allItems.flatMap((item) => item.sources);

  for (const source of allSources) {
    if (!isAllowedDomain(source.url, allowedDomains)) {
      throw new Error(`URL not in whitelist domains: ${source.url} (${source.outletName})`);
    }
  }

  if (checkUrls) {
    console.log(`[validate-data] Checking HTTP 200 on ${allSources.length} source URLs...`);
    const results = await Promise.all(
      allSources.map(async (source) => {
        const res = await verifyUrlHttp200(source.url, allowedDomains, trackingParams);
        return { source, ok: res.ok, status: res.status };
      }),
    );

    const failed = results.filter((r) => !r.ok);
    if (failed.length > 0) {
      for (const f of failed) {
        console.error(
          `[validate-data] FAILED (${f.status ?? 'ERR'}): [${f.source.refId}] ${f.source.outletName} -> ${f.source.url}`,
        );
      }
      throw new Error(`${failed.length}/${allSources.length} source URLs failed HTTP 200 check`);
    }
    console.log(`[validate-data] All ${allSources.length} source URLs returned HTTP 200!`);
  }

  console.log(
    `[validate-data] OK: ${parsed.editionDate} (${parsed.editionLabel}) | TW=${parsed.taiwan.length}, World=${parsed.world.length}, Total verified links=${allSources.length}`,
  );
}

main().catch((err) => {
  console.error(`[validate-data] ERROR: ${err instanceof Error ? err.message : String(err)}`);
  process.exit(1);
});
