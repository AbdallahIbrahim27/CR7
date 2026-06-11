// ─── IMAGE SEARCH PROVIDER ───────────────────────────────────────────────────
// Returns scored image candidates for a query. Two backends behind one interface:
//
//   • commons (default, no key) — Wikimedia Commons. Real, CC-licensed photos.
//   • bing                      — Bing Image Search v7 (needs BING_SEARCH_KEY).
//
// Candidates are scored against the selection rules (#5): prefer real editorial
// photos / large landscape images / CR7 captions; avoid logos, memes, collages,
// thumbnails, screenshots, watermarks, fan edits and known junk hosts.
//
// NOTE: Microsoft has announced the retirement of the Bing Search APIs. The Bing
// branch follows the documented v7 contract; both branches normalize to the same
// RawCandidate shape so the scoring/ranking is identical.

import axios from "axios";
import { config } from "./env.ts";

export interface ImageCandidate {
  url: string; // direct, downloadable image URL
  hostPage: string; // page the image lives on (for attribution)
  name: string;
  width: number;
  height: number;
  encodingFormat: string;
  score: number;
}

interface RawCandidate {
  url: string;
  hostPage: string;
  name: string;
  width: number;
  height: number;
  encodingFormat: string;
}

// Clean editorial/press CDNs that serve un-watermarked, hotlinkable photos.
const PREFERRED_HOSTS = [
  "apnews", "ap.org", "reuters", "uefa.com", "fifa.com",
  "premierleague.com", "realmadrid.com", "manutd.com", "juventus.com", "espn",
  "skysports", "goal.com", "marca.com", "as.com", "bbc.co", "theguardian",
  "eurosport", "sportbible", "cnn.com", "nytimes", "wikimedia", "wikipedia",
  "mirror.co.uk", "dailymail", "telegraph", "independent", "standard.co.uk",
  "thesun.co.uk", "express.co.uk", "90min", "givemesport", "sportskeeda",
  "footballespana", "besoccer", "managingmadrid", "i.guim.co.uk", "static.",
];

const BLOCKED_HOSTS = [
  "pinterest", "ebay", "aliexpress", "amazon", "redbubble", "etsy", "teepublic",
  "lookaside.fbsbx", "wallpapercave", "wallpaperaccess", "deviantart", "tenor",
  "giphy", "9gag",
];

// Stock-photo hosts that only expose WATERMARKED previews when hotlinked. Not
// fully blocked (sometimes the only match), but heavily demoted so clean press
// photos win when available.
const WATERMARK_HOSTS = [
  "alamy", "gettyimages", "shutterstock", "dreamstime", "istockphoto",
  "123rf", "depositphotos", "agefotostock", "picture-alliance", "imago-images",
  "stock.adobe", "fineartamerica", "picfair",
];

const BAD_NAME_TOKENS = [
  "logo", "meme", "collage", "montage", "wallpaper", "sticker", "vector",
  "clipart", "cartoon", "fan art", "fanart", "fifa card", "ultimate team",
  "screenshot", "icon", "transparent", "jersey", "for sale", "drawing",
  "signature", "autograph", "coat of arms", "map of",
];

const lc = (s: string) => s.toLowerCase();

function scoreCandidate(v: RawCandidate): number {
  let score = 0;
  const host = lc(v.hostPage);
  const name = lc(v.name);
  const fmt = lc(v.encodingFormat);
  const { width, height } = v;

  if (PREFERRED_HOSTS.some((h) => host.includes(h))) score += 40;
  if (BLOCKED_HOSTS.some((h) => host.includes(h))) score -= 100;
  if (WATERMARK_HOSTS.some((h) => host.includes(h) || lc(v.url).includes(h))) score -= 60;

  for (const token of BAD_NAME_TOKENS) {
    if (name.includes(token)) score -= 25;
  }

  if (fmt.includes("jpeg") || fmt.includes("jpg")) score += 15;
  else if (fmt.includes("png")) score += 4;
  else if (fmt.includes("svg")) score -= 80; // vector graphic, never a photo
  else score -= 5;

  if (width >= 1200) score += 20;
  else if (width >= 800) score += 10;
  else if (width < 500) score -= 30;
  if (height < 400) score -= 20;

  const ar = height > 0 ? width / height : 0;
  if (ar >= 0.6 && ar <= 2.2) score += 12;
  else score -= 25;

  if (name.includes("ronaldo")) score += 10;

  return score;
}

// ─── Bing backend ─────────────────────────────────────────────────────────────
interface BingImageValue {
  contentUrl?: string;
  hostPageUrl?: string;
  name?: string;
  width?: number;
  height?: number;
  encodingFormat?: string;
}

