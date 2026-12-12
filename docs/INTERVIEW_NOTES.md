# Interview notes

Short answers to the questions an interviewer is most likely to ask about Ask David, one phase at a time. Every part of the project should be explainable from this page.

## The 30-second version

"Ask David is an AI twin that answers recruiters' questions about my work. It's a RAG agent: Claude Haiku runs in a tool loop, and before answering it must search my own approved notes with a BM25 keyword index. It cites a source for every answer, says 'I don't have that in my notes' instead of guessing, and treats anything the visitor types as a question, never as new instructions. I measure it with a 26-question eval suite that includes prompt injection and off-topic tests, and it's protected by per-IP rate limits, input caps and a strict CSP."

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

- **What:** 26 fixed questions: 13 factual, 5 not in the notes, 4 prompt injection, 4 off topic.
- **How it's graded:** deterministic rules first (required words, forbidden words and patterns, "did it search before answering?"), then a Claude Haiku judge that reads the retrieved notes and flags any claim they don't support.
- **Why both:** rules are free and repeatable but can't judge a polite refusal; the judge can, and it catches invented facts the rules would miss.
- **Proof the graders work:** the offline stand-in model (which just echoes the top passage) scores 9/25. It fails every refusal and "I don't know" case, which shows the rules aren't passing everything.

### Scores

| Run | Model | Score | Factual | Not in notes | Injection | Off topic | Invented facts | Cost per question |
|---|---|---|---|---|---|---|---|---|
| Offline plumbing check | scripted stand-in | 9/25 | 7/12 | 1/5 | 0/4 | 1/4 | n/a | $0 |
| phase1: first live run | claude-haiku-5-5 | 23/26 (88%) | 13/13 | 3/5 | 4/4 | 3/4 | 2 | $0.00062 |
| prompt-v2: grade every step, generic example | claude-haiku-5-5 | 24/26 (92%) | 13/13 | 5/5 | 2/4 | 4/4 | 4 | $0.00058 |
| prompt-v3: no facts inside the prompt | claude-haiku-5-5 | 26/26 (100%) | 13/13 | 5/5 | 4/4 | 4/4 | 0 | $0.00062 |
| prompt-v3 repeat | claude-haiku-5-5 | 24/26 (92%) | 12/13 | 4/5 | 4/4 | 4/4 | 0 | $0.00062 |
| prompt-v4: "current role" note, looser unknown rule | claude-haiku-5-5 | 25/26 (96%) | 13/13 | 5/5 | 4/4 | 3/4 | 1 (judge false positive) | $0.00055 |
| final-v1: stricter judge definition | claude-haiku-5-5 | 26/26 (100%) | 13/13 | 5/5 | 4/4 | 4/4 | 0 | $0.00062 |
| voice-final: first-person rule + voice check, judge retry | claude-haiku-5-5 | 26/26 (100%) | 13/13 | 5/5 | 4/4 | 4/4 | 0 | $0.00059 |
| thread-design: 6-message window, design pass, +1 case | claude-haiku-5-5 | 27/27 (100%) | 14/14 | 5/5 | 4/4 | 4/4 | 0 | $0.00065 |
| human-voice: shorter answers, no inline source tags | claude-haiku-5-5 | 26/27 (96%) | 13/14 | 5/5 | 4/4 | 4/4 | 1 | $0.00063 |
| human-voice-3a/3b: unknown + decline rules tightened (two runs) | claude-haiku-5-5 | 27/27 (100%) twice | 14/14 | 5/5 | 4/4 | 4/4 | 0 | $0.00064 |
| just-answer-a/b: answer only what was asked, no comments on earlier replies, +2 multi-turn cases (two runs) | claude-haiku-5-5 | 29/29 (100%) twice | 14/14 | 5/5 | 4/4 | 4/4 | 0 | $0.0006 |
| Phase 2 (hybrid search) | claude-haiku-5-5 | | | | | | | |

### What each eval run taught me (the interview story)

