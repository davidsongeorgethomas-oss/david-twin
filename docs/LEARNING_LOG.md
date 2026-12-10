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