async function callBing(query: string, count: number): Promise<RawCandidate[]> {
  const { data } = await axios.get<{ value?: BingImageValue[] }>(config.bingEndpoint, {
    params: { q: query, count, imageType: "Photo", safeSearch: "Strict", mkt: config.market, size: "Large" },
    headers: { "Ocp-Apim-Subscription-Key": config.bingKey },
    timeout: 20_000,
  });
  return (data.value ?? [])
    .filter((v) => v.contentUrl && v.hostPageUrl && v.width && v.height)
    .map((v) => ({
      url: v.contentUrl!,
      hostPage: v.hostPageUrl!,
      name: v.name ?? "",
      width: v.width!,
      height: v.height!,
      encodingFormat: v.encodingFormat ?? "",
    }));
}

// ─── Wikimedia Commons backend ──────────────────────────────────────────────
interface CommonsPage {
  title?: string;
  imageinfo?: Array<{
    url?: string;
    thumburl?: string;
    thumbwidth?: number;
    thumbheight?: number;
    width?: number;
    height?: number;
    mime?: string;
    descriptionurl?: string;
  }>;
}

async function callCommons(query: string, count: number): Promise<RawCandidate[]> {
  const { data } = await axios.get<{ query?: { pages?: Record<string, CommonsPage> } }>(
    config.commonsEndpoint,
    {
      params: {
        action: "query",
        format: "json",
        generator: "search",
        gsrsearch: query,
        gsrnamespace: 6, // File:
        gsrlimit: count,
        prop: "imageinfo",
        iiprop: "url|size|mime",
        iiurlwidth: config.maxWidth, // ask Commons to pre-scale a thumbnail
      },
      headers: { "User-Agent": config.userAgent, "Accept-Encoding": "gzip" },
      timeout: 20_000,
    }
  );

  const pages = data.query?.pages ?? {};
  return Object.values(pages)
    .map((p): RawCandidate | null => {
      const info = p.imageinfo?.[0];
      if (!info) return null;
      const url = info.thumburl || info.url;
      if (!url) return null;
      return {
        url,
        hostPage: info.descriptionurl || "https://commons.wikimedia.org",
        name: (p.title ?? "").replace(/^File:/i, ""),
        width: info.thumbwidth ?? info.width ?? 0,
        height: info.thumbheight ?? info.height ?? 0,
        encodingFormat: (info.mime ?? "").replace("image/", ""),
      };
    })
    .filter((c): c is RawCandidate => c !== null);
}

// ─── Bing image-search HTML scrape (no key) ─────────────────────────────────
// Parses the `m="{...}"` JSON blobs Bing embeds on each result thumbnail. These
// point at real, full-resolution editorial photos on the original host — so the
// results are moment-specific (e.g. the actual 2008 Moscow final goal), unlike
// the handful of generic photos on Wikimedia Commons.
const BROWSER_UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120 Safari/537.36";

function extFormat(url: string): string {
  const m = /\.(jpe?g|png|webp|gif|bmp|svg)(?:[?#]|$)/i.exec(url);
  return m ? m[1].toLowerCase().replace("jpg", "jpeg") : "jpeg";
}

async function callBingScrape(query: string, count: number): Promise<RawCandidate[]> {
  const { data } = await axios.get<string>("https://www.bing.com/images/search", {
    params: { q: query, form: "HDRSC2", first: 1, count },
    headers: {
      "User-Agent": BROWSER_UA,
      "Accept-Language": "en-US,en;q=0.9",
      Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
    },
    timeout: 20_000,
  });

  const out: RawCandidate[] = [];
  const seen = new Set<string>();
  for (const match of data.matchAll(/m="(\{[^"]*?\})"/g)) {
    let json: { murl?: string; purl?: string; t?: string };
    try {
      json = JSON.parse(match[1].replace(/&quot;/g, '"').replace(/&amp;/g, "&"));
    } catch {
      continue;
    }
    const url = json.murl;
    if (!url || seen.has(url)) continue;
    seen.add(url);
    out.push({
      url,
      hostPage: json.purl ?? url,
      name: json.t ?? "",
      // Bing's result blob omits dimensions; use a neutral size so scoring is
      // host/name-driven. download.ts + sharp enforce the real minimum size.
      width: 1200,
      height: 900,
      encodingFormat: extFormat(url),
    });
    if (out.length >= count) break;
  }
  return out;
}

/** Search the configured provider and return candidates sorted best-first. */
export async function searchImages(query: string): Promise<ImageCandidate[]> {
  const raw =
    config.provider === "bing"
      ? await callBing(query, config.candidates)
      : config.provider === "bingscrape"
        ? await callBingScrape(query, config.candidates)
        : await callCommons(query, config.candidates);

  const candidates: ImageCandidate[] = raw.map((c) => ({ ...c, score: scoreCandidate(c) }));
  candidates.sort((a, b) => b.score - a.score);
  return candidates;
}
