// ─── IMAGE METADATA LOADER (app side) ────────────────────────────────────────
// Loads `public/images-metadata.json` once, caches it in module scope (so every
// card shares a single fetch — requirement #9, caching), and exposes a tiny hook
// + lookup helpers for the React components.

import { useEffect, useState } from "react";
import type { ImageMetadataFile, MomentImageMeta } from "../types/moment";

const METADATA_URL = `${import.meta.env.BASE_URL}images-metadata.json`;

// Module-level cache shared across all consumers for the lifetime of the page.
let cache: Map<number, MomentImageMeta> | null = null;
let inFlight: Promise<Map<number, MomentImageMeta>> | null = null;

async function loadMetadata(): Promise<Map<number, MomentImageMeta>> {
  if (cache) return cache;
  if (inFlight) return inFlight;

  inFlight = fetch(METADATA_URL, { cache: "force-cache" })
    .then(async (res) => {
      if (!res.ok) throw new Error(`metadata ${res.status}`);
      const data = (await res.json()) as ImageMetadataFile;
      const map = new Map<number, MomentImageMeta>();
      for (const entry of data) map.set(entry.id, entry);
      cache = map;
      return map;
    })
    .catch(() => {
      // No metadata yet (pipeline not run). Cache an empty map so we don't refetch.
      cache = new Map();
      return cache;
    })
    .finally(() => {
      inFlight = null;
    });

  return inFlight;
}

/**
 * React hook returning the metadata lookup map. Returns an empty map until the
 * file has loaded (and forever if it 404s — the app then falls back to emoji).
 */
export function useImageMetadata(): {
  byId: Map<number, MomentImageMeta>;
  ready: boolean;
} {
  const [byId, setById] = useState<Map<number, MomentImageMeta>>(cache ?? new Map());
  const [ready, setReady] = useState<boolean>(cache !== null);

  useEffect(() => {
    let active = true;
    loadMetadata().then((map) => {
      if (!active) return;
      setById(map);
      setReady(true);
    });
    return () => {
      active = false;
    };
  }, []);

  return { byId, ready };
}

/** Resolve the displayable image URL for a moment, or null if none. */
export function resolveImage(meta: MomentImageMeta | undefined): string | null {
  if (!meta) return null;
  return meta.status === "ok" && meta.image ? meta.image : null;
}
