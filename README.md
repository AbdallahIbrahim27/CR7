# CR7 — The 250 Greatest Moments

A museum-quality, interactive Cristiano Ronaldo career timeline (2002–2026) with an
**automatic image pipeline** that finds a historically-accurate photo for every one
of the 250 moments, optimizes it to webp, and links it to the correct card.

```
┌──────────────┐   queries    ┌───────────────┐   webp     ┌──────────────────────┐
│ moments.ts   │ ───────────▶ │  Bing Image   │ ─────────▶ │ public/images/*.webp │
│ (250 events) │  queryBuilder│  Search + sharp│            │ images-metadata.json │
└──────────────┘              └───────────────┘            └──────────┬───────────┘
                                                                       │ fetch + cache
                                                              ┌────────▼─────────┐
                                                              │  React timeline  │
                                                              └──────────────────┘
```

## Quick start

```bash
npm install
cp .env.example .env        # then add your BING_SEARCH_KEY (Windows: copy .env.example .env)

npm run images:fetch        # download + optimize all 250 images (needs the key)
npm run dev                  # open the timeline at http://localhost:5173
```

> No API key yet? You can still run the app. `npm run dev` automatically runs
> `images:queries`, which generates every search query and AI fallback prompt
> (no network needed). Cards without a downloaded photo gracefully show the
> moment's emoji.

## Project layout

| Path | Purpose |
| --- | --- |
| `src/data/moments.ts` | The 250 moments — **single source of truth** for app + pipeline. |
| `src/types/moment.ts` | Shared `Moment` and `MomentImageMeta` types (the JSON contract). |
| `src/lib/queryBuilder.ts` | **The brain** — turns a moment into an intelligent search query, fallback query, filename and AI prompt. |
| `src/lib/imageMetadata.ts` | App-side loader for `images-metadata.json` with a shared in-memory cache. |
| `src/components/MomentImage.tsx` | Lazy-loaded, cached hero image with shimmer + emoji fallback. |
| `src/components/ClubBadge.tsx` | The per-card club badge. |
| `src/App.tsx` | The full tribute UI (hero, stats, timeline, trophy room, records, map). |
| `scripts/fetch-images.ts` | Full pipeline: search → download → optimize → metadata. |
| `scripts/regenerate-missing-images.ts` | Re-runs **only** moments still missing a photo. |
| `scripts/generate-queries.ts` | Generates queries + AI prompts with no API key. |
| `scripts/lib/*` | Search client, downloader/optimizer, progress bar, metadata store. |
| `public/images-metadata.json` | Generated. The link between moments and images. |
| `public/images/` | Generated. Optimized `webp` artwork. |

## npm scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Generates queries, then starts Vite. |
| `npm run build` | Generates queries, then builds for production. |
| `npm run images:queries` | Build `images-metadata.json` queries + AI prompts (no key). |
| `npm run images:fetch` | Fetch every moment without a photo. Add `-- --force` to re-fetch all. |
| `npm run images:missing` | Fetch **only** the moments still missing a photo. |
| `npm run typecheck` | Type-check the typed modules and scripts. |

## How the intelligent query is built (spec #3)

`queryBuilder.ts` never just concatenates `title + year`. It reads the title,
description, club, category and year and extracts the real-world entities that
land a search on the correct photograph:

| Moment | Generated query |
| --- | --- |
| First Ballon d'Or (2008) | `Cristiano Ronaldo Ballon d'Or trophy 2008` |
| Champions League Final — Moscow | `Cristiano Ronaldo Manchester United Champions League Final Moscow Chelsea header goal 2008` |
| UEFA Euro 2016 Winner | `Cristiano Ronaldo Portugal Euro 2016 … trophy celebration 2016` |
| Bicycle Kick vs Juventus (2017) | `Cristiano Ronaldo Real Madrid bicycle kick … Juventus 2017` |
| Return to Manchester United (2021) | `Cristiano Ronaldo Manchester United return Old Trafford 2021` |

Detected dimensions: competition (Champions League final, World Cup, Euro N,
Nations League, El Clásico…), venue/host city, opponent, shot type (bicycle kick,
hat-trick, free-kick, header, penalty, debut), celebration/emotion, and a trophy
hint for award/title moments. Award ceremonies (Ballon d'Or, FIFA The Best) drop
the club context since they aren't played in kit.

## Image selection rules (spec #5)

`scripts/lib/searchProvider.ts` scores every candidate:

- **Prefer**: editorial sports hosts (Getty, AP, Reuters, UEFA, FIFA, club sites,
  ESPN, Sky, Marca…), JPEG/PNG photos, large landscape images, captions mentioning
  Ronaldo.
- **Avoid**: logos, memes, collages, montages, wallpapers, stickers, vectors,
  clipart, screenshots, "PNG/transparent", shop listings, fan edits — and known
  bad hosts (Pinterest, eBay, AliExpress, DeviantArt, Tenor/Giphy…).

Downloaded images are optimized with **sharp**: converted to **webp**, capped at
**1600px** wide (never upscaled), at **quality 85** (spec #13).

## Missing images → AI fallback (spec #10)

If no acceptable photo is found, the moment's entry keeps `image: null` and a
ready-to-use text-to-image prompt in `aiPrompt`, e.g.:

```
Photorealistic Cristiano Ronaldo in the Manchester United kit, First Ballon d'Or, 2008.
Dramatic cinematic stadium lighting, shallow depth of field, sweat and motion,
ultra realistic, 8k, professional sports photography, telephoto lens.
```

Generate the image with any text-to-image model, drop the `webp` into
`public/images/` with the moment's filename, and set `status: "ok"` + `image` in
the metadata (or just rerun `npm run images:missing` to try the search again).

## `images-metadata.json` shape (spec #6)

```jsonc
{
  "id": 21,
  "title": "First Ballon d'Or",
  "year": 2008,
  "club": "Manchester United",
  "category": "Awards",
  "query": "Cristiano Ronaldo Ballon d'Or trophy 2008",
  "fallbackQuery": "Cristiano Ronaldo Manchester United 2008",
  "image": "/images/021-first-ballon-dor.webp",
  "source": "https://www.gettyimages.com/...",
  "width": 1600,
  "height": 1067,
  "status": "ok",
  "aiPrompt": "Photorealistic Cristiano Ronaldo ...",
  "updatedAt": "2026-06-11T12:00:00.000Z"
}
```

## Performance & caching (spec #8, #9)

- Images use native `loading="lazy"` + `decoding="async"`, with a shimmer skeleton
  that fades to the photo on decode.
- `images-metadata.json` is fetched **once** and shared across all cards via a
  module-level cache; decoded image URLs are remembered so re-mounted cards skip
  the shimmer. The metadata fetch uses `force-cache`.
- The pipeline itself is cached/resumable: already-fetched moments are skipped,
  and metadata is written after every item.

## A note on the Bing Search API

Microsoft has announced the **retirement of the Bing Search APIs**. The pipeline
is written against the documented Bing Image Search v7 contract, but the search
layer (`scripts/lib/searchProvider.ts`) is deliberately small and provider-agnostic:
point `BING_SEARCH_ENDPOINT` at any compatible endpoint, or replace the `callBing`
function with another backend (e.g. SerpAPI, Google Programmable Search) that
returns a list of `{ contentUrl, hostPageUrl, name, width, height }`. The scoring,
downloading, optimization and metadata layers are unchanged.

## Licensing reminder

Only use images you have the right to use. Downloaded press/agency photos are
suitable for local development and evaluation; for a public deployment, ensure you
have the appropriate licenses or substitute properly-licensed / AI-generated art.
