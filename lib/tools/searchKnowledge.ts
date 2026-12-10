import { tool } from "ai";
import type MiniSearch from "minisearch";
import { z } from "zod";
import { search } from "../search/index";
import type { Chunk } from "../search/types";

/**
 * The RAG step. The model calls this with a search query; it gets back the top passages
 * from David's approved notes, each with its source title and link.
 *
 * Built as a factory so tests can pass in an index built from test data, while the
 * agent (Phase 3) passes in the real index generated at build time.
 */
export function runSearchKnowledge(index: MiniSearch<Chunk>, query: string, limit = 5) {
  const results = search(index, query, limit);
  return {
    query,
    results,
    // Telling the model plainly is more reliable than handing it an empty array.
    note: results.length === 0 ? "No matching notes. Do not guess; say you don't have that in your notes." : undefined,
  };
}

export function makeSearchKnowledgeTool(index: MiniSearch<Chunk>, limit = 5) {
  return tool({
    description:
      "Search David's approved notes about his experience, projects, skills, education and contact details. " +
      "Call this before answering any question about David. If the results don't answer the question, " +
      "search again with different words (for example a project name, a tool, or an employer).",
    inputSchema: z.object({
      query: z
        .string()
        .trim()
        .min(2)
        .max(200)
        .describe("Keywords to search for, e.g. 'Geotab ManageEngine automation' or 'Phish Checker prompt injection'"),
    }),
    execute: async ({ query }) => runSearchKnowledge(index, query, limit),
  });
}
