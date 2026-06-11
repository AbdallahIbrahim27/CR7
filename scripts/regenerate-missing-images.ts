// ─── REGENERATE MISSING IMAGES ───────────────────────────────────────────────
// Only processes moments that still have no usable image — i.e. status is
// "missing", or the metadata points at a file that no longer exists on disk.
// Existing artwork is never touched. (Spec #11)
//
//   npm run images:missing

import { assertSearchConfigured } from "./lib/env.ts";
import { runPipeline } from "./lib/runner.ts";

async function main() {
  assertSearchConfigured();
  await runPipeline({
    title: "Regenerating only the missing images…",
    shouldProcess: (entry, fileExists) =>
      entry.status !== "ok" || !entry.image || !fileExists,
  });
}

main().catch((err) => {
  console.error("\nregenerate-missing-images failed:", err instanceof Error ? err.message : err);
  process.exit(1);
});
