/** One Markdown file from knowledge/, after its frontmatter has been read. */
export type KnowledgeDoc = {
  /** Path relative to knowledge/, e.g. "projects/phish-checker.md" */
  path: string;
  /** Short stable name, e.g. "phish-checker" or "about" */
  slug: string;
  title: string;
  url: string;
  repo?: string;
  type: string;
  /** Everything after the frontmatter: the Markdown the visitor's answer comes from */
  body: string;
};

/** A small passage of a document. This is what search indexes and returns. */
export type Chunk = {
  /** Unique id, e.g. "phish-checker#3" */
  id: string;
  /** Slug of the document it came from */
  source: string;
  /** The document's title, e.g. "Phish Checker" */
  title: string;
  /** The document's link, shown to the visitor as a source chip */
  url: string;
  /** The "## " heading this passage sits under, e.g. "How it stops prompt injection" */
  section: string;
  /** The passage itself, without the heading line */
  text: string;
};

/** What searchKnowledge hands to the model for each match. */
export type SearchHit = {
  title: string;
  url: string;
  section: string;
  text: string;
  /** BM25 relevance score: only meaningful compared with other hits for the same query */
  score: number;
};
