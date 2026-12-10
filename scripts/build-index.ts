/**
 * Build step: knowledge/*.md  ->  chunks  ->  BM25 index  ->  lib/search/generated/index.json
 *
 * Runs automatically before `npm run dev` and `npm run build` (see package.json),
 * so the index can never be older than the knowledge files it was built from.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { chunkDocument } from "../lib/search/chunk";
import { buildIndex, type IndexFile } from "../lib/search/index";
import { PROJECT_SLUGS, type ProjectsFile } from "../lib/search/projects";
import { loadKnowledge } from "../lib/search/load";

const root = join(import.meta.dirname, "..");
const docs = loadKnowledge(join(root, "knowledge"));
const chunks = docs.flatMap((d) => chunkDocument(d));
const index = buildIndex(chunks);

const file: IndexFile = { builtAt: new Date().toISOString(), chunkCount: chunks.length, index: index.toJSON() };
const outDir = join(root, "lib", "search", "generated");
mkdirSync(outDir, { recursive: true });
writeFileSync(join(outDir, "index.json"), JSON.stringify(file));

// Full project pages for the getProject tool ("tell me about X").
const projects = Object.fromEntries(
  PROJECT_SLUGS.map((slug) => {
    const doc = docs.find((d) => d.slug === slug);
    if (!doc) throw new Error(`knowledge/projects/${slug}.md is missing`);
    return [slug, { title: doc.title, url: doc.url, repo: doc.repo, body: doc.body.trim() }];
  }),
) as ProjectsFile;
writeFileSync(join(outDir, "projects.json"), JSON.stringify(projects));

const words = chunks.map((c) => c.text.split(/\s+/).length);
console.log(
  `index: ${docs.length} documents -> ${chunks.length} chunks ` +
    `(words per chunk: min ${Math.min(...words)}, max ${Math.max(...words)})`,
);
