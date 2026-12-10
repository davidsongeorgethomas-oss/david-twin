import type { Chunk, KnowledgeDoc } from "./types";

export type ChunkOptions = {
  /** Longest a chunk may be, in words. */
  maxWords: number;
  /** How many words each window repeats from the one before it, when a section is too long. */
  overlapWords: number;
};

export const DEFAULT_CHUNK_OPTIONS: ChunkOptions = { maxWords: 250, overlapWords: 30 };

type Section = { heading: string; lines: string[] };

/** Rules 1, 2 and 7: walk the lines and open a new section at every "## " heading. */
function splitSections(body: string): Section[] {
  const sections: Section[] = [{ heading: "", lines: [] }]; // text before the first heading
  for (const line of body.replace(/\r\n/g, "\n").split("\n")) {
    if (line.startsWith("## ")) sections.push({ heading: line.slice(3).trim(), lines: [] });
    else sections[sections.length - 1].lines.push(line);
  }
  return sections;
}

/** Rule 5: overlapping windows of maxWords words, each starting (maxWords - overlap) later. */
function windows(words: string[], { maxWords, overlapWords }: ChunkOptions): string[] {
  const step = maxWords - overlapWords;
  if (step <= 0) throw new Error("overlapWords must be smaller than maxWords");
  const out: string[] = [];
  for (let start = 0; ; start += step) {
    out.push(words.slice(start, start + maxWords).join(" "));
    if (start + maxWords >= words.length) break;
  }
  return out;
}

/**
 * Split one knowledge document into chunks that search can index.
 *
 * Rules (each one has a test in chunk.test.ts):
 *  1. Split on lines that start with "## "; `section` is the heading text.
 *  2. Text before the first heading is a section with section: "".
 *  3. Skip empty sections; the heading line is not part of `text`.
 *  4. A section of maxWords words or fewer is one chunk, kept as written (trimmed).
 *  5. A longer section becomes overlapping windows of maxWords words.
 *  6. Chunks copy title and url, source = slug, id = `${slug}#${n}` across the document.
 *  7. "\r\n" is treated the same as "\n".
 *
 * Why overlap? A sentence that falls on the border between two windows would otherwise be
 * cut in half, and neither chunk would contain the whole fact.
 */
export function chunkDocument(
  doc: KnowledgeDoc,
  options: ChunkOptions = DEFAULT_CHUNK_OPTIONS,
): Chunk[] {
  const chunks: Chunk[] = [];
  const add = (section: string, text: string) =>
    chunks.push({
      id: `${doc.slug}#${chunks.length}`,
      source: doc.slug,
      title: doc.title,
      url: doc.url,
      section,
      text,
    });

  for (const { heading, lines } of splitSections(doc.body)) {
    const text = lines.join("\n").trim();
    const words = text.split(/\s+/).filter(Boolean);
    if (words.length === 0) continue;
    if (words.length <= options.maxWords) add(heading, text);
    else for (const w of windows(words, options)) add(heading, w);
  }
  return chunks;
}
