import { createAgentUIStreamResponse } from "ai";
import { twinAgent } from "@/lib/agent";

export const maxDuration = 30;

export async function POST(request: Request) {
  const { messages } = await request.json();

  return createAgentUIStreamResponse({
    agent: twinAgent,
    uiMessages: messages,
    abortSignal: request.signal,
  });
}
