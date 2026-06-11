// ─── FILL MISSING (last-resort) ──────────────────────────────────────────────
// For moments whose specific + fallback queries found nothing on Wikimedia
// Commons (abstract / future / very old moments), grab a real, era-appropriate
// generic Cristiano Ronaldo photo so every one of the 250 moments has artwork.
// Each missing moment is given a DIFFERENT candidate so they aren't identical.
//
//   npx tsx scripts/fill-missing.ts

import { MOMENTS } from "../src/data/moments.ts";
import { buildFilename } from "../src/lib/queryBuilder.ts";
import { downloadAndOptimize } from "./lib/download.ts";
import { loadMetadata, saveMetadata } from "./lib/metadataStore.ts";
import { publicImageUrl } from "./lib/paths.ts";
import { searchImages } from "./lib/searchProvider.ts";

const MOMENTS_BY_ID = new Map(MOMENTS.map((m) => [m.id, m]));
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

// Broad, era-appropriate queries to draw real CR7 photos from, decade by decade.
function broadQueries(year: number, club: string): string[] {
  const qs = [`Cristiano Ronaldo ${club} ${year}`, `Cristiano Ronaldo ${year}`];
  if (year <= 2008) qs.push("Cristiano Ronaldo Manchester United");
  else if (year <= 2018) qs.push("Cristiano Ronaldo Real Madrid");
  else if (year <= 2021) qs.push("Cristiano Ronaldo Juventus");
  else qs.push("Cristiano Ronaldo Al Nassr", "Cristiano Ronaldo Portugal");
  qs.push("Cristiano Ronaldo");
  return qs;
}

async function main() {
  const meta = await loadMetadata();
  const missing = meta.filter((e) => e.status !== "ok");
  console.log(`Filling ${missing.length} still-missing moment(s) with generic CR7 photos…\n`);

  let filled = 0;
  // A rotating offset so each moment picks a different candidate from the pool.
  let pick = 0;

  for (const entry of missing) {
    const moment = MOMENTS_BY_ID.get(entry.id);
    const filename = moment ? buildFilename(moment) : `${String(entry.id).padStart(3, "0")}.webp`;
    let done = false;

    for (const q of broadQueries(entry.year, entry.club)) {
      let candidates: { url: string; hostPage: string }[] = [];
      try {
        candidates = await searchImages(q);
      } catch {
        candidates = [];
      }
      if (!candidates.length) continue;

      // Try a handful, starting at a rotating offset so photos differ.
      for (let k = 0; k < Math.min(candidates.length, 8); k++) {
        const c = candidates[(pick + k) % candidates.length];
        await sleep(800);
        try {
          const out = await downloadAndOptimize(c.url, filename);
          entry.image = publicImageUrl(filename);
          entry.source = c.hostPage;
          entry.width = out.width;
          entry.height = out.height;
          entry.status = "ok";
          entry.updatedAt = new Date().toISOString();
          await saveMetadata(meta);
          filled += 1;
          pick += 3;
          console.log(`  ✓ #${entry.id} ${entry.title}  (${q})`);
          done = true;
          break;
        } catch {
          // try next candidate
        }
      }
      if (done) break;
    }

    if (!done) console.log(`  ✗ #${entry.id} ${entry.title}  — still no photo`);
  }

  console.log(`\nDone — ${filled} filled, ${missing.length - filled} still missing.`);
}

main().catch((e) => {
  console.error("fill-missing failed:", e instanceof Error ? e.message : e);
  process.exit(1);
});
