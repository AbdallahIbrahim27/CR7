// Read/merge/write public/images-metadata.json — the contract with the React app.
import fs from "fs-extra";
import { MOMENTS } from "../../src/data/moments.ts";
import { buildMomentQuery } from "../../src/lib/queryBuilder.ts";
import type { Moment, MomentImageMeta } from "../../src/types/moment.ts";
import { METADATA_PATH } from "./paths.ts";

/** Build a fresh "missing" entry (queries + AI prompt, no image yet). */
export function buildBaseEntry(m: Moment, nowIso: string): MomentImageMeta {
  const q = buildMomentQuery(m);
  return {
    id: m.id,
    title: m.title,
    year: m.year,
    club: m.club,
    category: m.category,
    query: q.query,
    fallbackQuery: q.fallbackQuery,
    image: null,
    source: null,
    width: null,
    height: null,
    status: "missing",
    aiPrompt: q.aiPrompt,
    updatedAt: nowIso,
  };
}

export async function loadMetadata(): Promise<MomentImageMeta[]> {
  if (!(await fs.pathExists(METADATA_PATH))) return [];
  try {
    return (await fs.readJson(METADATA_PATH)) as MomentImageMeta[];
  } catch {
    return [];
  }
}

export async function saveMetadata(entries: MomentImageMeta[]): Promise<void> {
  const sorted = [...entries].sort((a, b) => a.id - b.id);
  await fs.ensureFile(METADATA_PATH);
  await fs.writeJson(METADATA_PATH, sorted, { spaces: 2 });
}

/**
 * Ensure every moment has an entry. Refreshes the generated query/fallback/aiPrompt
 * fields (in case the dataset or query logic changed) while PRESERVING any
 * already-fetched image/source/dimensions/status. Returns the merged list.
 */
export function syncEntries(existing: MomentImageMeta[], nowIso: string): MomentImageMeta[] {
  const byId = new Map(existing.map((e) => [e.id, e]));

  return MOMENTS.map((m) => {
    const base = buildBaseEntry(m, nowIso);
    const prev = byId.get(m.id);
    if (!prev) return base;

    // Keep fetched artwork; refresh descriptive + generated fields.
    return {
      ...base,
      image: prev.image,
      source: prev.source,
      width: prev.width,
      height: prev.height,
      status: prev.status,
      updatedAt: prev.updatedAt ?? nowIso,
    };
  });
}
