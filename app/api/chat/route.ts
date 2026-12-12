import { createAgentUIStreamResponse, smoothStream } from "ai";
import { chatModel, OFFLINE, twinAgent } from "@/lib/agent";
import { parseChatBody } from "@/lib/chatInput";
import { LIMIT_MESSAGES, type LimitCode } from "@/lib/limits";
import { checkRateLimit } from "@/lib/ratelimit";
import { clientIp, hashIp } from "@/lib/security";

export const maxDuration = 30;

/** Anything bigger than this can't be a legitimate 20-turn chat. */
const MAX_BODY_BYTES = 64_000;

/** Logs status codes and timings only: never the question, the answer or the IP. */
function log(status: number, started: number, extra: Record<string, string | number> = {}) {
  console.log(JSON.stringify({ evt: "chat", status, ms: Date.now() - started, ...extra }));
}

function refuse(code: LimitCode, status: number, started: number, headers: Record<string, string> = {}) {
  log(status, started, { code });
  return Response.json({ error: code, message: LIMIT_MESSAGES[code] }, { status, headers });
}

export async function POST(request: Request) {
  const started = Date.now();

  if (!OFFLINE && !process.env.ANTHROPIC_API_KEY) return refuse("unavailable", 503, started);

  // 1. Rate limit per (hashed) IP before doing any work.
  const limit = await checkRateLimit(await hashIp(clientIp(request.headers)));
  if (!limit.ok) return refuse(limit.code, 429, started, { "Retry-After": String(limit.retryAfter) });

  // 2. Size, shape, length and turn limits.
  if (Number(request.headers.get("content-length") ?? 0) > MAX_BODY_BYTES) return refuse("bad_request", 413, started);
  const raw = await request.text();
  if (raw.length > MAX_BODY_BYTES) return refuse("bad_request", 413, started);
  let json: unknown;
  try {
    json = JSON.parse(raw);
  } catch {
    return refuse("bad_request", 400, started);
  }
  const input = parseChatBody(json);
  if (!input.ok) return refuse(input.code, input.code === "too_long" ? 413 : 400, started);

  // 3. Run the agent and stream its answer (text, tool calls and tool results) to useChat.
  log(200, started, { turns: input.turns, model: OFFLINE ? "offline" : chatModel() });
  return createAgentUIStreamResponse({
    agent: twinAgent,
    uiMessages: input.messages,
    abortSignal: request.signal,
    // Release text word by word at an even pace instead of in bursty network chunks.
    experimental_transform: smoothStream({ chunking: "word", delayInMs: 12 }),
    onError: (error) => {
      console.log(JSON.stringify({ evt: "chat_error", kind: error instanceof Error ? error.name : "unknown" }));
      return LIMIT_MESSAGES.unavailable;
    },
  });
}