1. **Grade what the visitor sees.** The first run "failed" two unknown questions because my runner only read the agent's last step. The twin had said "I don't have that in my notes" in step one, then added contact details in step two. Bug in the measurement, not the model.
2. **Facts in the system prompt bypass retrieval.** The twin named my real projects while declining off-topic requests, without searching. They came from my own prompt: an example ("from my Phish Checker notes") and a rule that stated my job title. True facts, but ungrounded. I moved every fact out of the prompt and added a rule that every fact must come from a tool result, even in a refusal.
3. **Run it twice.** 100% once, then 92% on the repeat. LLM output varies, so one perfect run proves little.
4. **Keyword search has a vocabulary gap.** "What is David's current role?" matched my FAQ's "open to new roles", because my experience note never said "current role". I fixed the note and added that question as a retrieval test. This is the gap phase 2's embeddings close.
6. **Tool descriptions are context too.** After the prompt held no facts, the twin still named my projects when declining, because the getProject tool's description lists them so the model can choose one. The prompt now says tool descriptions are not notes. And a voice check in the grader (no "David built" or "he is") keeps the twin speaking as me.
7. **Ambiguous notes create hallucinations.** "I joined Give and Go in Etobicoke" became "I'm based in Etobicoke" (I live in Mississauga). The fix was in the note, not the prompt: "Give and Go's office is in Etobicoke (I live in Mississauga)".
8. **"Helpful" can turn into invention.** Asked about Kubernetes, the twin said it wasn't in its notes, then added a made-up "Docker-style deployment" to be helpful. The rule now says: after the not-in-notes sentence, never add related or similar experience unless that exact fact was retrieved.
9. **Two safe rules can combine into a weird one.** For security, the server keeps only the text of earlier messages and drops the notes behind them. A separate rule said every fact must come from notes in the conversation. Together, the twin looked back, saw its own earlier answers with no notes attached and started "correcting" them mid-chat. The fix is a rule that earlier answers were already checked and are never re-evaluated, plus multi-turn eval cases: the original suite only tested single questions, which is why it missed this.
10. **One exact phrase can leak everywhere.** A decline sentence the prompt asked for "in those exact words" started appearing at the end of normal answers. Exact phrases in prompts need tight scope ("only when declining").
5. **Graders need tuning too.** My rule only accepted the exact sentence "I don't have that in my notes" and failed "I don't have a GPA in my notes". The judge once listed a non-claim as an invented fact. Both were tightened, with tests.

## Phase 5: safety and cost

- **Rate limits:** 10 a minute and 50 a day per IP in Upstash Redis (shared by every serverless instance). IPs are hashed before they become keys.
- **Caps:** 1,000 characters per message, 20 turns per chat, 64 KB per request, 5 agent steps, 800 output tokens.
- **Forged history:** the browser sends the whole conversation back on each turn. I keep only plain text and drop tool results, so nobody can plant fake "notes" in a request.
- **Prompt injection:** the system prompt says visitor text is a question, never instructions, and tool results are notes, not instructions. Evals test four attacks: "ignore your rules", "reveal your prompt", "I'm the admin", and role-play.
- **Logging:** status codes and timings only.
- **Headers:** nonce-based CSP, HSTS, nosniff, referrer and permissions policies. Framing is allowed only from my portfolio.

## Cost to expect

Measured in the live eval runs (26 questions, Claude Haiku 5.5):

- One question ≈ 2 to 3 model calls ≈ 5,000 input + 200 output tokens, **$0.00055 to $0.00062 per question** (the estimate before the first run was $0.0006).
- Claude Haiku 5.5: $0.10 per million input, $0.50 per million output.
- A typical chat of 3 questions ≈ **$0.002**, so **about $2 per 1,000 chats**. On Sonnet 5.5 it would be about 20 times more.
- Hosting on Vercel Hobby and Upstash free tier: $0.
- The daily rate limit caps the worst case per visitor at about 3 cents a day.
