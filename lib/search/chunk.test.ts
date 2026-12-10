import { describe, expect, it } from "vitest";
import { chunkDocument, DEFAULT_CHUNK_OPTIONS } from "./chunk";
import type { KnowledgeDoc } from "./types";

const doc = (body: string): KnowledgeDoc => ({
  path: "projects/demo.md",
  slug: "demo",
  title: "Demo Project",
  url: "https://example.com/demo",
  type: "project",
  body,
});

/** "w0 w1 w2 ..." so every word is unique and we can see exactly where windows start */
const words = (n: number, prefix = "w") => Array.from({ length: n }, (_, i) => `${prefix}${i}`).join(" ");

describe("chunkDocument", () => {
  it("rule 1: one chunk per ## section, with the heading as `section`", () => {
    const chunks = chunkDocument(doc("## What it is\nA tool.\n\n## Tech stack\nNext.js and Vercel.\n"));
    expect(chunks.map((c) => c.section)).toEqual(["What it is", "Tech stack"]);
    expect(chunks.map((c) => c.text)).toEqual(["A tool.", "Next.js and Vercel."]);
  });

  it("rule 2: text before the first heading becomes a section with an empty name", () => {
    const chunks = chunkDocument(doc("Intro line.\n\n## Details\nMore."));
    expect(chunks[0]).toMatchObject({ section: "", text: "Intro line." });
    expect(chunks[1]).toMatchObject({ section: "Details", text: "More." });
  });

  it("rule 3: skips empty sections and never includes the heading line in text", () => {
    const chunks = chunkDocument(doc("\n\n## Empty\n\n   \n## Full\nSomething here."));
    expect(chunks).toHaveLength(1);
    expect(chunks[0].text).not.toContain("##");
  });

  it("rule 4: a short section stays whole and keeps its line breaks", () => {
    const body = "## Features\n* one\n* two\n* three\n";
    const [chunk] = chunkDocument(doc(body));
    expect(chunk.text).toBe("* one\n* two\n* three");
  });

  it("rule 4: a section of exactly maxWords words is still one chunk", () => {
    const chunks = chunkDocument(doc(`## Long\n${words(250)}`));
    expect(chunks).toHaveLength(1);
  });

  it("rule 5: a long section becomes overlapping windows of maxWords words", () => {
    const { maxWords, overlapWords } = DEFAULT_CHUNK_OPTIONS; // 250 and 30
    const chunks = chunkDocument(doc(`## Long\n${words(600)}`));
    // windows start at word 0, 220 and 440; the last one reaches word 599
    expect(chunks).toHaveLength(3);
    const split = chunks.map((c) => c.text.split(" "));
    expect(split[0]).toHaveLength(maxWords);
    expect(split[0][0]).toBe("w0");
    expect(split[1][0]).toBe(`w${maxWords - overlapWords}`);
    expect(split[2].at(-1)).toBe("w599");
    // neighbouring windows share exactly overlapWords words
    expect(split[0].slice(-overlapWords)).toEqual(split[1].slice(0, overlapWords));
    // every chunk keeps its section name
    expect(new Set(chunks.map((c) => c.section))).toEqual(new Set(["Long"]));
  });

  it("rule 5: respects custom options", () => {
    const chunks = chunkDocument(doc(`## S\n${words(25)}`), { maxWords: 10, overlapWords: 2 });
    // starts at 0, 8, 16; the window at 16 reaches word 24
    expect(chunks.map((c) => c.text.split(" ")[0])).toEqual(["w0", "w8", "w16"]);
    expect(chunks.at(-1)!.text.split(" ").at(-1)).toBe("w24");
  });

  it("rule 6: copies title, url and source, and numbers ids across the whole document", () => {
    const chunks = chunkDocument(doc(`## A\nfirst\n## B\n${words(300)}\n## C\nlast`));
    expect(chunks.map((c) => c.id)).toEqual(["demo#0", "demo#1", "demo#2", "demo#3"]);
    for (const c of chunks) {
      expect(c).toMatchObject({ source: "demo", title: "Demo Project", url: "https://example.com/demo" });
    }
  });

  it("rule 7: Windows line endings work the same", () => {
    const unix = chunkDocument(doc("## A\nOne.\n\n## B\nTwo.\n"));
    const windows = chunkDocument(doc("## A\r\nOne.\r\n\r\n## B\r\nTwo.\r\n"));
    expect(windows).toEqual(unix);
  });

  it("a ### sub-heading is content, not a new section", () => {
    const chunks = chunkDocument(doc("## A\n### Sub\nText."));
    expect(chunks).toHaveLength(1);
    expect(chunks[0].text).toBe("### Sub\nText.");
  });
});
