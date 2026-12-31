// Reads the employer boards through the deployed app's own matcher and writes
// one snapshot per market. No CV, no profile and nothing personal is read.
import { writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { chromium } from 'playwright';

const base = (process.env.SNAP_BASE || 'https://career-check-demo.surge.sh').replace(/\/$/, '');
const outDir = process.argv[2] || 'snap';
const markets = (process.env.SNAP_MARKETS || 'leipzig,berlin,frankfurt,munich,germany').split(',').filter(Boolean);

mkdirSync(outDir, { recursive: true });
const browser = await chromium.launch({ headless: true });
const page = await browser.newPage();
await page.goto(`${base}/`, { waitUntil: 'load' });
await page.waitForTimeout(1000);

for (const market of markets) {
  const out = await page.evaluate(async id => {
    const mod = await import('./assets/open-boards.mjs');
    const started = performance.now();
    const result = await mod.readMarket(id, { force: true });
    return { ms: Math.round(performance.now() - started), result };
  }, market);
  const at = new Date().toISOString();
  const file = join(outDir, `${market}.json`);
  writeFileSync(file, JSON.stringify({ market, at, ms: out.ms, result: out.result }));
  console.log(`${market}: ${out.result.jobs.length} listings in ${out.ms} ms`);
}
await browser.close();
