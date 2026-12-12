# Deploy checklist (phases 7 and 8)

Everything up to here runs locally. These steps create accounts, keys and public URLs, so David does them (or approves each one).

## 1. Anthropic key and spend limit

1. In the Claude Console, create a new API key just for this project (name it `ask-david`). A separate key means it can be revoked without touching Phish Checker or Resume Studio.
2. **Set a monthly spend limit** for the workspace (for example $5). At about $2 per 1,000 chats, that's plenty.
3. Put the key in `david-twin/.env.local` as `ANTHROPIC_API_KEY=...` (this file is git-ignored). Never paste it in chat.

## 2. First live eval (before deploying)

```bash
npm run eval -- --label phase1
```

Costs about 3 cents. Copy the score into `docs/INTERVIEW_NOTES.md` and the README table. Target: 90% or higher, with zero invented facts. If it falls short, read the failures in `evals/results/phase1.md`, refine `lib/prompt.ts`, and run again with `--label prompt-v2`.

## 3. GitHub repo

Create `davidsongeorgethomas-oss/david-twin` (public) at github.com/new, with no README (this repo has one). Then:

```bash
git remote add origin https://github.com/davidsongeorgethomas-oss/david-twin.git
git push -u origin main
```

## 4. Vercel project

1. vercel.com/new → import `david-twin` (framework: Next.js; no settings to change).
2. Storage → add **Upstash Redis** (free plan) and connect it to the project. It adds the `KV_REST_API_URL` / `KV_REST_API_TOKEN` variables, which `lib/ratelimit.ts` reads.
3. Settings → Environment Variables (Production):
   - `ANTHROPIC_API_KEY` = the new key, marked **Secret**
   - `CHAT_MODEL` = `claude-haiku-5-5`
4. Deploy, then open the `.vercel.app` URL and ask the four suggested questions.

## 5. Subdomain

Project → Settings → Domains → add `ask.davidsongeorgethomas.com`.

`davidsongeorgethomas.com` was bought through Vercel, so its DNS is already hosted by Vercel and the subdomain should verify by itself. If Vercel asks for a record, it will be:

| Type | Name | Value |
|---|---|---|
| CNAME | `ask` | `cname.vercel-dns.com` |

Then check: https://ask.davidsongeorgethomas.com loads, and https://securityheaders.com or the Mozilla HTTP Observatory shows the CSP and HSTS.

## 6. Test the live site

```bash
# against production, from the repo
npm run eval -- --label live
```

(The eval calls the agent directly, so it tests the same code with the production prompt and model.) Also try two of the injection questions by hand in the browser.

## 7. Portfolio (phase 8)

The portfolio change is ready on the local branch `feat/ask-david` in `~/portfolio` (commit "feat: Byte opens Ask David"). Once the twin is live:

```bash
cd ~/portfolio
git checkout main && git merge feat/ask-david
npx --no-install vercel deploy --yes          # preview: click Byte, ask a question
npx --no-install vercel deploy --prod --yes
git push origin main
```

Then re-run the Mozilla HTTP Observatory on davidsongeorgethomas.com: it should stay A+ (the only CSP change is `frame-src https://ask.davidsongeorgethomas.com`).

## 8. Phase 9 (hybrid search)

Needs a Voyage AI API key (Anthropic's recommended embeddings partner). Phase 9 adds the embeddings, a cosine similarity function and reciprocal rank fusion with the BM25 results, then re-runs the evals to compare.
