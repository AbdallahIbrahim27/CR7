// Download a candidate image and optimize it to webp (spec #13):
//   • convert to webp   • max width 1600px (no upscaling)   • quality 85
import axios from "axios";
import fs from "fs-extra";
import { resolve } from "node:path";
import sharp from "sharp";
import { config } from "./env.ts";
import { IMAGES_DIR } from "./paths.ts";

export interface OptimizedImage {
  filename: string;
  width: number;
  height: number;
  bytes: number;
}

const MAX_BYTES = 20 * 1024 * 1024; // skip absurdly large originals

/** Fetch raw image bytes; throws on non-image or oversized responses. */
async function fetchBytes(url: string): Promise<Buffer> {
  const res = await axios.get<ArrayBuffer>(url, {
    responseType: "arraybuffer",
    timeout: 25_000,
    maxContentLength: MAX_BYTES,
    maxRedirects: 5,
    headers: {
      // Wikimedia (Commons provider) throttles generic browser User-Agents with
      // HTTP 429 and wants a descriptive UA with contact info. General press
      // CDNs (the bingscrape provider) do the opposite — they reject non-browser
      // UAs — so pick the right UA per provider.
      "User-Agent":
        config.provider === "commons"
          ? config.userAgent
          : "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120 Safari/537.36",
      Accept: "image/avif,image/webp,image/png,image/jpeg,*/*",
    },
  });
  const contentType = String(res.headers["content-type"] ?? "");
  if (!contentType.startsWith("image/")) {
    throw new Error(`not an image (content-type: ${contentType || "unknown"})`);
  }
  return Buffer.from(res.data);
}

/**
 * Download `url` and write an optimized webp to public/images/<filename>.
 * Returns the output dimensions, or throws if the image is invalid/too small.
 */
export async function downloadAndOptimize(
  url: string,
  filename: string
): Promise<OptimizedImage> {
  const input = await fetchBytes(url);

  const pipeline = sharp(input, { failOn: "error" }).rotate(); // honour EXIF orientation
  const meta = await pipeline.metadata();

  // Reject tiny images that slipped through scoring (thumbnails / icons).
  if ((meta.width ?? 0) < 400 || (meta.height ?? 0) < 300) {
    throw new Error(`image too small (${meta.width}x${meta.height})`);
  }

  const output = await pipeline
    .resize({
      width: config.maxWidth,
      withoutEnlargement: true, // never upscale beyond the source
    })
    .webp({ quality: config.webpQuality, effort: 4 })
    .toBuffer({ resolveWithObject: true });

  await fs.ensureDir(IMAGES_DIR);
  const outPath = resolve(IMAGES_DIR, filename);
  await fs.writeFile(outPath, output.data);

  return {
    filename,
    width: output.info.width,
    height: output.info.height,
    bytes: output.data.length,
  };
}
