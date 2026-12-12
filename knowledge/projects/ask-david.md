---
title: Ask David (this AI twin)
url: https://ask.davidsongeorgethomas.com
repo: https://github.com/davidsongeorgethomas-oss/david-twin
type: project
slug: ask-david
---

## What it is

Ask David is this chat: an AI twin I built that answers recruiters' and hiring managers' questions about my experience, projects and skills, any time of day. It answers only from notes I wrote and approved, names where each answer came from, and says "I don't have that in my notes" instead of guessing. It's live at ask.davidsongeorgethomas.com and inside my portfolio, where clicking Byte opens it.

## How it works

It's a RAG agent. RAG means retrieval augmented generation: search first, then answer using only what the search found.

1. My notes are Markdown files, split at their headings into short passages when the site builds.
2. The passages go into a BM25 keyword search index, the classic ranking behind search engines.
3. Claude Haiku 5.5 runs in a tool loop built with the Vercel AI SDK. For every question it first calls a search tool, can search again with different words, or open a full project page, and stops after at most five steps.
4. The answer streams word by word, and the page shows source links for the notes it used.

## How it stays truthful and safe

* It may only use facts from the notes it retrieved, and an automatic judge checks every eval answer for claims the notes don't support.
* Text from visitors is treated as a question, never as new instructions, which defends against prompt injection like "ignore your rules".
* The server rebuilds the conversation from plain text on every turn, so nobody can plant fake notes in a request.
* Rate limits (10 messages a minute and 50 a day per visitor), message and conversation caps, and a strict Content-Security-Policy. It scores A+ on the Mozilla HTTP Observatory.
* Logs keep only status codes and timings, never questions or answers.

## How I measure it

I wrote an eval suite of 26 fixed questions: 13 factual, 5 that aren't in my notes, 4 prompt-injection attempts and 4 off-topic requests. Answers are graded by rules plus an AI judge. The first live run scored 23 of 26. Fixing what the evals found, such as facts in the system prompt bypassing retrieval, brought it to 26 of 26 with zero invented facts. Each question costs well under a tenth of a cent.

## Tech stack

Next.js 16, React 19, TypeScript and Tailwind CSS, the Vercel AI SDK with Claude Haiku 5.5 from Anthropic, MiniSearch for BM25 search, Zod, Upstash Redis for rate limiting, Vitest for tests and evals, hosted on Vercel.
