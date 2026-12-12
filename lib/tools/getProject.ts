import { tool } from "ai";
import { z } from "zod";
import { PROJECT_SLUGS, type ProjectsFile } from "../search/projects";

/** "Tell me about Phish Checker": returns the whole approved project page with its links. */
export function makeGetProjectTool(projects: ProjectsFile) {
  return tool({
    description:
      "Get the full approved notes for one of David's projects, with its live link and code repository. " +
      "Use it when the visitor asks to hear about a specific project in depth.",
    inputSchema: z.object({
      name: z
        .enum(PROJECT_SLUGS)
        .describe(
          "phish-checker (Phish Checker), resume-studio (Resume Studio), geotab-automations (Geotab service desk " +
            "automations and the ManageEngine toolkit), eum-ai-agent (EUM AI agent), portfolio (portfolio website and Byte), ask-david (this AI twin: how it works, safety, evals)",
        ),
    }),
    execute: async ({ name }) => {
      const p = projects[name];
      return { title: p.title, url: p.url, repo: p.repo, notes: p.body };
    },
  });
}
