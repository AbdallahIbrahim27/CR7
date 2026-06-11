// ─── INTELLIGENT IMAGE QUERY BUILDER ─────────────────────────────────────────
// Turns a `Moment` into a historically-accurate image search query, a broader
// fallback query, a deterministic filename, and a text-to-image fallback prompt.
//
// This is the "brain" of the image pipeline (spec requirement #3). It deliberately
// does NOT just concatenate `title + year`. Instead it reads the title, description,
// club, category and year and extracts the real-world entities that make a search
// land on the correct photograph: the competition, the venue/city, the opponent,
// the type of moment (trophy lift, bicycle kick, header, free-kick, debut...) and
// the celebration.
//
// Pure module — no Node/DOM imports — so it is shared verbatim by the React app
// and the Node scripts.

import type { Moment } from "../types/moment";

export interface BuiltQuery {
  query: string;
  fallbackQuery: string;
  filename: string;
  aiPrompt: string;
}

const PLAYER = "Cristiano Ronaldo";

/** Clubs treated as national teams (no club-kit context, played in national colours). */
const NATIONAL_TEAMS = new Set(["Portugal"]);

/**
 * Opponents that commonly appear in the dataset. Order matters only for display;
 * we keep the multi-word/diacritic variants first so they match before substrings.
 */
const OPPONENTS = [
  "Atlético Madrid",
  "Atletico Madrid",
  "Borussia Dortmund",
  "Bayern Munich",
  "Manchester United",
  "Real Madrid",
  "Barcelona",
  "Juventus",
  "Chelsea",
  "Liverpool",
  "Villarreal",
  "Wolfsburg",
  "Atalanta",
  "Newcastle",
  "Portsmouth",
  "Sevilla",
  "Ajax",
  "Málaga",
  "Malaga",
  "Argentina",
  "Germany",
  "Morocco",
  "Ghana",
  "Hungary",
  "Ireland",
  "Greece",
  "Spain",
];

/** Stadiums and host cities that pin a search to the exact event. */
const VENUES = [
  "Santiago Bernabéu",
  "Old Trafford",
  "Camp Nou",
  "San Siro",
  "Millennium Stadium",
  "Estádio da Luz",
  "Bernabéu",
  "Bernabeu",
  "Wembley",
  "Carrington",
  "Funchal",
  "Madeira",
  "Riyadh",
  "Turin",
  "Moscow",
  "Lisbon",
  "Milan",
  "Kiev",
  "Cardiff",
  "Rome",
  "Brazil",
  "Qatar",
];

/**
 * Event-type detectors. Each rule fires when one of its `match` substrings is
 * found in the lowercased title+description, and contributes ordered context
 * tokens to the query. `weight` controls ordering (lower = earlier / more
 * specific). At most a couple of rules are expected to fire per moment.
 */
interface EventRule {
  match: string[];
  tokens: (m: Moment) => string[];
  weight: number;
}

const lower = (s: string) => s.toLowerCase();

const EVENT_RULES: EventRule[] = [
  {
    // Champions League final is more specific than a generic CL mention.
    match: ["champions league final", "european cup", "la décima", "la decima", "three-peat", "three peat"],
    tokens: () => ["Champions League Final"],
    weight: 1,
  },
  {
    match: ["ballon d'or"],
    tokens: () => ["Ballon d'Or", "trophy"],
    weight: 1,
  },
  {
    match: ["bicycle kick", "overhead kick"],
    tokens: () => ["bicycle kick"],
    weight: 1,
  },
  {
    match: ["world cup"],
    tokens: (m) => ["World Cup", String(m.year)],
    weight: 2,
  },
  {
    match: ["euro 2004"],
    tokens: () => ["Euro 2004"],
    weight: 1,
  },
  { match: ["euro 2012"], tokens: () => ["Euro 2012"], weight: 1 },
  { match: ["euro 2016"], tokens: () => ["Euro 2016"], weight: 1 },
  { match: ["euro 2020"], tokens: () => ["Euro 2020"], weight: 1 },
  { match: ["euro 2024"], tokens: () => ["Euro 2024"], weight: 1 },
  {
    match: ["nations league"],
    tokens: () => ["UEFA Nations League"],
    weight: 2,
  },
  {
    match: ["champions league", "european"],
    tokens: () => ["Champions League"],
    weight: 3,
  },
  {
    match: ["fa cup"],
    tokens: () => ["FA Cup"],
    weight: 2,
  },
  {
    match: ["copa del rey"],
    tokens: () => ["Copa del Rey"],
    weight: 2,
  },
  {
    match: ["coppa italia", "supercoppa", "serie a"],
    tokens: () => ["Serie A"],
    weight: 3,
  },
  {
    match: ["el clásico", "el clasico", "clásico", "clasico"],
    tokens: () => ["El Clásico"],
    weight: 2,
  },
  {
    match: ["saudi pro league", "al nassr", "saudi"],
    tokens: () => ["Al Nassr Saudi Pro League"],
    weight: 3,
  },
  {
    match: ["return to manchester", "rejoins manchester", "returning to united", "return to united"],
    tokens: () => ["return"],
    weight: 1,
  },
  {
    match: ["transfer", "signs", "signing", "unveiling", "presentation", "unveiled"],
    tokens: (m) => [`${m.club} unveiling presentation`],
    weight: 1,
  },
  {
    match: ["statue"],
    tokens: () => ["statue"],
    weight: 1,
  },
  {
    match: ["museum"],
    tokens: () => ["CR7 museum"],
    weight: 1,
  },
  {
    match: ["retirement", "interview", "press conference"],
    tokens: () => ["press conference"],
    weight: 2,
  },
  {
    match: ["wink"],
    tokens: () => ["wink"],
    weight: 1,
  },
];

