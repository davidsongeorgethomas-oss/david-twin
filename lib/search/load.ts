import { readdirSync, readFileSync } from "node:fs";
import { join, relative, sep } from "node:path";
import type { KnowledgeDoc } from "./types";

/**
 * Reads the block between the first two `---` lines.
 * Only flat `key: value` pairs are supported, which is all the knowledge files use.
 */
export function parseFrontmatter(raw: string): { data: Record<string, string>; body: string } {
  const text = raw.replace(/\r\n/g, "\n").replace(/^﻿/, "");
  const match = /^---\n([\s\S]*?)\n---\n?/.exec(text);
  if (!match) return { data: {}, body: text };

  const data: Record<string, string> = {};
  for (const line of match[1].split("\n")) {
    const kv = /^([A-Za-z_][\w-]*):\s*(.*)$/.exec(line.trim());
    if (kv) data[kv[1]] = kv[2].replace(/^["']|["']$/g, "");
  }
  return { data, body: text.slice(match[0].length) };
}

function walk(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? walk(join(dir, e.name)) : e.name.endsWith(".md") ? [join(dir, e.name)] : [],
  );
}

/** Loads every knowledge/**\/*.md file. Fails loudly if a file is missing its title or url. */
export function loadKnowledge(dir: string): KnowledgeDoc[] {
  return walk(dir)
    .sort()
    .map((file) => {
      const path = relative(dir, file).split(sep).join("/");
      const { data, body } = parseFrontmatter(readFileSync(file, "utf8"));
      if (!data.title || !data.url) {
        throw new Error(`${path}: frontmatter needs a title and a url`);
      }
      return {
        path,
        slug: data.slug ?? path.replace(/^projects\//, "").replace(/\.md$/, ""),
        title: data.title,
        url: data.url,
        repo: data.repo,
        type: data.type ?? "doc",
        body,
      };
    });
}
