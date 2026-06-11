// ─── FETCH IMAGES ────────────────────────────────────────────────────────────
// Full pipeline: generate queries → search Bing → download best candidate →
// optimize to webp → write public/images/ + update images-metadata.json.
//
//   npm run images:fetch            # fetch every moment that has no image yet
//   npm run images:fetch -- --force # re-fetch ALL moments (overwrite existing)
//
// Already-fetched moments are skipped by default (caching, spec #9).

import { assertSearchConfigured } from "./lib/env.ts";
import { runPipeline } from "./lib/runner.ts";

const force = process.argv.includes("--force");

async function main() {
  assertSearchConfigured();
  await runPipeline({
    title: force
      ? "Fetching images for ALL 250 moments (forced re-fetch)…"
      : "Fetching images for all moments without artwork…",
    shouldProcess: (entry, fileExists) => {
      if (force) return true;
      // Process anything not yet OK, or whose file went missing on disk.
      return entry.status !== "ok" || !fileExists;
    },
  });
}

main().catch((err) => {
  console.error("\nfetch-images failed:", err instanceof Error ? err.message : err);
  process.exit(1);
});