/** Visual "shot type" hints, appended near the end of the query. */
const SHOT_RULES: { match: string[]; token: string }[] = [
  { match: ["hat-trick", "hat trick"], token: "hat-trick celebration" },
  { match: ["free-kick", "free kick", "knuckleball"], token: "free kick" },
  { match: ["header", "towering"], token: "header goal" },
  { match: ["penalty"], token: "penalty" },
  { match: ["debut"], token: "debut" },
  { match: ["tears", "crying", "emotional"], token: "emotional" },
  { match: ["siu", "celebration", "celebrat"], token: "celebration" },
];

// Word-boundary "this is a trophy/win moment" detector. Tested against the TITLE
// only (not description) and with word boundaries, so it does NOT fire on the
// substring "champion" inside "Champions League".
const TROPHY_TITLE_RE =
  /\b(trophy|winner|wins?|title|medal|cup|pichichi|capocannoniere|golden (?:boot|shoe))\b/i;

const isAwardCeremony = (m: Moment): boolean => {
  const t = lower(m.title);
  return (
    m.category === "Awards" &&
    (t.includes("ballon d'or") ||
      t.includes("fifa") ||
      t.includes("the best") ||
      t.includes("player of the year") ||
      t.includes("uefa best"))
  );
};

/** Find the first dictionary entry whose value appears in `text`. */
function firstMatch(text: string, dictionary: string[]): string | null {
  const lc = lower(text);
  for (const entry of dictionary) {
    if (lc.includes(lower(entry))) return entry;
  }
  return null;
}

/** De-duplicate tokens case-insensitively while preserving order. */
function dedupe(tokens: string[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const raw of tokens) {
    const token = raw.trim();
    if (!token) continue;
    const key = lower(token);
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(token);
  }
  return out;
}

/**
 * Drop tokens that are fully contained within a longer token, e.g. remove the
 * generic "Champions League" when "Champions League Final" is present, or the
 * bare year "2016" when "Euro 2016" already carries it. The first token (player
 * name) is always kept.
 */
function removeSubsumed(tokens: string[]): string[] {
  return tokens.filter((token, i) => {
    if (i === 0) return true;
    const lcToken = lower(token);
    return !tokens.some(
      (other, j) => j !== i && lower(other).includes(lcToken) && other.length > token.length
    );
  });
}

/** kebab-case slug for filenames; strips diacritics, emoji and punctuation. */
export function slugify(input: string, maxLen = 48): string {
  const slug = input
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "") // strip combining diacritics
    .replace(/[^\p{L}\p{N}]+/gu, "-") // non-alphanumerics → hyphen (drops emoji)
    .replace(/^-+|-+$/g, "")
    .toLowerCase();
  return slug.slice(0, maxLen).replace(/-+$/g, "") || "moment";
}

const pad = (id: number) => String(id).padStart(3, "0");

/** Team context token (club name, or national team). */
function teamContext(m: Moment): string {
  if (NATIONAL_TEAMS.has(m.club)) return "Portugal";
  if (m.club === "All") return "career";
  return m.club;
}

