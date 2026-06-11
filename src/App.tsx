// @ts-nocheck
// NOTE: This is the original tribute UI, migrated as-is from the standalone
// `cr7-tribute.tsx`. It is written in untyped JS-in-JSX style; `@ts-nocheck`
// keeps it building while the freshly-authored modules under src/lib, src/data,
// src/types and src/components are fully typed and pass `npm run typecheck`.
// Gradually type the components below to remove this directive.
import { useState, useEffect, useRef, useMemo, useCallback } from "react";
import { MOMENTS, CATEGORIES, CLUB_COLORS, STATS } from "./data/moments";
import { MomentImage } from "./components/MomentImage";
import { ClubBadge } from "./components/ClubBadge";

function useCountUp(target, duration = 2000, active = false) {
  const [count, setCount] = useState(0);
  useEffect(() => {
    if (!active) return;
    let start = null;
    const step = (ts) => {
      if (!start) start = ts;
      const progress = Math.min((ts - start) / duration, 1);
      const ease = 1 - Math.pow(1 - progress, 3);
      setCount(Math.floor(ease * target));
      if (progress < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }, [target, duration, active]);
  return count;
}

function useInView(threshold = 0.2) {
  const ref = useRef(null);
  const [inView, setInView] = useState(false);
  useEffect(() => {
    const obs = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) { setInView(true); obs.disconnect(); }
    }, { threshold });
    if (ref.current) obs.observe(ref.current);
    return () => obs.disconnect();
  }, [threshold]);
  return [ref, inView];
}

function useDebounce(value, delay) {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(t);
  }, [value, delay]);
  return debounced;
}

