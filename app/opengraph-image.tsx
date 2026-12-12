import { ImageResponse } from "next/og";

export const alt = "Ask David: an AI twin of Davidson George Thomas that answers only from his own notes";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

/** The card LinkedIn, Slack and X show when someone shares the twin's link. */
export default function Image() {
  const accent = "#ff3d1f";
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "72px 80px",
          background: "radial-gradient(circle at 85% 20%, rgba(255,61,31,0.28), rgba(10,8,8,1) 55%)",
          backgroundColor: "#0a0808",
          color: "#f4efec",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 24 }}>
          <div
            style={{
              width: 88,
              height: 88,
              borderRadius: 24,
              background: "#141010",
              border: "2px solid rgba(244,239,236,0.14)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <svg width="60" height="60" viewBox="0 0 32 32" fill="none">
              <path d="M16 3.5v4" stroke={accent} strokeWidth="1.8" strokeLinecap="round" />
              <circle cx="16" cy="3.2" r="1.6" fill={accent} />
              <rect x="5" y="8" width="22" height="17" rx="6" stroke={accent} strokeWidth="1.8" />
              <circle cx="12" cy="16" r="2.2" fill={accent} />
              <circle cx="20" cy="16" r="2.2" fill={accent} />
              <path d="M3 14.5v4M29 14.5v4" stroke={accent} strokeWidth="1.8" strokeLinecap="round" />
            </svg>
          </div>
          <div style={{ fontSize: 34, color: "#a69c98" }}>ask.davidsongeorgethomas.com</div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
          <div style={{ fontSize: 96, fontWeight: 800, letterSpacing: "-0.02em", lineHeight: 1 }}>Ask David</div>
          <div style={{ fontSize: 40, color: "#d6ccc8", maxWidth: 940, lineHeight: 1.3 }}>
            An AI twin that answers questions about my work, using only my own approved notes.
          </div>
        </div>

        <div style={{ display: "flex", gap: 16, fontSize: 26, color: "#a69c98" }}>
          {["Sourced answers", "Says when it doesn't know", "26/26 on its eval suite"].map((t) => (
            <div key={t} style={{ display: "flex", padding: "10px 20px", border: "2px solid rgba(244,239,236,0.14)", borderRadius: 999 }}>
              {t}
            </div>
          ))}
        </div>
      </div>
    ),
    size,
  );
}
