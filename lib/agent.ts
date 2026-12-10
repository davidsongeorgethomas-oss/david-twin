import { anthropic, type AnthropicLanguageModelOptions } from "@ai-sdk/anthropic";
import { isStepCount, ToolLoopAgent, type InferAgentUIMessage } from "ai";
import indexJson from "./search/generated/index.json";
import projectsJson from "./search/generated/projects.json";
import { loadIndex, type IndexFile } from "./search/index";
import type { ProjectsFile } from "./search/projects";
import { offlineModel } from "./dev/offlineModel";
import { SYSTEM_PROMPT } from "./prompt";
import { getContact } from "./tools/getContact";
import { makeGetProjectTool } from "./tools/getProject";
import { makeSearchKnowledgeTool } from "./tools/searchKnowledge";

/**
 * Only these models may be selected with CHAT_MODEL, so a typo or a pricey model
 * name in an environment variable can't quietly change the bill.
 */
const ALLOWED_MODELS = ["claude-haiku-5-5", "claude-sonnet-5-5"] as const;
export type ChatModel = (typeof ALLOWED_MODELS)[number];

export function chatModel(): ChatModel {
  const wanted = process.env.CHAT_MODEL?.trim();
  return (ALLOWED_MODELS as readonly string[]).includes(wanted ?? "") ? (wanted as ChatModel) : "claude-haiku-5-5";
}

// The BM25 index and project pages are generated at build time (scripts/build-index.ts)
// and bundled with the function, so nothing is read from disk per request.
const index = loadIndex(indexJson as unknown as IndexFile);

export const tools = {
  searchKnowledge: makeSearchKnowledgeTool(index),
  getProject: makeGetProjectTool(projectsJson as ProjectsFile),
  getContact,
};

const model = chatModel();

/**
 * TWIN_OFFLINE=1 swaps Claude for a scripted stand-in so the UI and tests can run
 * without an API key. It is refused in production so it can never ship by accident.
 */
export const OFFLINE = process.env.TWIN_OFFLINE === "1" && process.env.NODE_ENV !== "production";

export const twinAgent = new ToolLoopAgent({
  model: OFFLINE ? offlineModel() : anthropic(model),
  instructions: SYSTEM_PROMPT,
  tools,
  // Search, maybe search again or open a project, then answer. Five steps is plenty,
  // and it caps how many model calls one question can cost.
  stopWhen: isStepCount(5),
  // Answers are 2 to 5 sentences. The cap leaves room for Haiku's adaptive thinking.
  maxOutputTokens: 800,
  providerOptions: {
    anthropic: {
      // Chat with retrieval is a simple task: low effort keeps it fast and cheap.
      effort: "low",
      // Sonnet 5.5 can be declined by a safety classifier; let the API retry on its
      // recommended fallback model instead of showing the visitor an empty answer.
      ...(model === "claude-sonnet-5-5" ? { fallbacks: "default" as const } : {}),
    } satisfies AnthropicLanguageModelOptions,
  },
});

export type TwinUIMessage = InferAgentUIMessage<typeof twinAgent>;
