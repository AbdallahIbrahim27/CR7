// ─── DOMAIN TYPES ─────────────────────────────────────────────────────────────
// Shared across the React app and the Node image pipeline. Keep this file free of
// any runtime/Node-specific imports so it can be consumed in the browser too.

/** A single career moment in the timeline. */
export interface Moment {
  id: number;
  year: number;
  title: string;
  description: string;
  /** Free-text grouping used by the category filter (e.g. "Awards", "Records"). */
  category: string;
  /** The club/national team associated with the moment. */
  club: string;
  /** Decorative emoji used as the graceful fallback when no image is available. */
  emoji: string;
}

export type CareerStage =
  | "Sporting CP"
  | "Manchester United"
  | "Real Madrid"
  | "Juventus"
  | "Al Nassr"
  | "Portugal"
  | "All";

/** A headline career statistic rendered in the "By The Numbers" section. */
export interface CareerStat {
  label: string;
  value: number;
  suffix: string;
}

/** The status of a moment's image in the pipeline. */
export type ImageStatus = "ok" | "missing";

/**
 * One entry in `public/images-metadata.json`. This is the contract between the
 * Node pipeline (writer) and the React app (reader).
 */
export interface MomentImageMeta {
  id: number;
  title: string;
  year: number;
  club: string;
  category: string;

  /** The intelligent primary search query used to find the image. */
  query: string;
  /** A broader query used if the primary one returns nothing usable. */
  fallbackQuery: string;

  /** Public path to the optimized webp image, or null if none was found. */
  image: string | null;
  /** Origin page / direct URL the image was downloaded from, for attribution. */
  source: string | null;

  width: number | null;
  height: number | null;

  status: ImageStatus;

  /** Ready-to-use text-to-image prompt, used when `image` is null. */
  aiPrompt: string;

  /** ISO timestamp of the last time this entry was touched by the pipeline. */
  updatedAt: string | null;
}

/** The full metadata file is just a list of entries. */
export type ImageMetadataFile = MomentImageMeta[];
