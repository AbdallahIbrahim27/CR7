// Centralized, typed pipeline configuration loaded from `.env`.
import "dotenv/config";

function int(name: string, fallback: number): number {
  const raw = process.env[name];
  const n = raw ? Number.parseInt(raw, 10) : NaN;
  return Number.isFinite(n) ? n : fallback;
}

const bingKey = process.env.BING_SEARCH_KEY ?? "";

// Provider:
//   "bingscrape" (free, no key) — scrapes Bing's image-search results page for
//      real, moment-specific editorial/press photos. Best relevance.
//   "commons"   (free, no key) — Wikimedia Commons. CC-licensed but only ~60
//      generic Ronaldo photos exist, so most moments share/repeat images.
//   "bing"      — official Bing Image Search v7 API (needs BING_SEARCH_KEY).
// Defaults to bing when a key is present, otherwise bingscrape for the best
// out-of-the-box relevance with no key.
const provider = (process.env.SEARCH_PROVIDER ?? (bingKey ? "bing" : "bingscrape")) as
  | "commons"
  | "bing"
  | "bingscrape";

export const config = {
  provider,
  bingKey,
  bingEndpoint:
    process.env.BING_SEARCH_ENDPOINT ?? "https://api.bing.microsoft.com/v7.0/images/search",
  commonsEndpoint:
    process.env.COMMONS_ENDPOINT ?? "https://commons.wikimedia.org/w/api.php",
  market: process.env.BING_SEARCH_MARKET ?? "en-US",
  candidates: int("SEARCH_CANDIDATES", 20),
  concurrency: int("FETCH_CONCURRENCY", 5),
  maxWidth: int("IMAGE_MAX_WIDTH", 1600),
  webpQuality: int("IMAGE_WEBP_QUALITY", 85),
  // Wikimedia requires a descriptive User-Agent.
  userAgent:
    process.env.PIPELINE_USER_AGENT ??
    "CR7-Tribute-Pipeline/1.0 (educational project; contact: local)",
} as const;

export function assertSearchConfigured(): void {
  if (config.provider === "bing" && !config.bingKey) {
    throw new Error(
      "SEARCH_PROVIDER=bing but BING_SEARCH_KEY is not set. Add a key to .env, or " +
        "set SEARCH_PROVIDER=commons (default) to use the free Wikimedia Commons source."
    );
  }
}