// ─── PARTICLES ───────────────────────────────────────────────────────────────
function Particles() {
  const canvasRef = useRef(null);
  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    const particles = Array.from({ length: 80 }, () => ({
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height,
      vx: (Math.random() - 0.5) * 0.3,
      vy: (Math.random() - 0.5) * 0.3,
      r: Math.random() * 1.5 + 0.5,
      alpha: Math.random() * 0.6 + 0.2,
    }));
    let raf;
    const animate = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      particles.forEach(p => {
        p.x += p.vx; p.y += p.vy;
        if (p.x < 0) p.x = canvas.width;
        if (p.x > canvas.width) p.x = 0;
        if (p.y < 0) p.y = canvas.height;
        if (p.y > canvas.height) p.y = 0;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(245,197,24,${p.alpha})`;
        ctx.fill();
      });
      raf = requestAnimationFrame(animate);
    };
    animate();
    const onResize = () => { canvas.width = window.innerWidth; canvas.height = window.innerHeight; };
    window.addEventListener("resize", onResize);
    return () => { cancelAnimationFrame(raf); window.removeEventListener("resize", onResize); };
  }, []);
  return <canvas ref={canvasRef} style={{ position: "absolute", inset: 0, pointerEvents: "none" }} />;
}

// ─── HERO ─────────────────────────────────────────────────────────────────────
function Hero({ onExplore }) {
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const s = () => setScrolled(window.scrollY > 10);
    window.addEventListener("scroll", s);
    return () => window.removeEventListener("scroll", s);
  }, []);

  return (
    <section style={{
      position: "relative", height: "100vh", display: "flex", alignItems: "center", justifyContent: "center",
      overflow: "hidden", background: "#0A0A0A",
    }}>
      {/* Cinematic background grid */}
      <div style={{
        position: "absolute", inset: 0,
        backgroundImage: `
          radial-gradient(ellipse at 20% 50%, rgba(245,197,24,0.08) 0%, transparent 60%),
          radial-gradient(ellipse at 80% 20%, rgba(255,215,0,0.05) 0%, transparent 50%),
          linear-gradient(180deg, #0A0A0A 0%, #111111 50%, #0A0A0A 100%)
        `,
      }} />
      {/* Stadium light rays */}
      <div style={{
        position: "absolute", inset: 0, overflow: "hidden",
        background: "radial-gradient(ellipse at 50% 0%, rgba(245,197,24,0.12) 0%, transparent 70%)",
      }} />
      <Particles />

      {/* Animated jersey number */}
      <div style={{
        position: "absolute", right: "-2%", top: "50%", transform: "translateY(-50%)",
        fontSize: "clamp(200px, 40vw, 520px)", fontWeight: 900, color: "transparent",
        WebkitTextStroke: "1px rgba(245,197,24,0.07)",
        fontFamily: "Georgia, serif", lineHeight: 1, userSelect: "none",
        letterSpacing: "-0.05em",
      }}>7</div>

      <div style={{ position: "relative", zIndex: 2, textAlign: "center", padding: "0 24px" }}>
        {/* Eyebrow */}
        <div style={{
          display: "inline-flex", alignItems: "center", gap: "10px",
          background: "rgba(245,197,24,0.1)", border: "1px solid rgba(245,197,24,0.3)",
          borderRadius: "100px", padding: "6px 20px", marginBottom: "32px",
          backdropFilter: "blur(8px)",
        }}>
          <span style={{ width: 6, height: 6, borderRadius: "50%", background: "#F5C518", display: "block", animation: "pulse 2s infinite" }} />
          <span style={{ color: "#F5C518", fontSize: "11px", fontWeight: 700, letterSpacing: "3px", textTransform: "uppercase" }}>
            2002 — 2026 · The Complete Story
          </span>
        </div>

        <h1 style={{
          margin: 0, lineHeight: 0.9,
          fontFamily: "'Georgia', 'Times New Roman', serif",
        }}>
          <span style={{
            display: "block", fontSize: "clamp(18px, 3vw, 28px)", fontWeight: 400,
            color: "rgba(255,255,255,0.5)", letterSpacing: "8px", textTransform: "uppercase",
            marginBottom: "12px", fontStyle: "italic",
          }}>Cristiano</span>
          <span style={{
            display: "block", fontSize: "clamp(64px, 14vw, 180px)", fontWeight: 900,
            background: "linear-gradient(135deg, #FFFFFF 0%, #F5C518 40%, #FFD700 70%, #FFFFFF 100%)",
            WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent",
            letterSpacing: "-0.04em",
          }}>RONALDO</span>
        </h1>

        <div style={{ margin: "24px 0 16px", display: "flex", alignItems: "center", justifyContent: "center", gap: "16px" }}>
          <div style={{ height: 1, width: 60, background: "linear-gradient(90deg, transparent, #F5C518)" }} />
          <span style={{ color: "#F5C518", fontSize: "clamp(12px, 2vw, 16px)", fontWeight: 700, letterSpacing: "4px", textTransform: "uppercase" }}>
            The 250 Greatest Moments
          </span>
          <div style={{ height: 1, width: 60, background: "linear-gradient(90deg, #F5C518, transparent)" }} />
        </div>

        <p style={{
          color: "rgba(255,255,255,0.55)", fontSize: "clamp(14px, 1.8vw, 18px)",
          maxWidth: 520, margin: "0 auto 48px", fontStyle: "italic", lineHeight: 1.7,
        }}>
          From the streets of Madeira to football immortality — the definitive record of the most decorated career in the history of the beautiful game.
        </p>

        <button onClick={onExplore} style={{
          background: "linear-gradient(135deg, #F5C518, #FFD700)",
          color: "#0A0A0A", border: "none", borderRadius: "50px",
          padding: "18px 48px", fontSize: "15px", fontWeight: 800,
          letterSpacing: "2px", textTransform: "uppercase", cursor: "pointer",
          boxShadow: "0 0 40px rgba(245,197,24,0.4), 0 8px 32px rgba(0,0,0,0.5)",
          transition: "all 0.3s ease", position: "relative", overflow: "hidden",
        }}
          onMouseEnter={e => { e.target.style.transform = "translateY(-3px) scale(1.02)"; e.target.style.boxShadow = "0 0 60px rgba(245,197,24,0.6), 0 16px 48px rgba(0,0,0,0.5)"; }}
          onMouseLeave={e => { e.target.style.transform = "translateY(0) scale(1)"; e.target.style.boxShadow = "0 0 40px rgba(245,197,24,0.4), 0 8px 32px rgba(0,0,0,0.5)"; }}
        >
          ⚽ Explore the Journey
        </button>

        {/* Scroll indicator */}
        <div style={{ marginTop: 56, display: "flex", flexDirection: "column", alignItems: "center", gap: 8, opacity: scrolled ? 0 : 1, transition: "opacity 0.3s" }}>
          <span style={{ color: "rgba(255,255,255,0.3)", fontSize: 11, letterSpacing: 3, textTransform: "uppercase" }}>Scroll</span>
          <div style={{ width: 1, height: 32, background: "linear-gradient(180deg, #F5C518, transparent)", animation: "scrollPulse 2s infinite" }} />
        </div>
      </div>

      <style>{`
        @keyframes pulse { 0%,100%{opacity:1;transform:scale(1)} 50%{opacity:0.5;transform:scale(1.4)} }
        @keyframes scrollPulse { 0%,100%{opacity:0.3;transform:scaleY(1)} 50%{opacity:1;transform:scaleY(1.2)} }
        @keyframes fadeSlideUp { from{opacity:0;transform:translateY(30px)} to{opacity:1;transform:translateY(0)} }
        @keyframes shimmer { 0%{background-position:-200% 0} 100%{background-position:200% 0} }
        @keyframes float { 0%,100%{transform:translateY(0)} 50%{transform:translateY(-8px)} }
        @keyframes glow { 0%,100%{box-shadow:0 0 20px rgba(245,197,24,0.3)} 50%{box-shadow:0 0 40px rgba(245,197,24,0.6)} }
        @keyframes spin { from{transform:rotate(0deg)} to{transform:rotate(360deg)} }
      `}</style>
    </section>
  );
}

// ─── STAT CARD ────────────────────────────────────────────────────────────────
function StatCard({ stat, active }) {
  const count = useCountUp(stat.value, 2200, active);
  return (
    <div style={{
      background: "linear-gradient(135deg, rgba(245,197,24,0.08) 0%, rgba(255,215,0,0.04) 100%)",
      border: "1px solid rgba(245,197,24,0.2)", borderRadius: 16, padding: "28px 20px",
      textAlign: "center", transition: "all 0.3s ease", cursor: "default",
      backdropFilter: "blur(8px)",
    }}
      onMouseEnter={e => { e.currentTarget.style.border = "1px solid rgba(245,197,24,0.5)"; e.currentTarget.style.transform = "translateY(-4px)"; e.currentTarget.style.boxShadow = "0 12px 40px rgba(245,197,24,0.15)"; }}
      onMouseLeave={e => { e.currentTarget.style.border = "1px solid rgba(245,197,24,0.2)"; e.currentTarget.style.transform = "translateY(0)"; e.currentTarget.style.boxShadow = "none"; }}
    >
      <div style={{
        fontSize: "clamp(32px, 5vw, 56px)", fontWeight: 900,
        background: "linear-gradient(135deg, #F5C518, #FFD700)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent",
        lineHeight: 1, marginBottom: 8, fontFamily: "Georgia, serif",
      }}>
        {count.toLocaleString()}{stat.suffix}
      </div>
      <div style={{ color: "rgba(255,255,255,0.6)", fontSize: 12, letterSpacing: 2, textTransform: "uppercase", fontWeight: 600 }}>
        {stat.label}
      </div>
    </div>
  );
}

// ─── STATS SECTION ────────────────────────────────────────────────────────────
function StatsSection() {
  const [ref, inView] = useInView(0.1);
  return (
    <section ref={ref} style={{ background: "#111111", padding: "80px 24px", borderTop: "1px solid rgba(245,197,24,0.1)", borderBottom: "1px solid rgba(245,197,24,0.1)" }}>
      <div style={{ maxWidth: 1100, margin: "0 auto" }}>
        <div style={{ textAlign: "center", marginBottom: 56 }}>
          <div style={{ color: "#F5C518", fontSize: 11, letterSpacing: 4, textTransform: "uppercase", fontWeight: 700, marginBottom: 12 }}>By The Numbers</div>
          <h2 style={{ color: "#FFFFFF", fontSize: "clamp(28px, 4vw, 48px)", fontWeight: 900, margin: 0, fontFamily: "Georgia, serif" }}>
            Career Statistics
          </h2>
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))", gap: 16 }}>
          {STATS.map(s => <StatCard key={s.label} stat={s} active={inView} />)}
        </div>
      </div>
    </section>
  );
}

// ─── MOMENT CARD ──────────────────────────────────────────────────────────────
function MomentCard({ moment, onClick, index }) {
  const [ref, inView] = useInView(0.1);
  const [hovered, setHovered] = useState(false);
  const clubColor = CLUB_COLORS[moment.club] || "#F5C518";

  return (
    <div ref={ref} onClick={() => onClick(moment)}
      style={{
        opacity: inView ? 1 : 0, transform: inView ? "translateY(0)" : "translateY(40px)",
        transition: `opacity 0.6s ease ${(index % 3) * 0.1}s, transform 0.6s ease ${(index % 3) * 0.1}s`,
        cursor: "pointer",
      }}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      <div style={{
        background: hovered
          ? "linear-gradient(135deg, rgba(245,197,24,0.12) 0%, rgba(30,30,30,0.95) 100%)"
          : "linear-gradient(135deg, rgba(20,20,20,0.95) 0%, rgba(15,15,15,0.95) 100%)",
        border: hovered ? "1px solid rgba(245,197,24,0.4)" : "1px solid rgba(255,255,255,0.06)",
        borderRadius: 20, overflow: "hidden",
        transform: hovered ? "translateY(-6px) scale(1.01)" : "translateY(0) scale(1)",
        transition: "all 0.35s cubic-bezier(0.34, 1.56, 0.64, 1)",
        boxShadow: hovered ? "0 20px 60px rgba(0,0,0,0.5), 0 0 0 1px rgba(245,197,24,0.1)" : "0 4px 20px rgba(0,0,0,0.3)",
      }}>
        {/* Image placeholder area */}
        <div style={{
          height: 180, background: `linear-gradient(135deg, ${clubColor}22, #0A0A0A)`,
          position: "relative", overflow: "hidden", display: "flex", alignItems: "center", justifyContent: "center",
        }}>
          <MomentImage moment={moment} hovered={hovered} fontSize={72} emojiOpacity={0.3} />

          {/* Year badge */}
          <div style={{
            position: "absolute", top: 12, left: 12,
            background: "rgba(0,0,0,0.7)", backdropFilter: "blur(8px)",
            border: "1px solid rgba(245,197,24,0.3)", borderRadius: 8,
            padding: "4px 12px", color: "#F5C518", fontSize: 13, fontWeight: 800,
          }}>{moment.year}</div>

          {/* Category badge */}
          <div style={{
            position: "absolute", top: 12, right: 12,
            background: `${clubColor}22`, backdropFilter: "blur(8px)",
            border: `1px solid ${clubColor}44`, borderRadius: 8,
            padding: "4px 10px", color: clubColor, fontSize: 10, fontWeight: 700,
            letterSpacing: 1, textTransform: "uppercase",
          }}>{moment.category}</div>

          {/* Bottom gradient */}
          <div style={{ position: "absolute", bottom: 0, left: 0, right: 0, height: "60%", background: "linear-gradient(180deg, transparent, rgba(0,0,0,0.8))" }} />
        </div>

        <div style={{ padding: "20px 20px 24px" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 10 }}>
            <ClubBadge club={moment.club} />
            <span style={{ color: "rgba(255,255,255,0.4)", fontSize: 11, fontWeight: 600, letterSpacing: 1, textTransform: "uppercase" }}>
              #{moment.id} · {moment.club}
            </span>
          </div>
          <h3 style={{
            color: "#FFFFFF", fontSize: "clamp(14px, 1.5vw, 17px)", fontWeight: 800,
            margin: "0 0 10px", lineHeight: 1.3,
            fontFamily: "Georgia, serif",
          }}>{moment.title}</h3>
          <p style={{
            color: "rgba(255,255,255,0.5)", fontSize: 13, lineHeight: 1.6, margin: 0,
            display: "-webkit-box", WebkitLineClamp: 3, WebkitBoxOrient: "vertical", overflow: "hidden",
          }}>{moment.description}</p>

          <div style={{ marginTop: 16, display: "flex", alignItems: "center", gap: 6 }}>
            <span style={{ color: "#F5C518", fontSize: 12, fontWeight: 700, letterSpacing: 0.5 }}>View Moment</span>
            <span style={{ color: "#F5C518", fontSize: 14, transform: hovered ? "translateX(4px)" : "translateX(0)", transition: "transform 0.3s ease" }}>→</span>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── MODAL ────────────────────────────────────────────────────────────────────
function Modal({ moment, onClose }) {
  const clubColor = CLUB_COLORS[moment?.club] || "#F5C518";
  useEffect(() => {
    const handler = (e) => { if (e.key === "Escape") onClose(); };
    document.addEventListener("keydown", handler);
    document.body.style.overflow = "hidden";
    return () => { document.removeEventListener("keydown", handler); document.body.style.overflow = ""; };
  }, [onClose]);

  if (!moment) return null;
  return (
    <div onClick={onClose} style={{
      position: "fixed", inset: 0, zIndex: 1000,
      background: "rgba(0,0,0,0.92)", backdropFilter: "blur(20px)",
      display: "flex", alignItems: "center", justifyContent: "center",
      padding: 24, animation: "fadeSlideUp 0.3s ease",
    }}>
      <div onClick={e => e.stopPropagation()} style={{
        background: "linear-gradient(135deg, #1E1E1E 0%, #111111 100%)",
        border: "1px solid rgba(245,197,24,0.2)", borderRadius: 28,
        maxWidth: 680, width: "100%", maxHeight: "90vh", overflow: "auto",
        boxShadow: "0 40px 100px rgba(0,0,0,0.8), 0 0 0 1px rgba(245,197,24,0.05)",
        animation: "fadeSlideUp 0.35s cubic-bezier(0.34, 1.56, 0.64, 1)",
      }}>
        {/* Hero area */}
        <div style={{
          height: 280, background: `linear-gradient(135deg, ${clubColor}33, #0A0A0A 80%)`,
          position: "relative", display: "flex", alignItems: "center", justifyContent: "center",
          borderRadius: "28px 28px 0 0", overflow: "hidden",
        }}>
          <MomentImage moment={moment} fontSize={120} emojiOpacity={0.4} />
          <div style={{ position: "absolute", bottom: 0, left: 0, right: 0, height: "50%", background: "linear-gradient(180deg, transparent, #1E1E1E)" }} />

          {/* Close */}
          <button onClick={onClose} style={{
            position: "absolute", top: 16, right: 16,
            background: "rgba(0,0,0,0.6)", border: "1px solid rgba(255,255,255,0.1)",
            color: "#fff", borderRadius: "50%", width: 40, height: 40, cursor: "pointer",
            fontSize: 18, display: "flex", alignItems: "center", justifyContent: "center",
            transition: "all 0.2s",
          }}
            onMouseEnter={e => { e.target.style.background = "rgba(245,197,24,0.2)"; }}
            onMouseLeave={e => { e.target.style.background = "rgba(0,0,0,0.6)"; }}
          >✕</button>

          {/* Badges */}
          <div style={{ position: "absolute", top: 16, left: 16, display: "flex", gap: 8 }}>
            <div style={{ background: "rgba(0,0,0,0.7)", border: "1px solid rgba(245,197,24,0.4)", borderRadius: 8, padding: "6px 14px", color: "#F5C518", fontSize: 14, fontWeight: 800 }}>
              {moment.year}
            </div>
            <div style={{ background: `${clubColor}33`, border: `1px solid ${clubColor}55`, borderRadius: 8, padding: "6px 14px", color: clubColor, fontSize: 11, fontWeight: 700, letterSpacing: 1, textTransform: "uppercase" }}>
              {moment.category}
            </div>
          </div>
        </div>

        {/* Content */}
        <div style={{ padding: "32px 36px 40px" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 16 }}>
            <div style={{ width: 4, height: 20, background: clubColor, borderRadius: 2 }} />
            <span style={{ color: "rgba(255,255,255,0.4)", fontSize: 12, fontWeight: 600, letterSpacing: 2, textTransform: "uppercase" }}>
              Moment #{moment.id} · {moment.club}
            </span>
          </div>

          <h2 style={{
            color: "#FFFFFF", fontSize: "clamp(22px, 3vw, 32px)", fontWeight: 900,
            margin: "0 0 24px", lineHeight: 1.2, fontFamily: "Georgia, serif",
          }}>{moment.title}</h2>

          <p style={{ color: "rgba(255,255,255,0.75)", fontSize: 16, lineHeight: 1.8, margin: "0 0 32px" }}>
            {moment.description}
          </p>

          {/* Meta row */}
          <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
            {[
              { label: "Year", value: moment.year },
              { label: "Club", value: moment.club },
              { label: "Category", value: moment.category },
            ].map(m => (
              <div key={m.label} style={{
                background: "rgba(245,197,24,0.07)", border: "1px solid rgba(245,197,24,0.15)",
                borderRadius: 10, padding: "10px 18px", flex: "1 1 auto", minWidth: 120,
              }}>
                <div style={{ color: "rgba(255,255,255,0.35)", fontSize: 10, letterSpacing: 2, textTransform: "uppercase", marginBottom: 4 }}>{m.label}</div>
                <div style={{ color: "#FFFFFF", fontSize: 15, fontWeight: 700 }}>{m.value}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── FILTER BAR ───────────────────────────────────────────────────────────────
function FilterBar({ active, onChange }) {
  return (
    <div style={{
      display: "flex", flexWrap: "wrap", gap: 8, justifyContent: "center",
      padding: "24px 16px 0",
    }}>
      {CATEGORIES.map(cat => {
        const isActive = active === cat;
        return (
          <button key={cat} onClick={() => onChange(cat)} style={{
            background: isActive ? "linear-gradient(135deg, #F5C518, #FFD700)" : "rgba(255,255,255,0.05)",
            color: isActive ? "#0A0A0A" : "rgba(255,255,255,0.6)",
            border: isActive ? "1px solid #F5C518" : "1px solid rgba(255,255,255,0.08)",
            borderRadius: "100px", padding: "8px 18px", fontSize: 12, fontWeight: 700,
            letterSpacing: 1, textTransform: "uppercase", cursor: "pointer",
            transition: "all 0.25s ease",
            boxShadow: isActive ? "0 4px 20px rgba(245,197,24,0.3)" : "none",
          }}
            onMouseEnter={e => { if (!isActive) { e.target.style.background = "rgba(245,197,24,0.1)"; e.target.style.color = "#F5C518"; e.target.style.borderColor = "rgba(245,197,24,0.3)"; } }}
            onMouseLeave={e => { if (!isActive) { e.target.style.background = "rgba(255,255,255,0.05)"; e.target.style.color = "rgba(255,255,255,0.6)"; e.target.style.borderColor = "rgba(255,255,255,0.08)"; } }}
          >{cat}</button>
        );
      })}
    </div>
  );
}

// ─── TIMELINE SECTION ─────────────────────────────────────────────────────────
function TimelineSection() {
  const [activeCategory, setActiveCategory] = useState("All");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedMoment, setSelectedMoment] = useState(null);
  const debouncedSearch = useDebounce(searchQuery, 300);
  const [visibleCount, setVisibleCount] = useState(30);
  const sectionRef = useRef(null);

  const filtered = useMemo(() => {
    let m = MOMENTS;
    if (activeCategory !== "All") {
      m = m.filter(x => x.category === activeCategory || x.club === activeCategory);
    }
    if (debouncedSearch) {
      const q = debouncedSearch.toLowerCase();
      m = m.filter(x =>
        x.title.toLowerCase().includes(q) ||
        x.description.toLowerCase().includes(q) ||
        x.year.toString().includes(q) ||
        x.club.toLowerCase().includes(q) ||
        x.category.toLowerCase().includes(q)
      );
    }
    return m;
  }, [activeCategory, debouncedSearch]);

  const yearGroups = useMemo(() => {
    const groups = {};
    filtered.slice(0, visibleCount).forEach(m => {
      if (!groups[m.year]) groups[m.year] = [];
      groups[m.year].push(m);
    });
    return Object.entries(groups).sort(([a], [b]) => Number(a) - Number(b));
  }, [filtered, visibleCount]);

  return (
    <section ref={sectionRef} id="timeline" style={{ background: "#0A0A0A", minHeight: "100vh", paddingBottom: 80 }}>
      {/* Section header */}
      <div style={{
        textAlign: "center", padding: "80px 24px 40px",
        borderBottom: "1px solid rgba(245,197,24,0.08)",
      }}>
        <div style={{ color: "#F5C518", fontSize: 11, letterSpacing: 4, textTransform: "uppercase", fontWeight: 700, marginBottom: 12 }}>
          Chronological Record
        </div>
        <h2 style={{
          color: "#FFFFFF", fontSize: "clamp(32px, 5vw, 64px)", fontWeight: 900,
          margin: "0 0 16px", fontFamily: "Georgia, serif",
          background: "linear-gradient(135deg, #FFFFFF 30%, #F5C518 100%)",
          WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent",
        }}>250 Greatest Moments</h2>
        <p style={{ color: "rgba(255,255,255,0.4)", fontSize: 16, margin: 0, maxWidth: 480, marginLeft: "auto", marginRight: "auto" }}>
          Every defining chapter of the most extraordinary career in football history
        </p>

        {/* Search */}
        <div style={{ maxWidth: 400, margin: "32px auto 0", position: "relative" }}>
          <span style={{ position: "absolute", left: 16, top: "50%", transform: "translateY(-50%)", color: "rgba(255,255,255,0.3)", fontSize: 16 }}>🔍</span>
          <input
            type="text" value={searchQuery}
            onChange={e => { setSearchQuery(e.target.value); setVisibleCount(30); }}
            placeholder="Search moments, years, clubs..."
            style={{
              width: "100%", padding: "14px 16px 14px 46px",
              background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.1)",
              borderRadius: "100px", color: "#FFFFFF", fontSize: 14, outline: "none",
              transition: "all 0.3s", boxSizing: "border-box",
            }}
            onFocus={e => { e.target.style.border = "1px solid rgba(245,197,24,0.4)"; e.target.style.background = "rgba(245,197,24,0.05)"; }}
            onBlur={e => { e.target.style.border = "1px solid rgba(255,255,255,0.1)"; e.target.style.background = "rgba(255,255,255,0.05)"; }}
          />
        </div>
      </div>

      <FilterBar active={activeCategory} onChange={(cat) => { setActiveCategory(cat); setVisibleCount(30); }} />

      {/* Results count */}
      <div style={{ textAlign: "center", padding: "24px 0 8px" }}>
        <span style={{ color: "rgba(255,255,255,0.3)", fontSize: 13 }}>
          Showing <span style={{ color: "#F5C518", fontWeight: 700 }}>{Math.min(visibleCount, filtered.length)}</span> of <span style={{ color: "#F5C518", fontWeight: 700 }}>{filtered.length}</span> moments
        </span>
      </div>

      {/* Timeline */}
      <div style={{ maxWidth: 1200, margin: "0 auto", padding: "0 24px" }}>
        {yearGroups.map(([year, moments]) => (
          <div key={year} style={{ marginBottom: 56 }}>
            {/* Year header */}
            <div style={{
              display: "flex", alignItems: "center", gap: 20, marginBottom: 28,
              position: "sticky", top: 0, zIndex: 10, padding: "16px 0",
              background: "linear-gradient(180deg, #0A0A0A 60%, transparent)",
            }}>
              <div style={{
                background: "linear-gradient(135deg, #F5C518, #FFD700)",
                color: "#0A0A0A", fontWeight: 900, fontSize: "clamp(18px, 2.5vw, 28px)",
                padding: "8px 24px", borderRadius: 10, fontFamily: "Georgia, serif",
                boxShadow: "0 4px 20px rgba(245,197,24,0.3)",
                flexShrink: 0,
              }}>{year}</div>
              <div style={{ flex: 1, height: 1, background: "linear-gradient(90deg, rgba(245,197,24,0.3), transparent)" }} />
              <span style={{ color: "rgba(255,255,255,0.2)", fontSize: 12, fontWeight: 600, flexShrink: 0 }}>
                {moments.length} moment{moments.length !== 1 ? "s" : ""}
              </span>
            </div>

            <div style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fill, minmax(min(100%, 320px), 1fr))",
              gap: 20,
            }}>
              {moments.map((m, i) => (
                <MomentCard key={m.id} moment={m} onClick={setSelectedMoment} index={i} />
              ))}
            </div>
          </div>
        ))}

        {/* Load more */}
        {visibleCount < filtered.length && (
          <div style={{ textAlign: "center", marginTop: 40 }}>
            <button onClick={() => setVisibleCount(v => v + 30)} style={{
              background: "transparent", border: "1px solid rgba(245,197,24,0.3)",
              color: "#F5C518", borderRadius: "100px", padding: "14px 40px",
              fontSize: 13, fontWeight: 700, letterSpacing: 2, textTransform: "uppercase",
              cursor: "pointer", transition: "all 0.3s",
            }}
              onMouseEnter={e => { e.target.style.background = "rgba(245,197,24,0.1)"; e.target.style.borderColor = "#F5C518"; }}
              onMouseLeave={e => { e.target.style.background = "transparent"; e.target.style.borderColor = "rgba(245,197,24,0.3)"; }}
            >
              Load More Moments ({filtered.length - visibleCount} remaining)
            </button>
          </div>
        )}

        {filtered.length === 0 && (
          <div style={{ textAlign: "center", padding: "80px 24px", color: "rgba(255,255,255,0.3)" }}>
            <div style={{ fontSize: 48, marginBottom: 16 }}>🔍</div>
            <div style={{ fontSize: 18, fontWeight: 600 }}>No moments found</div>
            <div style={{ fontSize: 14, marginTop: 8 }}>Try adjusting your search or filters</div>
          </div>
        )}
      </div>

      {selectedMoment && <Modal moment={selectedMoment} onClose={() => setSelectedMoment(null)} />}
    </section>
  );
}

// ─── TROPHY ROOM ──────────────────────────────────────────────────────────────
function TrophyRoom() {
  const [ref, inView] = useInView(0.1);
  const trophies = [
    { emoji: "🥇", title: "5× Ballon d'Or", years: "2008, 2013, 2014, 2016, 2017", color: "#FFD700" },
    { emoji: "🏆", title: "5× Champions League", years: "2008, 2014, 2016, 2017, 2018", color: "#C0C0C0" },
    { emoji: "🏆", title: "3× Premier League", years: "2007, 2008, 2009", color: "#DA291C" },
    { emoji: "🏆", title: "2× La Liga", years: "2012, 2017", color: "#FEBE10" },
    { emoji: "🏆", title: "2× Serie A", years: "2019, 2020", color: "#000000" },
    { emoji: "🇵🇹", title: "UEFA Euro 2016", years: "Portugal", color: "#006600" },
    { emoji: "🏆", title: "2× UEFA Nations League", years: "2019, 2025", color: "#003399" },
    { emoji: "🥾", title: "6× Golden Boot", years: "Multiple leagues", color: "#F5C518" },
  ];

  return (
    <section ref={ref} style={{ background: "#111111", padding: "80px 24px", borderTop: "1px solid rgba(245,197,24,0.08)" }}>
      <div style={{ maxWidth: 1100, margin: "0 auto" }}>
        <div style={{ textAlign: "center", marginBottom: 56 }}>
          <div style={{ color: "#F5C518", fontSize: 11, letterSpacing: 4, textTransform: "uppercase", fontWeight: 700, marginBottom: 12 }}>Silverware Collection</div>
          <h2 style={{ color: "#FFFFFF", fontSize: "clamp(28px, 4vw, 48px)", fontWeight: 900, margin: 0, fontFamily: "Georgia, serif" }}>Trophy Room</h2>
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(min(100%, 240px), 1fr))", gap: 20 }}>
          {trophies.map((t, i) => (
            <div key={t.title} style={{
              opacity: inView ? 1 : 0, transform: inView ? "translateY(0)" : "translateY(30px)",
              transition: `all 0.6s ease ${i * 0.08}s`,
              background: "linear-gradient(135deg, rgba(255,255,255,0.04) 0%, rgba(255,255,255,0.02) 100%)",
              border: "1px solid rgba(255,255,255,0.07)", borderRadius: 20, padding: "28px 24px",
              textAlign: "center", cursor: "default",
              animation: inView ? `float ${2.5 + i * 0.3}s ease-in-out infinite` : "none",
            }}
              onMouseEnter={e => { e.currentTarget.style.border = `1px solid ${t.color}44`; e.currentTarget.style.boxShadow = `0 8px 40px ${t.color}22`; }}
              onMouseLeave={e => { e.currentTarget.style.border = "1px solid rgba(255,255,255,0.07)"; e.currentTarget.style.boxShadow = "none"; }}
            >
              <div style={{ fontSize: 48, marginBottom: 12, display: "block" }}>{t.emoji}</div>
              <div style={{ color: "#FFFFFF", fontSize: 15, fontWeight: 800, marginBottom: 6, fontFamily: "Georgia, serif" }}>{t.title}</div>
              <div style={{ color: "rgba(255,255,255,0.4)", fontSize: 12 }}>{t.years}</div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

// ─── RECORDS SECTION ──────────────────────────────────────────────────────────
function RecordsSection() {
  const [ref, inView] = useInView(0.1);
  const records = [
    { icon: "🎯", title: "Most CL Goals All-Time", value: "140+", desc: "Champions League history's greatest scorer" },
    { icon: "🌍", title: "Most International Goals", value: "130+", desc: "Men's football world record, men's game" },
    { icon: "👕", title: "Most International Caps", value: "230+", desc: "Portugal's most-capped player of all time" },
    { icon: "💯", title: "First to 1000 Career Goals", value: "1000", desc: "The only player to reach this milestone" },
    { icon: "⚽", title: "Scored in 6 World Cups", value: "6", desc: "First man in history to achieve this feat" },
    { icon: "🏆", title: "Five Different Countries", value: "5", desc: "League titles won in England, Spain, Italy, Portugal, Saudi Arabia" },
  ];

  return (
    <section ref={ref} style={{ background: "#0A0A0A", padding: "80px 24px", borderTop: "1px solid rgba(245,197,24,0.08)" }}>
      <div style={{ maxWidth: 1100, margin: "0 auto" }}>
        <div style={{ textAlign: "center", marginBottom: 56 }}>
          <div style={{ color: "#F5C518", fontSize: 11, letterSpacing: 4, textTransform: "uppercase", fontWeight: 700, marginBottom: 12 }}>Unbreakable</div>
          <h2 style={{ color: "#FFFFFF", fontSize: "clamp(28px, 4vw, 48px)", fontWeight: 900, margin: 0, fontFamily: "Georgia, serif" }}>Career Records</h2>
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(min(100%, 320px), 1fr))", gap: 20 }}>
          {records.map((r, i) => (
            <div key={r.title} style={{
              opacity: inView ? 1 : 0, transform: inView ? "translateX(0)" : "translateX(-20px)",
              transition: `all 0.6s ease ${i * 0.1}s`,
              background: "linear-gradient(135deg, rgba(245,197,24,0.06), rgba(10,10,10,0.95))",
              border: "1px solid rgba(245,197,24,0.12)", borderRadius: 20,
              padding: "28px 24px", display: "flex", gap: 20, alignItems: "flex-start",
            }}
              onMouseEnter={e => { e.currentTarget.style.border = "1px solid rgba(245,197,24,0.3)"; e.currentTarget.style.transform = "translateX(4px)"; }}
              onMouseLeave={e => { e.currentTarget.style.border = "1px solid rgba(245,197,24,0.12)"; e.currentTarget.style.transform = "translateX(0)"; }}
            >
              <div style={{ fontSize: 36, flexShrink: 0 }}>{r.icon}</div>
              <div>
                <div style={{
                  fontSize: "clamp(22px, 3vw, 32px)", fontWeight: 900,
                  background: "linear-gradient(135deg, #F5C518, #FFD700)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent",
                  fontFamily: "Georgia, serif", lineHeight: 1,
                }}>{r.value}</div>
                <div style={{ color: "#FFFFFF", fontWeight: 700, fontSize: 14, margin: "6px 0 4px" }}>{r.title}</div>
                <div style={{ color: "rgba(255,255,255,0.45)", fontSize: 12, lineHeight: 1.5 }}>{r.desc}</div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

// ─── CAREER MAP ───────────────────────────────────────────────────────────────
function CareerMap() {
  const clubs = [
    { name: "Sporting CP", country: "Portugal 🇵🇹", years: "2002–03", x: "18%", y: "55%", color: "#006600" },
    { name: "Manchester United", country: "England 🏴󠁧󠁢󠁥󠁮󠁧󠁿", years: "2003–09", x: "28%", y: "30%", color: "#DA291C" },
    { name: "Real Madrid", country: "Spain 🇪🇸", years: "2009–18", x: "35%", y: "52%", color: "#FEBE10" },
    { name: "Juventus", country: "Italy 🇮🇹", years: "2018–21", x: "45%", y: "45%", color: "#888888" },
    { name: "Man Utd Return", country: "England 🏴󠁧󠁢󠁥󠁮󠁧󠁿", years: "2021–22", x: "28%", y: "30%", color: "#DA291C" },
    { name: "Al Nassr", country: "Saudi Arabia 🇸🇦", years: "2023–", x: "68%", y: "62%", color: "#FFD700" },
  ];

  return (
    <section style={{
      background: "linear-gradient(180deg, #111111 0%, #0A0A0A 100%)",
      padding: "80px 24px", borderTop: "1px solid rgba(245,197,24,0.08)",
    }}>
      <div style={{ maxWidth: 1100, margin: "0 auto" }}>
        <div style={{ textAlign: "center", marginBottom: 56 }}>
          <div style={{ color: "#F5C518", fontSize: 11, letterSpacing: 4, textTransform: "uppercase", fontWeight: 700, marginBottom: 12 }}>Five Countries</div>
          <h2 style={{ color: "#FFFFFF", fontSize: "clamp(28px, 4vw, 48px)", fontWeight: 900, margin: 0, fontFamily: "Georgia, serif" }}>Career Journey</h2>
        </div>

        {/* Simple visual club journey */}
        <div style={{ display: "flex", flexWrap: "wrap", gap: 12, justifyContent: "center", marginBottom: 48 }}>
          {clubs.filter((_, i) => i !== 4).map((club, i) => (
            <div key={club.name + i} style={{ display: "flex", alignItems: "center", gap: 12 }}>
              <div style={{
                background: `${club.color}22`, border: `2px solid ${club.color}`,
                borderRadius: 16, padding: "16px 24px", textAlign: "center", minWidth: 140,
                transition: "all 0.3s",
              }}
                onMouseEnter={e => { e.currentTarget.style.transform = "translateY(-4px)"; e.currentTarget.style.boxShadow = `0 12px 30px ${club.color}33`; }}
                onMouseLeave={e => { e.currentTarget.style.transform = "translateY(0)"; e.currentTarget.style.boxShadow = "none"; }}
              >
                <div style={{ color: club.color, fontWeight: 900, fontSize: 15, marginBottom: 4 }}>{club.name}</div>
                <div style={{ color: "rgba(255,255,255,0.5)", fontSize: 12 }}>{club.country}</div>
                <div style={{ color: "rgba(255,255,255,0.35)", fontSize: 11, marginTop: 4 }}>{club.years}</div>
              </div>
              {i < 4 && (
                <div style={{ color: "#F5C518", fontSize: 20, opacity: 0.5 }}>→</div>
              )}
            </div>
          ))}
        </div>

        {/* Portugal national team */}
        <div style={{
          background: "linear-gradient(135deg, rgba(0,102,0,0.1), rgba(10,10,10,0.8))",
          border: "1px solid rgba(0,102,0,0.3)", borderRadius: 20, padding: "24px 32px",
          display: "flex", alignItems: "center", gap: 24, flexWrap: "wrap",
        }}>
          <div style={{ fontSize: 40 }}>🇵🇹</div>
          <div style={{ flex: 1, minWidth: 200 }}>
            <div style={{ color: "#FFFFFF", fontWeight: 900, fontSize: 18, fontFamily: "Georgia, serif" }}>Portugal National Team</div>
            <div style={{ color: "rgba(255,255,255,0.5)", fontSize: 13, marginTop: 4 }}>
              2001–2026 · 230+ caps · 130+ goals · Euro 2016 Champion
            </div>
          </div>
          <div style={{ display: "flex", gap: 16, flexWrap: "wrap" }}>
            {["🏆 Euro 2016", "🏆 Nations League ×2", "⚽ 6 World Cups"].map(t => (
              <div key={t} style={{ background: "rgba(0,102,0,0.15)", border: "1px solid rgba(0,102,0,0.3)", borderRadius: 8, padding: "6px 14px", color: "#66cc66", fontSize: 12, fontWeight: 600 }}>
                {t}
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

// ─── FOOTER ───────────────────────────────────────────────────────────────────
function Footer() {
  return (
    <footer style={{
      background: "#0A0A0A", borderTop: "1px solid rgba(245,197,24,0.1)",
      padding: "48px 24px", textAlign: "center",
    }}>
      <div style={{
        fontSize: "clamp(32px, 6vw, 72px)", fontWeight: 900,
        background: "linear-gradient(135deg, #F5C518, #FFD700)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent",
        fontFamily: "Georgia, serif", marginBottom: 12,
      }}>CR7</div>
      <div style={{ color: "rgba(255,255,255,0.3)", fontSize: 13, letterSpacing: 2, textTransform: "uppercase", marginBottom: 8 }}>
        Cristiano Ronaldo · 1985 – Forever
      </div>
      <div style={{ color: "rgba(255,255,255,0.15)", fontSize: 12, marginTop: 24 }}>
        An interactive tribute to football's greatest career · 250 Moments · 2002–2026
      </div>
      <div style={{ marginTop: 24, display: "flex", justifyContent: "center", gap: 8, alignItems: "center" }}>
        {["🇵🇹", "🔴", "🤍", "⚫", "🌙"].map((e, i) => (
          <span key={i} style={{ fontSize: 20, opacity: 0.5 }}>{e}</span>
        ))}
      </div>
    </footer>
  );
}

// ─── NAV ──────────────────────────────────────────────────────────────────────
function Nav({ onScrollTo }) {
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const s = () => setScrolled(window.scrollY > 60);
    window.addEventListener("scroll", s);
    return () => window.removeEventListener("scroll", s);
  }, []);

  return (
    <nav style={{
      position: "fixed", top: 0, left: 0, right: 0, zIndex: 100,
      background: scrolled ? "rgba(10,10,10,0.95)" : "transparent",
      backdropFilter: scrolled ? "blur(20px)" : "none",
      borderBottom: scrolled ? "1px solid rgba(245,197,24,0.1)" : "none",
      transition: "all 0.4s ease",
      display: "flex", alignItems: "center", justifyContent: "space-between",
      padding: "16px 24px",
    }}>
      <div style={{
        color: "#F5C518", fontWeight: 900, fontSize: 24, fontFamily: "Georgia, serif",
        letterSpacing: "-0.02em",
      }}>CR7</div>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
        {[
          { label: "Timeline", id: "timeline" },
          { label: "Stats", id: "stats" },
          { label: "Trophies", id: "trophies" },
        ].map(item => (
          <button key={item.label} onClick={() => onScrollTo(item.id)} style={{
            background: "transparent", border: "1px solid rgba(245,197,24,0.2)",
            color: "rgba(255,255,255,0.7)", borderRadius: "100px",
            padding: "6px 16px", fontSize: 12, fontWeight: 600, letterSpacing: 1,
            textTransform: "uppercase", cursor: "pointer", transition: "all 0.2s",
          }}
            onMouseEnter={e => { e.target.style.background = "rgba(245,197,24,0.1)"; e.target.style.color = "#F5C518"; e.target.style.borderColor = "rgba(245,197,24,0.4)"; }}
            onMouseLeave={e => { e.target.style.background = "transparent"; e.target.style.color = "rgba(255,255,255,0.7)"; e.target.style.borderColor = "rgba(245,197,24,0.2)"; }}
          >{item.label}</button>
        ))}
      </div>
    </nav>
  );
}

// ─── READING PROGRESS ─────────────────────────────────────────────────────────
function ReadingProgress() {
  const [progress, setProgress] = useState(0);
  useEffect(() => {
    const update = () => {
      const scrollTop = window.scrollY;
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      setProgress(docHeight > 0 ? (scrollTop / docHeight) * 100 : 0);
    };
    window.addEventListener("scroll", update);
    return () => window.removeEventListener("scroll", update);
  }, []);
  return (
    <div style={{ position: "fixed", top: 0, left: 0, right: 0, height: 3, zIndex: 200, background: "rgba(0,0,0,0.3)" }}>
      <div style={{
        height: "100%", width: `${progress}%`,
        background: "linear-gradient(90deg, #F5C518, #FFD700)",
        transition: "width 0.1s linear",
        boxShadow: "0 0 8px rgba(245,197,24,0.8)",
      }} />
    </div>
  );
}

// ─── MAIN APP ─────────────────────────────────────────────────────────────────
export default function App() {
  const timelineRef = useRef(null);
  const statsRef = useRef(null);
  const trophiesRef = useRef(null);

  const scrollTo = useCallback((id) => {
    const el = document.getElementById(id) || (id === "stats" ? statsRef.current : id === "trophies" ? trophiesRef.current : timelineRef.current);
    if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
  }, []);

  return (
    <div style={{ background: "#0A0A0A", minHeight: "100vh", fontFamily: "system-ui, -apple-system, 'Helvetica Neue', sans-serif" }}>
      <ReadingProgress />
      <Nav onScrollTo={scrollTo} />
      <Hero onExplore={() => scrollTo("timeline")} />
      <div id="stats" ref={statsRef}>
        <StatsSection />
      </div>
      <div id="timeline" ref={timelineRef}>
        <TimelineSection />
      </div>
      <div id="trophies" ref={trophiesRef}>
        <TrophyRoom />
      </div>
      <RecordsSection />
      <CareerMap />
      <Footer />
    </div>
  );
}

