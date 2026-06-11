// ─── ENTRY SHIM ───────────────────────────────────────────────────────────────
// The original single-file tribute lived here. It has been refactored into a
// proper Vite + TypeScript project:
//
//   • src/App.tsx              — the UI (rendered via src/main.tsx → index.html)
//   • src/data/moments.ts      — the 250 moments (single source of truth)
//   • src/types/moment.ts      — shared domain & metadata types
//   • src/lib/queryBuilder.ts  — intelligent image-search query generation
//   • src/lib/imageMetadata.ts — runtime metadata loader + cache
//   • src/components/          — MomentImage (lazy/cached) + ClubBadge
//   • scripts/                 — the automatic image pipeline (Bing → sharp → webp)
//
// Run `npm install` then `npm run dev`. This file is kept only as a re-export so
// any existing import of `cr7-tribute` keeps working.
export { default } from "./src/App";
