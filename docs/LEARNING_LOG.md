# Learning log

Every concept used in this project, in plain English. One paragraph each. Added as we go.

---

## Phase 0: project setup

### Next.js (App Router)
Next.js is a framework on top of React. React draws the page in the browser; Next.js adds the parts around it: routing (a file at `app/page.tsx` becomes the home page), server code (a file at `app/api/chat/route.ts` becomes an API endpoint), and a build step that makes it fast in production. The "App Router" is the newer way of organising a Next.js app, where folders inside `app/` become URLs. We use it because Phish Checker uses the same stack, so it's one stack to know well.

### Git commits per phase
A commit is a saved snapshot of the project with a message. Committing after each phase means every step is reversible and the history tells the story of how the project was built, which is useful in an interview ("here is the commit where I added hybrid search, and the eval score before and after").

---

## Phase 1: the knowledge base

### Knowledge base
The set of documents the agent is allowed to answer from. Here it's plain Markdown files in `knowledge/`. Keeping them as files (not a database) means I can read, review and version every fact with git, and the corpus is small enough that no database is needed.

### Grounding
Making a model answer from supplied facts instead of from what it learned in training. A grounded answer can be traced back to a source. Grounding is the whole point of RAG: the model is good at writing, but the facts must come from my files.

### Frontmatter (metadata)
The block between `---` lines at the top of each Markdown file (`title`, `url`, `type`). It isn't shown to the model as prose; the code reads it so each search result can carry its source title and link. That's how the UI will show source chips and how the agent can cite where a fact came from.

### Hallucination
When a model states something confident but false, like an invented employer or number. For a twin that recruiters read, one hallucination is worse than ten "I don't know" answers. Defences in this project: approved facts only, a system prompt that forbids invention, a fixed "I don't have that in my notes" fallback, and evals that test for it.

### Why the knowledge files are written the way they are
Each file is split by `##` headings into short sections about one topic. Phase 2's chunker splits on those headings, so a clean section like "How it stops prompt injection" becomes one search result that answers exactly that question. Writing for retrieval is part of RAG quality: messy source text gives messy search results.

### Single source of truth
When two documents disagree (my portfolio said the EUM agent was a Give and Go project; my master resume says Geotab), the system needs one rule for who wins. Here it is `MASTER_RESUME.md`. In RAG, conflicting sources are dangerous: search might return either version, and the model will state whichever it got with full confidence. Fixing conflicts in the source files is far more reliable than hoping the prompt sorts them out.

---

## Phase 2: keyword search (the "R" in RAG)

### Retrieval
The first half of RAG. Before the model writes anything, code finds the few passages from my notes that are most likely to hold the answer, and only those go to the model. The model never sees the whole knowledge base, which keeps answers focused, cheap and traceable to a source.

### Chunking
Splitting documents into small passages so search can return the exact part that answers a question instead of a whole file. I split on `##` headings first, because a heading is a natural "one topic" boundary, then cut any section longer than 250 words into windows. Too big and a chunk drags in unrelated facts; too small and it loses the context that makes it make sense.

### Overlap
When a long section is cut into windows, each window repeats the last 30 words of the one before. Without overlap, a sentence that falls on the border is split in half and neither chunk contains the whole fact. Overlap costs a little duplicate text and buys you never losing a fact at a seam.

### BM25
The classic keyword ranking formula (used by search engines long before AI). A document scores higher when it contains the query's words often (term frequency), when those words are rare across all documents (inverse document frequency: "ManageEngine" is a stronger signal than "built"), and it is normalised for length so long chunks don't win just by being long. No AI and no API key needed.

### Stop words
Very common words ("what", "did", "the") that appear everywhere and so can't tell documents apart. I also made "David" a stop word, because every note is about me: a question like "What did David build at Geotab?" should be decided by "build" and "Geotab", not by my name.

### Boosting, prefix and fuzzy search
Boosting counts a match in the document title (x2) or section heading (x1.5) more than a match in the body. Prefix search lets "automat" find "automation". Fuzzy search tolerates small typos ("managengine"). Each is a dial: turn it up and you find more, but you also find more wrong things.

### Search index built at build time
Instead of reading and chunking the Markdown on every chat message, `scripts/build-index.ts` does it once when the site is built and saves the index as JSON. The API route just loads it. It runs automatically before `dev` and `build`, so the index can never be older than the notes.

### MiniSearch
A small, dependency-free JavaScript library that implements BM25 full-text search in memory. It's a good fit because my corpus is tiny (under 50 chunks): no search server or database needed, and the whole index is a few kilobytes of JSON.

### Tool (and Zod schemas)
A function the model is allowed to call. It has a name, a description the model reads to decide when to call it, and an input schema written with Zod (`{ query: string, 2 to 200 characters }`). The AI SDK turns the schema into JSON Schema for the model and validates every call against it, so a malformed call is rejected before my code runs.

### Unit tests and test-first
Small automated checks that one piece of code does what it should. The chunker tests were written before the chunker, as a precise spec: "a 600-word section becomes 3 windows starting at words 0, 220 and 440". The search tests use my real notes and real recruiter questions, so they also measure retrieval quality: if I edit a knowledge file and the Geotab question stops finding the Geotab note, a test fails.
