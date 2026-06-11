// ─── PIPELINE RUNNER ─────────────────────────────────────────────────────────
// Shared engine for `fetch-images` and `regenerate-missing-images`. Searches,
// downloads the best-scoring candidate (with fallbacks), optimizes to webp, and
// persists progress to images-metadata.json after every item (resumable/cached).

import fs from "fs-extra";
import { resolve } from "node:path";
import pLimit from "p-limit";
import type { MomentImageMeta } from "../../src/types/moment.ts";
import { downloadAndOptimize } from "./download.ts";
import { config } from "./env.ts";
import { buildFilename } from "../../src/lib/queryBuilder.ts";
import { MOMENTS } from "../../src/data/moments.ts";
import { loadMetadata, saveMetadata, syncEntries } from "./metadataStore.ts";
import { IMAGES_DIR, publicImageUrl } from "./paths.ts";
import { createProgress } from "./progress.ts";
import { searchImages } from "./searchProvider.ts";

const MOMENTS_BY_ID = new Map(MOMENTS.map((m) => [m.id, m]));
const MAX_DOWNLOAD_ATTEMPTS = 6;

export interface RunOptions {
  title: string;
  /** Decide whether an entry should be (re)processed. */
  shouldProcess: (entry: MomentImageMeta, fileExists: boolean) => boolean;
}

async function imageFileExists(entry: MomentImageMeta): Promise<boolean> {
  if (!entry.image) return false;
  const filename = entry.image.replace(/^\/?images\//, "");
  return fs.pathExists(resolve(IMAGES_DIR, filename));
}

/** Try each candidate URL until one downloads & optimizes successfully. */
async function tryDownloadBest(
  candidates: { url: string; hostPage: string }[],
  filename: string
): Promise<{ source: string; width: number; height: number } | null> {
  let attempts = 0;
  for (const c of candidates) {
    if (attempts >= MAX_DOWNLOAD_ATTEMPTS) break;
    attempts += 1;
    try {
      const out = await downloadAndOptimize(c.url, filename);
      return { source: c.hostPage, width: out.width, height: out.height };
    } catch {
      // Try the next candidate.
    }
  }
  return null;
}

async function processEntry(entry: MomentImageMeta): Promise<MomentImageMeta> {
  const moment = MOMENTS_BY_ID.get(entry.id);
  const filename = moment ? buildFilename(moment) : `${String(entry.id).padStart(3, "0")}.webp`;

  // Primary query, then the broader fallback query.
  for (const query of [entry.query, entry.fallbackQuery]) {
    let candidates: { url: string; hostPage: string }[] = [];
    try {
      candidates = await searchImages(query);
    } catch {
      candidates = [];
    }
    const result = await tryDownloadBest(candidates, filename);
    if (result) {
      return {
        ...entry,
        image: publicImageUrl(filename),
        source: result.source,
        width: result.width,
        height: result.height,
        status: "ok",
        updatedAt: new Date().toISOString(),
      };
    }
  }

  // Nothing usable found — keep the AI fallback prompt for downstream use (#10).
  return {
    ...entry,
    image: null,
    source: null,
    width: null,
    height: null,
    status: "missing",
    updatedAt: new Date().toISOString(),
  };
}

export async function runPipeline({ title, shouldProcess }: RunOptions): Promise<void> {
  const nowIso = new Date().toISOString();
  const merged = syncEntries(await loadMetadata(), nowIso);
  await saveMetadata(merged); // persist freshly-generated queries up front

  // Decide the work set.
  const entries = await Promise.all(
    merged.map(async (e) => ({ entry: e, exists: await imageFileExists(e) }))
  );
  const targets = entries.filter(({ entry, exists }) => shouldProcess(entry, exists)).map((x) => x.entry);

  console.log(`\n${title}`);
  console.log(`Total moments: ${merged.length}  ·  to process: ${targets.length}\n`);

  if (targets.length === 0) {
    console.log("Nothing to do — every image is already present. ✅\n");
    return;
  }

  const byId = new Map(merged.map((e) => [e.id, e]));
  const progress = createProgress(targets.length, "Fetching");
  const limit = pLimit(config.concurrency);
  let ok = 0;
  let missing = 0;

  await Promise.all(
    targets.map((target) =>
      limit(async () => {
        const updated = await processEntry(target);
        byId.set(updated.id, updated);
        if (updated.status === "ok") ok += 1;
        else missing += 1;
        // Persist after each item so the run is resumable & cached.
        await saveMetadata([...byId.values()]);
        const mark = updated.status === "ok" ? "✓" : "✗";
        progress.tick(`${mark} #${updated.id} ${updated.title.slice(0, 40)}`);
      })
    )
  );

  progress.done(`done — ${ok} fetched, ${missing} still missing`);

  if (missing > 0) {
    console.log(
      `\n${missing} moment(s) have no photo. Their AI fallback prompts are stored in ` +
        `images-metadata.json (field "aiPrompt") for text-to-image generation.\n`
    );
  }
}
