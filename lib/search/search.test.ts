import { join } from "node:path";
import { beforeAll, describe, expect, it } from "vitest";
import { runSearchKnowledge } from "../tools/searchKnowledge";
import { chunkDocument } from "./chunk";
import { buildIndex, loadIndex, search, type IndexFile } from "./index";
import { loadKnowledge, parseFrontmatter } from "./load";
import type { Chunk } from "./types";

describe("parseFrontmatter", () => {
  it("reads key: value pairs and returns the body", () => {
    const { data, body } = parseFrontmatter("---\ntitle: Phish Checker\nurl: https://phishchecker.org\n---\n\n## What\nText");
    expect(data).toEqual({ title: "Phish Checker", url: "https://phishchecker.org" });
    expect(body).toBe("\n## What\nText");
  });

  it("handles Windows line endings and a missing block", () => {
    expect(parseFrontmatter("---\r\ntitle: A\r\n---\r\nBody").data.title).toBe("A");
    expect(parseFrontmatter("No frontmatter").body).toBe("No frontmatter");
  });
});

describe("the real knowledge base", () => {
  const docs = loadKnowledge(join(import.meta.dirname, "..", "..", "knowledge"));
  let chunks: Chunk[];
  let index: ReturnType<typeof buildIndex>;

  beforeAll(() => {
    chunks = docs.flatMap((d) => chunkDocument(d));
    index = buildIndex(chunks);
  });

  it("loads all eleven files with a title, url and unique slug", () => {
    expect(docs).toHaveLength(11);
    expect(new Set(docs.map((d) => d.slug)).size).toBe(docs.length);
    for (const d of docs) expect(d.url).toMatch(/^https:\/\//);
  });

  it("every chunk is within the size limit", () => {
    for (const c of chunks) expect(c.text.split(/\s+/).length).toBeLessThanOrEqual(250);
  });

  // The questions a recruiter is most likely to ask, and the note that must come back.
  const cases: [query: string, expected: string | string[]][] = [
    ["What did David build at Geotab?", "geotab-automations"],
    ["How does Phish Checker stop prompt injection?", "phish-checker"],
    ["What tech stack does Resume Studio use?", "resume-studio"],
    ["How do I contact him?", "faq"],
    ["Is he open to new roles?", "faq"],
    ["Where did he study?", ["skills", "about"]], // both hold education facts
    ["Tell me about the EUM agent", "eum-ai-agent"],
    ["What is Byte?", "portfolio"],
    ["What does he do at Give and Go?", "experience"],
    ["What is David's current role?", "experience"], // missed in a live eval before the note said "current role"
    ["What's his job title?", "experience"],
    ["managengine toolkit", "geotab-automations"], // typo on purpose
    ["What are his hobbies?", "personal"],
    ["How is this AI twin built?", "ask-david"],
    ["How do you test the twin's answers?", "ask-david"],
    ["Which soccer team does he support?", "personal"],
    ["What's his favourite food?", "personal"],
  ];

  it.each(cases)("%s -> %s is in the top 3", (query, expected) => {
    const top3 = index.search(query).slice(0, 3).map((r) => r.source as string);
    const wanted = Array.isArray(expected) ? expected : [expected];
    expect(top3.some((s) => wanted.includes(s))).toBe(true);
  });

  it("finds the exact section for a precise question", () => {
    const [best] = search(index, "Phish Checker prompt injection");
    expect(best.section).toBe("How it stops prompt injection");
  });

  it("a query made only of stop words returns nothing instead of everything", () => {
    expect(search(index, "what did david do")).toEqual([]);
  });

  it("survives a save and load round trip (what the build step does)", () => {
    const file: IndexFile = JSON.parse(
      JSON.stringify({ builtAt: "x", chunkCount: chunks.length, index: index.toJSON() }),
    );
    const reloaded = loadIndex(file);
    expect(search(reloaded, "Resume Studio truth rule")).toEqual(search(index, "Resume Studio truth rule"));
  });

  it("the searchKnowledge tool returns at most 5 cited results", async () => {
    const out = runSearchKnowledge(index, "automation");
    expect(out.results.length).toBeGreaterThan(0);
    expect(out.results.length).toBeLessThanOrEqual(5);
    for (const r of out.results) expect(r).toMatchObject({ title: expect.any(String), url: expect.stringMatching(/^https:/) });
  });

  it("the tool says so plainly when nothing matches", async () => {
    const out = runSearchKnowledge(index, "zebra quantum lasagna");
    expect(out.results).toEqual([]);
    expect(out.note).toMatch(/do not guess/i);
  });
});
