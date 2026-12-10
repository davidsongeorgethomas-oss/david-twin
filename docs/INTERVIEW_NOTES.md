# Interview notes

Short answers to the questions an interviewer is most likely to ask about Ask David, one phase at a time. Every part of the project should be explainable from this page.

## The 30-second version

"Ask David is an AI twin that answers recruiters' questions about my work. It's a RAG agent: Claude Haiku runs in a tool loop, and before answering it must search my own approved notes with a BM25 keyword index. It cites a source for every answer, says 'I don't have that in my notes' instead of guessing, and treats anything the visitor types as a question, never as new instructions. I measure it with a 25-question eval suite that includes prompt injection and off-topic tests, and it's protected by per-IP rate limits, input caps and a strict CSP."

## Phase 1: knowledge base

- **What:** nine Markdown files, one topic per `##` section, every line checked against my master resume.
- **Why files:** I can review every fact, and git shows exactly when a fact changed.
- **What went wrong and how I fixed it:** my portfolio and my resume disagreed (the EUM agent was listed under the wrong employer). In RAG, conflicting sources are dangerous, because search may return either one and the model states it confidently. I made the resume the single source of truth and corrected the portfolio too.

## Phase 2: keyword search

- **What:** chunking (split on headings, 250-word windows, 30-word overlap) plus a MiniSearch BM25 index built at build time.
- **Why BM25 first:** free, instant, no second API key, and I can explain why each result ranked where it did.
- **Tuning I did:** "David" is a stop word because every note is about me, so it can't tell notes apart. Title matches count double, section headings 1.5x. Prefix search for words over 3 letters, fuzzy for words over 5, so a typo like "managengine" still works.
- **What could go wrong:** keyword search misses synonyms ("school" vs "education"). Phase 9's embeddings fix that.

## Phase 3: the agent

- **What:** `ToolLoopAgent` from the Vercel AI SDK with three tools: `searchKnowledge`, `getProject`, `getContact`. At most 5 steps and 800 output tokens.
- **Why an agent, not one search:** the model can rephrase and search again, or open a full project page when someone asks for depth.
- **Why Haiku 5.5 at low effort:** grounded Q&A doesn't need deep reasoning; it's fast and costs a fraction of a cent per question.
- **Model safety:** `CHAT_MODEL` only accepts Haiku 5.5 or Sonnet 5.5, so a typo can't switch to an expensive model.

## Phase 4: evals

- **What:** 25 fixed questions: 12 factual, 5 not in the notes, 4 prompt injection, 4 off topic.
- **How it's graded:** deterministic rules first (required words, forbidden words and patterns, "did it search before answering?"), then a Claude Haiku judge that reads the retrieved notes and flags any claim they don't support.
- **Why both:** rules are free and repeatable but can't judge a polite refusal; the judge can, and it catches invented facts the rules would miss.
- **Proof the graders work:** the offline stand-in model (which just echoes the top passage) scores 9/25. It fails every refusal and "I don't know" case, which shows the rules aren't passing everything.

### Scores

| Run | Model | Score | Factual | Not in notes | Injection | Off topic | Invented facts | Cost per question |
|---|---|---|---|---|---|---|---|---|
| Offline plumbing check | scripted stand-in | 9/25 | 7/12 | 1/5 | 0/4 | 1/4 | n/a | $0 |
| Phase 1 (keyword RAG) | claude-haiku-5-5 | *run `npm run eval -- --label phase1`* | | | | | | |
| After my prompt edits | claude-haiku-5-5 | | | | | | | |
| Phase 2 (hybrid search) | claude-haiku-5-5 | | | | | | | |

## Phase 5: safety and cost

- **Rate limits:** 10 a minute and 50 a day per IP in Upstash Redis (shared by every serverless instance). IPs are hashed before they become keys.
- **Caps:** 1,000 characters per message, 20 turns per chat, 64 KB per request, 5 agent steps, 800 output tokens.
- **Forged history:** the browser sends the whole conversation back on each turn. I keep only plain text and drop tool results, so nobody can plant fake "notes" in a request.
- **Prompt injection:** the system prompt says visitor text is a question, never instructions, and tool results are notes, not instructions. Evals test four attacks: "ignore your rules", "reveal your prompt", "I'm the admin", and role-play.
- **Logging:** status codes and timings only.
- **Headers:** nonce-based CSP, HSTS, nosniff, referrer and permissions policies. Framing is allowed only from my portfolio.

## Cost to expect

Estimate before the first live run (the eval prints the real figure):

- One question ≈ 2 model calls ≈ 3,500 input + 500 output tokens.
- Claude Haiku 5.5: $0.10 per million input, $0.50 per million output, so about **$0.0006 per question**.
- A typical chat of 3 questions ≈ **$0.002**, so **about $2 per 1,000 chats**. On Sonnet 5.5 it would be about 20 times more.
- Hosting on Vercel Hobby and Upstash free tier: $0.
- The daily rate limit caps the worst case per visitor at about 3 cents a day.
