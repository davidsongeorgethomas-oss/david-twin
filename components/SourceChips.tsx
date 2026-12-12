import type { Source } from "@/lib/sources";

/** "Phish Checker code" reads better as "Phish Checker on GitHub". */
function label(s: Source) {
  return /github\.com/.test(s.url) ? s.title.replace(/ code$/, "") + " on GitHub" : s.title;
}

/** A quiet footnote under an answer: where it came from, as plain links. */
export function SourceChips({ sources }: { sources: Source[] }) {
  if (sources.length === 0) return null;
  return (
    <p className="sources">
      <span>Sources:</span>{" "}
      {sources.map((s, i) => (
        <span key={s.url + s.title}>
          {i > 0 && <span aria-hidden="true"> · </span>}
          <a href={s.url} target="_blank" rel="noopener noreferrer">
            {label(s)}
          </a>
        </span>
      ))}
    </p>
  );
}
