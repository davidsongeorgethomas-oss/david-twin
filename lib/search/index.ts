import MiniSearch, { type Options } from "minisearch";
import type { Chunk, SearchHit } from "./types";

/**
 * Words that carry no meaning for search. Without this list, "What did David build?"
 * would match every chunk on "david" and "what". "David" is here on purpose: every
 * document is about him, so the word can't tell documents apart.
 */
const STOP_WORDS = new Set(
  `a an and are as at be been but by can could did do does for from has have he her his how
   i if in into is it its me my of on or our she so than that the their them there these they
   this to was we were what when where which who why will with would you your about tell
   david davidson george thomas`.split(/\s+/),
);

export function processTerm(term: string): string | null {
  const t = term.toLowerCase();
  return STOP_WORDS.has(t) ? null : t;
}

/**
 * The same options must be used to build the index (at build time) and to load it
 * (in the API route), so they live in one place.
 */
export const INDEX_OPTIONS: Options<Chunk> = {
  idField: "id",
  fields: ["title", "section", "text"],
  storeFields: ["title", "url", "section", "text", "source"],
  processTerm,
  searchOptions: {
    // A match in the document title or the section heading is a strong signal.
    boost: { title: 2, section: 1.5 },
    // "automat" finds "automation"; only for longer words so "ai" doesn't match "aim".
    prefix: (term) => term.length > 3,
    // Tolerate small typos ("managengine") on longer words.
    fuzzy: (term) => (term.length > 5 ? 0.2 : false),
    combineWith: "OR",
  },
};

export function buildIndex(chunks: Chunk[]): MiniSearch<Chunk> {
  const ids = new Set<string>();
  for (const c of chunks) {
    if (ids.has(c.id)) throw new Error(`duplicate chunk id ${c.id}`);
    ids.add(c.id);
  }
  const index = new MiniSearch<Chunk>(INDEX_OPTIONS);
  index.addAll(chunks);
  return index;
}

/** The serialised form written to disk at build time. */
export type IndexFile = {
  builtAt: string;
  chunkCount: number;
  index: ReturnType<MiniSearch<Chunk>["toJSON"]>;
};

export function loadIndex(file: IndexFile): MiniSearch<Chunk> {
  return MiniSearch.loadJS<Chunk>(file.index, INDEX_OPTIONS);
}

/** Top matches for a query, in the shape the agent's tool returns. */
export function search(index: MiniSearch<Chunk>, query: string, limit = 5): SearchHit[] {
  return index
    .search(query)
    .slice(0, limit)
    .map((r) => ({
      title: r.title as string,
      url: r.url as string,
      section: r.section as string,
      text: r.text as string,
      score: Math.round(r.score * 100) / 100,
    }));
}
