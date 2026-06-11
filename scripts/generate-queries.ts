// ─── GENERATE QUERIES (no network) ───────────────────────────────────────────
// Builds public/images-metadata.json with an intelligent search query, a
// fallback query, a deterministic filename and an AI fallback prompt for every
// moment. Runs with NO API key, so it is wired as a pre-step for `dev`/`build`.
//
//   npm run images:queries

import { loadMetadata, saveMetadata, syncEntries } from "./lib/metadataStore.ts";
import { METADATA_PATH } from "./lib/paths.ts";

async function main() {
  const nowIso = new Date().toISOString();
  const merged = syncEntries(await loadMetadata(), nowIso);
  await saveMetadata(merged);

  const withImages = merged.filter((m) => m.status === "ok").length;

  console.log(`\nGenerated queries + AI prompts for ${merged.length} moments.`);
  console.log(`→ ${METADATA_PATH}`);
  console.log(`Images already fetched: ${withImages} / ${merged.length}\n`);

  // Show a few examples so the query quality is visible at a glance.
  const samples = [21, 20, 53, 60, 78].map((id) => merged.find((m) => m.id === id)).filter(Boolean);
  console.log("Sample queries:");
  for (const s of samples) {
    console.log(`  #${s!.id} ${s!.title}`);
    console.log(`     query    : ${s!.query}`);
    console.log(`     fallback : ${s!.fallbackQuery}`);
  }
  console.log("");
}

main().catch((err) => {
  console.error("generate-queries failed:", err);
  process.exit(1);
});