/**
 * Build the primary intelligent query for a moment.
 * Examples (see spec):
 *   "First Ballon d'Or"            → Cristiano Ronaldo Ballon d'Or trophy 2008
 *   "Champions League Final—Moscow"→ Cristiano Ronaldo Manchester United Champions League Final Moscow header Chelsea 2008
 *   "UEFA Euro 2016 Winner"        → Cristiano Ronaldo Portugal Euro 2016 trophy celebration
 *   "Bicycle Kick vs Juventus"     → Cristiano Ronaldo Real Madrid bicycle kick Juventus 2017
 *   "Return to Manchester United"  → Cristiano Ronaldo Manchester United return Old Trafford 2021
 */
export function buildSearchQuery(m: Moment): string {
  const haystack = `${m.title} ${m.description}`;
  const tokens: string[] = [PLAYER];

  const award = isAwardCeremony(m);

  // 1. Team context — suppressed for individual award ceremonies (not in kit).
  if (!award) tokens.push(teamContext(m));

  // 2. Event-type context (sorted by specificity weight).
  const eventTokens: string[] = [];
  EVENT_RULES.slice()
    .sort((a, b) => a.weight - b.weight)
    .forEach((rule) => {
      if (rule.match.some((k) => lower(haystack).includes(k))) {
        eventTokens.push(...rule.tokens(m));
      }
    });
  tokens.push(...eventTokens);

  // 3. Venue / host city (from title or description).
  const venue = firstMatch(haystack, VENUES);
  if (venue) tokens.push(venue);

  // 4. Opponent — skip if it's the player's own club name (e.g. "Real Madrid" moments).
  const opponent = firstMatch(haystack, OPPONENTS);
  if (opponent && lower(opponent) !== lower(m.club)) tokens.push(opponent);

  // 5. Shot type / visual hint.
  for (const shot of SHOT_RULES) {
    if (shot.match.some((k) => lower(haystack).includes(k))) {
      tokens.push(shot.token);
      break; // one shot hint is enough
    }
  }

  // 6. Generic trophy hint when nothing else captured the celebration.
  const hasTrophyContext = tokens.some((t) => lower(t).includes("trophy"));
  if (!hasTrophyContext && (m.category === "Awards" || TROPHY_TITLE_RE.test(m.title))) {
    tokens.push("trophy celebration");
  }

  // 7. Year anchor (avoid duplicating if a rule already added it, e.g. World Cup).
  tokens.push(String(m.year));

  // Keep it focused: cap at 9 meaningful tokens after the player name.
  const cleaned = removeSubsumed(dedupe(tokens));
  return cleaned.slice(0, 10).join(" ");
}

/** Broader, robust query used when the primary one returns nothing usable. */
export function buildFallbackQuery(m: Moment): string {
  return dedupe([PLAYER, teamContext(m), String(m.year)]).join(" ");
}

/** Deterministic, collision-free filename, e.g. "021-first-ballon-dor.webp". */
export function buildFilename(m: Moment, ext = "webp"): string {
  return `${pad(m.id)}-${slugify(m.title)}.${ext}`;
}

/** Humanize a title into a natural phrase for the AI prompt. */
function humanizeTitle(title: string): string {
  return title
    .replace(/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}]/gu, "") // strip emoji
    .replace(/\s*[—–-]\s*/g, ", ") // dashes → comma phrases
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * A ready-to-use, photorealistic text-to-image prompt, stored in metadata and
 * used as the final fallback when no real photo can be found (spec #10).
 */
export function buildAiPrompt(m: Moment): string {
  const subject = NATIONAL_TEAMS.has(m.club)
    ? "in the Portugal national team kit"
    : m.club === "All"
      ? "in an iconic career-defining pose"
      : `in the ${m.club} kit`;
  return [
    `Photorealistic Cristiano Ronaldo ${subject},`,
    `${humanizeTitle(m.title)}, ${m.year}.`,
    "Dramatic cinematic stadium lighting, shallow depth of field, sweat and motion,",
    "ultra realistic, 8k, professional sports photography, telephoto lens.",
  ].join(" ");
}

/** Build everything for one moment in a single call. */
export function buildMomentQuery(m: Moment): BuiltQuery {
  return {
    query: buildSearchQuery(m),
    fallbackQuery: buildFallbackQuery(m),
    filename: buildFilename(m),
    aiPrompt: buildAiPrompt(m),
  };
}
