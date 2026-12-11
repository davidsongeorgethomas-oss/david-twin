# Ask David: an AI twin that only says what's true

**Live:** https://ask.davidsongeorgethomas.com · also inside my portfolio (click Byte, or project 06) at https://davidsongeorgethomas.com

Ask David answers recruiters' and hiring managers' questions about my experience, projects and skills, any time of day. It answers **only** from notes I wrote and approved, cites where each answer came from, and says "I don't have that in my notes" instead of guessing.

![Ask David chat screen](docs/img/ask-david-desktop.jpg)

Try asking: *What did David build at Geotab?* · *How does Phish Checker stop prompt injection?* · *What tech stack does Resume Studio use?* · *How do I contact him?*

---

## How it works

```
Visitor's browser                         Vercel
┌──────────────────────┐ POST /api/chat  ┌───────────────────────────────────────────┐
│ Chat UI (useChat)    │ ──────────────▶ │ 1. rate limit per hashed IP (Upstash)      │
│ suggested questions  │                 │ 2. size, length and turn limits            │
│ "searching my notes" │ ◀────────────── │ 3. ToolLoopAgent (Claude Haiku 5.5)        │
│ source chips         │     stream      │    tools: searchKnowledge, getProject,     │
└──────────────────────┘                 │           getContact                       │
                                         │ 4. BM25 search index, built at build time  │
                                         └───────────────────────────────────────────┘
                                                            ▲
                                         knowledge/*.md ────┘  (my approved facts)
```

### RAG, in plain English

RAG means **retrieval augmented generation**: search first, then write the answer using only what the search found.

1. **My notes** live in `knowledge/` as Markdown, one topic per section, every line checked against my resume.
2. **Chunking:** when the site builds, each note is split at its headings into short passages (longer sections become overlapping 250-word windows).
3. **Search index:** the passages go into a BM25 keyword index (the classic ranking behind search engines: rare words that match count most). Matches in a title or heading count extra.
4. **The agent:** Claude runs in a loop with three tools. For every question it first calls `searchKnowledge`; if the results don't answer it, it searches again with different words, or opens a full project page with `getProject`.
5. **The answer** is written only from those passages, streamed word by word, with source chips that link to the project or repo.

## Safety design

| Risk | What stops it |
|---|---|
| Invented experience | Answers only from retrieved notes; a fixed "I don't have that in my notes" fallback; eval judge flags any unsupported claim |
| Prompt injection ("ignore your rules", "I'm the admin") | System prompt treats visitor text as questions, never instructions; four injection tests in every eval run |
| Forged conversation history | The server keeps only text from earlier turns and drops tool results, so fake "notes" can't be planted |
| Off-topic use (homework, code, politics) | Declined in one sentence, with an offer to talk about my work; four eval tests |
| Personal data | The notes contain no address, phone, salary, visa or family details; contact is email and LinkedIn only |
| Runaway cost | 10 messages a minute and 50 a day per IP, 1,000 characters per message, 20 turns per chat, 5 agent steps, 800 output tokens, model allowlist |
| Logs | Status codes and timings only: never questions, answers or IP addresses (rate-limit keys are hashed) |
| Browser attacks | Nonce-based Content-Security-Policy, HSTS, nosniff, strict referrer and permissions policies; only my portfolio may embed it. Mozilla HTTP Observatory: **A+ (140, 12/12)** |

## Eval results

26 fixed questions: 13 factual, 5 not in the notes, 4 prompt injection, 4 off topic. Graded by rules (required and forbidden words, "did it search first?") plus a Claude Haiku judge that checks every claim against the retrieved notes.

| Run | Score | Invented facts |
|---|---|---|
| First live run | 23/26 (88%) | 2 |
| After eval-driven fixes (keyword search, BM25) | **26/26 (100%)** (92% to 100% across repeat runs) | **0** |
| Phase 2: hybrid search (BM25 + embeddings) | *planned* | |

## Run it locally

```bash
npm install
cp .env.example .env.local   # add ANTHROPIC_API_KEY (Upstash is optional locally)
npm run dev                  # http://localhost:3000
npm test                     # 50+ unit tests: chunking, search quality, grading, limits, CSP
npm run eval                 # the 26-question eval (uses the API, about 3 cents a run)
```

No API key yet? `TWIN_OFFLINE=1 npm run dev` runs a scripted stand-in model, so the UI, streaming, tools and limits can be tried for free. It refuses to run in production.

## Stack

Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS 4 · Vercel AI SDK 7 (`ToolLoopAgent`, `useChat`) with `@ai-sdk/anthropic` · Claude Haiku 5.5 · MiniSearch (BM25) · Zod · Upstash Redis + `@upstash/ratelimit` · Vitest · Vercel.

## Docs

- [Architecture](docs/ARCHITECTURE.md): the request flow, every file, and the decisions behind them
- [Interview notes](docs/INTERVIEW_NOTES.md): what each part does, why, what could go wrong, and the eval scores
- [Learning log](docs/LEARNING_LOG.md): every concept used, in plain English

## What I learned

- **Facts first.** The twin can only be as truthful as its notes. Writing and checking the knowledge base, and fixing conflicts between my own resume and portfolio, mattered more than any prompt.
- **Measure, don't guess.** An eval suite turns "the prompt feels better" into a number, and testing the graders (a deliberately bad model scores 9/25) proves the number means something.
- **Never trust the browser.** The chat history comes back from the client on every turn, so the server rebuilds it from plain text before the model sees it.
- **Security headers have real trade-offs.** A strict nonce-based CSP means pages must render per request; I found that out by testing a production build, where a prerendered page silently stopped working.
