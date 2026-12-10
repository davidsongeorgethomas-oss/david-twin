import type { SearchHit } from "./search/types";

export type Source = { title: string; url: string };

type ToolPart = { type: string; state?: string; output?: unknown };

/**
 * Turns the tool results inside one answer into the source chips shown under it.
 *
 * Search returns the top 5 passages, but weaker matches are often unrelated, so only
 * hits scoring at least half of the best hit become chips. Chips are de-duplicated
 * and capped at 4 so the row stays scannable.
 */
export function sourcesFromParts(parts: ToolPart[], max = 4): Source[] {
  const out: Source[] = [];
  const seen = new Set<string>();
  const add = (title: string | undefined, url: string | undefined) => {
    if (!title || !url || !/^https:\/\//.test(url)) return;
    const key = `${title}|${url}`;
    if (seen.has(key)) return;
    seen.add(key);
    out.push({ title, url });
  };

  for (const p of parts) {
    if (p.state !== "output-available" || !p.output) continue;
    if (p.type === "tool-searchKnowledge") {
      const results = (p.output as { results?: SearchHit[] }).results ?? [];
      const best = results[0]?.score ?? 0;
      for (const r of results) if (r.score >= best * 0.5) add(r.title, r.url);
    } else if (p.type === "tool-getProject") {
      const o = p.output as { title?: string; url?: string; repo?: string };
      add(o.title, o.url);
      add(o.title ? `${o.title} code` : undefined, o.repo);
    } else if (p.type === "tool-getContact") {
      const o = p.output as { linkedin?: string };
      add("LinkedIn", o.linkedin);
    }
  }
  return out.slice(0, max);
}
