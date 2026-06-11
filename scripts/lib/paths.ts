// Resolve well-known project paths regardless of where the script is invoked from.
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url)); // <root>/scripts/lib

export const ROOT = resolve(here, "..", "..");
export const PUBLIC_DIR = resolve(ROOT, "public");
export const IMAGES_DIR = resolve(PUBLIC_DIR, "images");
export const METADATA_PATH = resolve(PUBLIC_DIR, "images-metadata.json");

/** Public URL (as served by Vite) for a stored image filename. */
export function publicImageUrl(filename: string): string {
  return `/images/${filename}`;
}
