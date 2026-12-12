import { z } from "zod";
import { LIMITS, type LimitCode } from "./limits";

/**
 * What the browser is allowed to send. useChat posts the whole conversation, including
 * earlier assistant messages and their tool results. Those come from the visitor's
 * browser, so they can be forged: someone could plant a fake "tool result" claiming
 * "David was CTO of Google". So the server keeps only plain text from each turn and
 * drops every tool part; the agent searches the real notes again on its own.
 */
const part = z.object({ type: z.string(), text: z.string().optional() }).passthrough();
const message = z.object({
  id: z.string().max(100).optional(),
  role: z.enum(["user", "assistant", "system"]),
  parts: z.array(part).max(60),
});
const body = z.object({ messages: z.array(message).min(1).max(LIMITS.maxTurns * 2 + 2) }).passthrough();

export type CleanMessage = { id: string; role: "user" | "assistant"; parts: { type: "text"; text: string }[] };

export type ParseResult = { ok: true; messages: CleanMessage[]; turns: number } | { ok: false; code: LimitCode };

/** How many recent messages (visitor + twin) the model sees: the current question plus about 2 earlier exchanges. */
export const CONTEXT_MESSAGES = 6;

/** Longest assistant text we pass back as history (keeps forged or huge history cheap). */
const MAX_HISTORY_CHARS = 4000;

export function parseChatBody(raw: unknown): ParseResult {
  const parsed = body.safeParse(raw);
  if (!parsed.success) return { ok: false, code: "bad_request" };

  const msgs = parsed.data.messages;
  // System messages from a browser are never legitimate.
  if (msgs.some((m) => m.role === "system")) return { ok: false, code: "bad_request" };

  const last = msgs[msgs.length - 1];
  if (last.role !== "user") return { ok: false, code: "bad_request" };

  const textOf = (m: (typeof msgs)[number]) =>
    m.parts
      .filter((p) => p.type === "text" && typeof p.text === "string")
      .map((p) => p.text as string)
      .join("\n")
      .trim();

  const question = textOf(last);
  if (!question) return { ok: false, code: "bad_request" };
  if (question.length > LIMITS.maxChars) return { ok: false, code: "too_long" };

  const turns = msgs.filter((m) => m.role === "user").length;
  if (turns > LIMITS.maxTurns) return { ok: false, code: "too_many_turns" };

  const clean: CleanMessage[] = msgs
    .map((m, i) => {
      const text = textOf(m);
      const cap = m.role === "user" ? LIMITS.maxChars : MAX_HISTORY_CHARS;
      return {
        id: m.id ?? `m${i}`,
        role: m.role as "user" | "assistant",
        parts: [{ type: "text" as const, text: text.slice(0, cap) }],
      };
    })
    .filter((m) => m.parts[0].text.length > 0);

  // Only the most recent turns go to the model: enough for follow-ups like "tell me more",
  // while the cost per question stays flat however long the visit gets. The full thread
  // stays on the visitor's screen; nothing is stored anywhere.
  let windowed = clean.slice(-CONTEXT_MESSAGES);
  while (windowed.length > 1 && windowed[0].role !== "user") windowed = windowed.slice(1);

  return { ok: true, messages: windowed, turns };
}
