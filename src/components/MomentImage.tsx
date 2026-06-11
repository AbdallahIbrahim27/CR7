// ─── MOMENT IMAGE ─────────────────────────────────────────────────────────────
// Metadata-driven hero image for a moment, with:
//   • lazy loading (native `loading="lazy"` + `decoding="async"`)            (#8)
//   • a shimmer skeleton while the image decodes, fade-in on load
//   • in-memory cache of already-loaded URLs so re-mounts skip the shimmer    (#9)
//   • graceful emoji fallback when no image exists or the request errors      (#10)
//   • hover zoom animation                                                    (#7)

import { useState } from "react";
import type { Moment } from "../types/moment";
import { resolveImage, useImageMetadata } from "../lib/imageMetadata";

// URLs that have already decoded once this session — skip the shimmer for them.
const loadedUrls = new Set<string>();

export interface MomentImageProps {
  moment: Moment;
  hovered?: boolean;
  fontSize?: number;
  emojiOpacity?: number;
  hoverScale?: number;
}

export function MomentImage({
  moment,
  hovered = false,
  fontSize = 72,
  emojiOpacity = 0.3,
  hoverScale = 1.15,
}: MomentImageProps) {
  const { byId } = useImageMetadata();
  const src = resolveImage(byId.get(moment.id));

  const [failed, setFailed] = useState(false);
  const [loaded, setLoaded] = useState(() => (src ? loadedUrls.has(src) : false));

  if (src && !failed) {
    return (
      <>
        {/* Shimmer skeleton shown until the image decodes */}
        {!loaded && (
          <div
            aria-hidden
            style={{
              position: "absolute",
              inset: 0,
              background:
                "linear-gradient(90deg, rgba(245,197,24,0.05) 25%, rgba(245,197,24,0.12) 37%, rgba(245,197,24,0.05) 63%)",
              backgroundSize: "200% 100%",
              animation: "shimmer 1.4s ease-in-out infinite",
            }}
          />
        )}
        <img
          src={src}
          alt={`${moment.year} — ${moment.title}`}
          loading="lazy"
          decoding="async"
          onLoad={() => {
            loadedUrls.add(src);
            setLoaded(true);
          }}
          onError={() => setFailed(true)}
          style={{
            position: "absolute",
            inset: 0,
            width: "100%",
            height: "100%",
            objectFit: "cover",
            display: "block",
            opacity: loaded ? 1 : 0,
            transform: hovered ? "scale(1.06)" : "scale(1)",
            transition: "transform 0.5s ease, opacity 0.5s ease",
          }}
        />
      </>
    );
  }

  // Fallback: decorative emoji.
  return (
    <div
      style={{
        fontSize,
        opacity: emojiOpacity,
        transform: hovered ? `scale(${hoverScale})` : "scale(1)",
        transition: "transform 0.4s ease",
      }}
    >
      {moment.emoji}
    </div>
  );
}

export default MomentImage;
