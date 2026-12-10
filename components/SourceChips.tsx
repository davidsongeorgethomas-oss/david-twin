import type { Source } from "@/lib/sources";

function domain(url: string) {
  try {
    const u = new URL(url);
    if (u.hostname === "github.com") return "github.com" + u.pathname.replace(/^\/[^/]+/, "").replace(/\/tree\/main/, "");
    if (u.hostname.endsWith("linkedin.com")) return "linkedin.com";
    return u.hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}

/** Links to the projects and documents an answer was built from. */
export function SourceChips({ sources }: { sources: Source[] }) {
  if (sources.length === 0) return null;
  return (
    <ul className="sources" aria-label="Sources for this answer">
      {sources.map((s) => (
        <li key={s.url + s.title}>
          <a href={s.url} target="_blank" rel="noopener noreferrer">
            <span>{s.title}</span>
            <span className="dom">{domain(s.url)}</span>
          </a>
        </li>
      ))}
    </ul>
  );
}
