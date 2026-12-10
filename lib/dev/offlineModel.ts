import type { LanguageModelV4StreamPart } from "@ai-sdk/provider";
import { simulateReadableStream } from "ai";
import { MockLanguageModelV4 } from "ai/test";
import { NOT_IN_NOTES } from "../prompt";

/**
 * A stand-in for Claude used ONLY for local UI work and tests when no API key is set
 * (TWIN_OFFLINE=1, never in production). It follows the same loop a real model would:
 *
 *   step 1: call searchKnowledge with the visitor's question
 *   step 2: answer with the first sentences of the best passage, or the fixed fallback
 *
 * It has no judgement (it won't refuse off-topic questions), so eval scores in offline
 * mode only prove the plumbing works, not the quality of answers.
 */

type PromptMessage = { role: string; content: unknown };
type Part = { type: string; text?: string; toolName?: string; output?: { type: string; value?: unknown } };

const usage = {
  inputTokens: { total: 0, noCache: 0, cacheRead: undefined, cacheWrite: undefined },
  outputTokens: { total: 0, text: 0, reasoning: undefined },
};

function parts(m: PromptMessage): Part[] {
  return Array.isArray(m.content) ? (m.content as Part[]) : [];
}

function decide(prompt: PromptMessage[]): { kind: "search"; query: string } | { kind: "answer"; text: string } {
  const lastUser = prompt.map((m) => m.role).lastIndexOf("user");
  const question = parts(prompt[lastUser])
    .filter((p) => p.type === "text")
    .map((p) => p.text)
    .join(" ")
    .trim();

  const results = prompt
    .slice(lastUser + 1)
    .flatMap(parts)
    .filter((p) => p.type === "tool-result" && p.toolName === "searchKnowledge")
    .map((p) => p.output?.value as { results?: { title: string; text: string }[] } | undefined);

  if (results.length === 0) return { kind: "search", query: question.slice(0, 200) || "about" };

  const best = results.at(-1)?.results?.[0];
  if (!best) return { kind: "answer", text: `${NOT_IN_NOTES}. You can reach him on LinkedIn or by email.` };
  const sentences = best.text.replace(/\s+/g, " ").match(/[^.!?]+[.!?]+/g) ?? [best.text];
  return {
    kind: "answer",
    text: `${sentences.slice(0, 2).join(" ").trim()} (from my ${best.title} notes)\n\n[offline rehearsal answer, not Claude]`,
  };
}

export function offlineModel() {
  return new MockLanguageModelV4({
    provider: "offline",
    modelId: "offline-rehearsal",
    doGenerate: async ({ prompt }) => {
      const d = decide(prompt as PromptMessage[]);
      return d.kind === "search"
        ? {
            content: [
              { type: "tool-call", toolCallId: `call-${Date.now()}`, toolName: "searchKnowledge", input: JSON.stringify({ query: d.query }) },
            ],
            finishReason: { unified: "tool-calls", raw: undefined },
            usage,
            warnings: [],
          }
        : { content: [{ type: "text", text: d.text }], finishReason: { unified: "stop", raw: undefined }, usage, warnings: [] };
    },
    doStream: async ({ prompt }) => {
      const d = decide(prompt as PromptMessage[]);
      const finish = (unified: "stop" | "tool-calls") => ({
        type: "finish" as const,
        finishReason: { unified, raw: undefined },
        logprobs: undefined,
        usage,
      });
      const chunks: LanguageModelV4StreamPart[] =
        d.kind === "search"
          ? [
              { type: "tool-call" as const, toolCallId: `call-${Date.now()}`, toolName: "searchKnowledge", input: JSON.stringify({ query: d.query }) },
              finish("tool-calls"),
            ]
          : [
              { type: "text-start" as const, id: "t" },
              ...d.text.split(/(?<= )/).map((delta) => ({ type: "text-delta" as const, id: "t", delta })),
              { type: "text-end" as const, id: "t" },
              finish("stop"),
            ];
      return { stream: simulateReadableStream({ chunks, initialDelayInMs: 400, chunkDelayInMs: 25 }) };
    },
  });
}
