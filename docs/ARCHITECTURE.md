# Architecture

## The picture

```
Visitor's browser                         Vercel (ask.davidsongeorgethomas.com)
┌──────────────────────┐ POST /api/chat  ┌───────────────────────────────────────────┐
│ Chat UI (useChat)    │ ──────────────▶ │ proxy.ts: CSP nonce on pages               │
│ suggested questions  │                 │ app/api/chat/route.ts                      │
│ "searching my notes" │                 │  1. rate limit per hashed IP (Upstash)     │
│ streamed answer      │ ◀────────────── │  2. body size, shape, 1,000 chars, 20 turns│
│ source chips         │  UI message     │  3. keep only text from history            │
└──────────────────────┘  stream (SSE)   │  4. ToolLoopAgent (Claude Haiku 5.5)       │
                                         │      tools: searchKnowledge, getProject,   │
                                         │             getContact                     │
                                         │  5. BM25 index + project pages (bundled)   │
                                         └───────────────────────────────────────────┘
                                                            ▲  built at build time by
                                         knowledge/*.md ────┘  scripts/build-index.ts
```

## One question, step by step

1. The visitor types a question. `useChat` POSTs the conversation to `/api/chat`.
2. The route checks the rate limit (10 a minute, 50 a day per IP, keyed by a SHA-256 hash of the IP), then the body: under 64 KB, valid shape, last message from the visitor, under 1,000 characters, at most 20 turns.
3. History is rebuilt from **text only**. Tool calls and tool results the browser sends back are dropped, because the browser can't be trusted not to forge them.
4. `ToolLoopAgent` sends the system prompt, the three tool definitions and the conversation to Claude.
5. Claude calls `searchKnowledge({ query })`. The tool runs BM25 over the chunked notes and returns the top 5 passages with title, link, section and score.
6. Claude may search again with different words, or call `getProject` for a full project page, or `getContact`. The loop stops after at most 5 steps.
7. Claude writes the answer from those results only. The text, the tool calls and the tool results stream to the browser as one UI message stream.
8. The browser shows "Searching my notes for …" while a tool runs, streams the answer, and turns the strongest tool results into source chips.

## Files

| Path | Role |
|---|---|
| `knowledge/**/*.md` | The approved facts. The only source of truth the twin may use |
| `lib/search/load.ts` | Reads the Markdown and its frontmatter |
| `lib/search/chunk.ts` | Splits on `##` headings, then 250-word windows with 30-word overlap |
| `lib/search/index.ts` | MiniSearch BM25 index: title x2, section x1.5, stop words, prefix and fuzzy |
| `scripts/build-index.ts` | Runs before `dev`, `build`, `test` and `eval`; writes `lib/search/generated/*.json` |
| `lib/tools/*.ts` | The three tools, each with a Zod input schema |
| `lib/prompt.ts` | The system prompt |
| `lib/agent.ts` | Model choice (allowlist), the `ToolLoopAgent`, offline mode |
| `lib/chatInput.ts` | Validates and sanitises what the browser sends |
| `lib/ratelimit.ts` | Upstash sliding windows, in-memory fallback for dev |
| `lib/security.ts`, `proxy.ts`, `next.config.ts` | CSP with nonces, HSTS and the other headers |
| `app/api/chat/route.ts` | The endpoint that ties it together |
| `components/*` | Chat UI |
| `lib/evals/grade.ts`, `scripts/eval.mts`, `evals/questions.json` | The eval suite |
| `lib/dev/offlineModel.ts` | Scripted stand-in model for UI work and tests with no API key |

## Decisions and why

| Decision | Why | Trade-off |
|---|---|---|
| Keyword search (BM25) first | Free, instant, explainable, needs no second API key | Misses synonyms; phase 2 adds embeddings |
| Index built at build time and bundled | No database, no disk reads per request, can't drift from the notes | Changing a note needs a redeploy (fine for ~10 files) |
| Chunk by `##` heading | The notes are written as one topic per section, so a chunk answers one question | Short sections make small chunks (8 words minimum) |
| Agent loop instead of "search once, then answer" | The model can rephrase and search again, or open a full project page | More model calls; capped at 5 steps |
| Claude Haiku 5.5 at low effort | Fast and very cheap for a grounded chat | Weaker judgement than Sonnet; `CHAT_MODEL` can switch |
| Model allowlist | A typo in an env var can't select an expensive model | Adding a model means a code change |
| Drop tool parts from client history | Forged "notes" from the browser can't reach the model | The model searches again on follow-ups |
| Hashed IPs, text-free logs | Nothing personal is stored or logged | Harder to debug individual conversations (by design) |
| Nonce-based CSP via proxy | Only this app's scripts can run, like the portfolio's A+ setup | Pages render dynamically (no static caching) |
| `frame-ancestors` for the portfolio only | Byte can open the twin in a panel; nobody else can frame it | `X-Frame-Options` can't express this, so it is omitted |
