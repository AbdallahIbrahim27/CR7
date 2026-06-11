// ─── CLUB BADGE ───────────────────────────────────────────────────────────────
// Compact club "crest" chip rendered on every card (spec requirement #7).
// Uses the club's brand colour plus a short monogram so it reads instantly
// without bundling third-party crest artwork.

import { CLUB_COLORS } from "../data/moments";

const CLUB_ABBR: Record<string, string> = {
  "Sporting CP": "SCP",
  "Manchester United": "MUN",
  "Real Madrid": "RMA",
  "Juventus": "JUV",
  "Al Nassr": "NAS",
  "Portugal": "POR",
  "All": "CR7",
};

const CLUB_GLYPH: Record<string, string> = {
  "Sporting CP": "🦁",
  "Manchester United": "🔴",
  "Real Madrid": "👑",
  "Juventus": "⚫",
  "Al Nassr": "🌙",
  "Portugal": "🇵🇹",
  "All": "🐐",
};

export interface ClubBadgeProps {
  club: string;
  /** "chip" renders glyph + label; "dot" renders a small colour dot only. */
  variant?: "chip" | "dot";
}

export function ClubBadge({ club, variant = "chip" }: ClubBadgeProps) {
  const color = CLUB_COLORS[club] || "#F5C518";
  const abbr = CLUB_ABBR[club] || club.slice(0, 3).toUpperCase();
  const glyph = CLUB_GLYPH[club] || "⚽";

  if (variant === "dot") {
    return (
      <span
        title={club}
        style={{
          display: "inline-block",
          width: 10,
          height: 10,
          borderRadius: "50%",
          background: color,
          boxShadow: `0 0 8px ${color}88`,
        }}
      />
    );
  }

  return (
    <span
      title={club}
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: 6,
        background: `${color}22`,
        border: `1px solid ${color}66`,
        borderRadius: 8,
        padding: "4px 10px",
        fontSize: 10,
        fontWeight: 800,
        letterSpacing: 1,
        color,
        backdropFilter: "blur(8px)",
        textTransform: "uppercase",
      }}
    >
      <span style={{ fontSize: 12, lineHeight: 1 }}>{glyph}</span>
      {abbr}
    </span>
  );
}

export default ClubBadge;
