/**
 * Security headers shared by proxy.ts (pages, with a per-request nonce) and
 * next.config.ts (every response). Modelled on davidsongeorgethomas.com, which scores
 * A+ on the Mozilla HTTP Observatory, with one deliberate difference: the portfolio
 * must be able to embed this site, so framing is allowed for that origin only.
 */
export const FRAME_ANCESTORS = ["'self'", "https://davidsongeorgethomas.com", "https://www.davidsongeorgethomas.com"];

export function contentSecurityPolicy(nonce: string, dev = process.env.NODE_ENV === "development"): string {
  return [
    "default-src 'none'",
    // 'strict-dynamic' lets Next's nonce'd bootstrap load its own chunks; nothing else runs.
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${dev ? " 'unsafe-eval'" : ""}`,
    // Dev tooling injects inline styles; production only allows nonce'd ones.
    `style-src 'self' ${dev ? "'unsafe-inline'" : `'nonce-${nonce}'`}`,
    "img-src 'self' data:",
    "font-src 'self'",
    `connect-src 'self'${dev ? " ws: http://localhost:*" : ""}`,
    "manifest-src 'self'",
    "base-uri 'none'",
    "form-action 'self'",
    "object-src 'none'",
    `frame-ancestors ${FRAME_ANCESTORS.join(" ")}`,
    ...(dev ? [] : ["upgrade-insecure-requests"]),
  ].join("; ");
}

export const STATIC_HEADERS: { key: string; value: string }[] = [
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=(), payment=(), usb=(), serial=(), bluetooth=(), browsing-topics=()",
  },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
  // same-site (not same-origin): the portfolio on the apex domain is the same site.
  { key: "Cross-Origin-Resource-Policy", value: "same-site" },
];

/** First address in X-Forwarded-For (set by Vercel), else X-Real-IP, else a shared bucket. */
export function clientIp(headers: Headers): string {
  return headers.get("x-forwarded-for")?.split(",")[0]?.trim() || headers.get("x-real-ip")?.trim() || "unknown";
}

/** IPs are hashed before they are used as rate-limit keys, so Redis never stores them. */
export async function hashIp(ip: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(`ask-david:${ip}`));
  return Array.from(new Uint8Array(digest).slice(0, 16), (b) => b.toString(16).padStart(2, "0")).join("");
}
