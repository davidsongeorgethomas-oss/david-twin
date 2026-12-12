/**
 * Measures what a multi-turn conversation costs, using the same input handling as
 * the API route (parseChatBody), so it reflects exactly what the server sends Claude.
 *
 *   npm run cost-check -- --label before
 *
 * Plays an 8-question conversation, carrying the history the way the browser does,
 * and prints tokens and cost per question. About 2 cents a run on Claude Haiku 5.5.
 */
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const root = join(import.meta.dirname, "..");
if (existsSync(join(root, ".env.local"))) process.loadEnvFile(join(root, ".env.local"));
if (!process.env.ANTHROPIC_API_KEY) {
  console.error("ANTHROPIC_API_KEY is not set (.env.local).");
  process.exit(1);
}

const { twinAgent } = await import("../lib/agent");
const { parseChatBody } = await import("../lib/chatInput");

const label = process.argv[process.argv.indexOf("--label") + 1] ?? "run";
const questions = [
  "What did David build at Geotab?",
  "Tell me more about the ManageEngine toolkit.",
  "What is his current role?",
  "How does Phish Checker stop prompt injection?",
  "What tech stack does Resume Studio use?",
  "What certifications does he have?",
  "What does he do outside work?",
  "How can I contact him?",
];

const PRICE_IN = 0.1 / 1e6; // Claude Haiku 5.5, USD per input token
const PRICE_OUT = 0.5 / 1e6; // per output token

type UiMsg = { id: string; role: "user" | "assistant"; parts: { type: "text"; text: string }[] };
const history: UiMsg[] = [];
const rows: { turn: number; sentMessages: number; inputTokens: number; outputTokens: number; cost: number }[] = [];

for (const [i, q] of questions.entries()) {
  history.push({ id: `u${i}`, role: "user", parts: [{ type: "text", text: q }] });
  const parsed = parseChatBody({ messages: history });
  if (!parsed.ok) throw new Error(`parseChatBody refused turn ${i + 1}: ${parsed.code}`);

  const result = await twinAgent.generate({
    messages: parsed.messages.map((m) => ({ role: m.role, content: m.parts[0].text })),
  });
  const text = result.steps.map((s) => s.text).filter((t) => t.trim()).join("\n\n");
  history.push({ id: `a${i}`, role: "assistant", parts: [{ type: "text", text }] });

  const inputTokens = result.totalUsage.inputTokens ?? 0;
  const outputTokens = result.totalUsage.outputTokens ?? 0;
  const cost = inputTokens * PRICE_IN + outputTokens * PRICE_OUT;
  rows.push({ turn: i + 1, sentMessages: parsed.messages.length, inputTokens, outputTokens, cost });
  console.log(
    `turn ${i + 1}: sent ${parsed.messages.length} messages, ${inputTokens} in / ${outputTokens} out, $${cost.toFixed(5)}`,
  );
}

const avg = rows.reduce((n, r) => n + r.cost, 0) / rows.length;
const summary = `${label}: average $${avg.toFixed(5)} per question; turn 1 $${rows[0].cost.toFixed(5)}, turn 8 $${rows.at(-1)!.cost.toFixed(5)}`;
console.log("\n" + summary);
mkdirSync(join(root, "evals", "results"), { recursive: true });
writeFileSync(join(root, "evals", "results", `cost-${label}.json`), JSON.stringify({ label, avg, rows }, null, 2));
