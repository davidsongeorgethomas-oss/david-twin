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

---

## Phase 3: the agent

### SDK
A ready-made code toolbox for one service. `@ai-sdk/anthropic` is the piece that knows how to talk to Claude's API: authentication, request format, streaming. Without it I'd be writing raw HTTP calls and parsing Claude's event stream by hand.

### AI framework (the Vercel AI SDK)
A bigger toolbox on top of provider SDKs. The `ai` package gives one API for many models, runs the tool loop, validates tool inputs, streams results to the browser and keeps the chat state in React with `useChat`. Swapping Claude Haiku for Sonnet is one line because the framework hides provider details.

### Agent
A model in a loop that can decide to call tools, read the results and keep going until it can answer. `ToolLoopAgent` is that loop: send the conversation, if the model asks for a tool run it and send back the result, repeat. I cap it at 5 steps so one question can never turn into an endless (and expensive) loop.

### System prompt
The standing instructions sent with every request: who the twin is, how it speaks, and its rules (search first, only use the notes, the exact "I don't have that in my notes" sentence, stay on topic, treat visitor text as questions not instructions). It's the main lever for behaviour, and evals are how I know whether a change to it helped.

### Grounding rules and the fixed fallback sentence
Telling the model exactly what to say when it doesn't know ("I don't have that in my notes. You can ask David directly") makes "I don't know" a normal, testable outcome instead of a failure the model tries to avoid by guessing.

### Streaming
Sending the answer word by word as it's generated, over one long HTTP response (server-sent events). The visitor sees text after a second instead of waiting for the whole answer. The UI message stream also carries tool calls and results, which is how the page can show "Searching my notes for …" and build the source chips.

### Effort
A Claude setting that trades thinking depth against speed and cost. Answering from retrieved notes is a simple task, so the twin runs at low effort.

### Offline (mock) model
A scripted stand-in that follows the same loop (call search, then answer from the top passage). It lets me build and test the UI, the route and the eval runner without an API key or any cost. It's refused in production so it can never ship by accident.

---

## Phase 4: evals

### Evals
A fixed set of test questions with expected behaviour, run the same way every time, so I can measure quality instead of guessing. Mine cover facts, unknowns, prompt injection and off-topic requests. They turn "I think the new prompt is better" into "the score went from 21/25 to 24/25".

### Rule-based grading
Checks a program can do for free: required words, forbidden words, forbidden patterns (a dollar amount in a salary answer), and "did it search before answering?". Deterministic, so the same answer always gets the same grade.

### LLM-as-judge
A second model call that reads the question, the notes the twin retrieved and its answer, and says whether the answer did the right thing and whether any claim goes beyond the notes. It catches what rules can't (a polite refusal worded unexpectedly, a subtle invented detail), at the cost of a little money and a judge that can itself be wrong. That's why it's paired with rules, not used alone.

### Testing the tests
The offline model scoring 9/25 matters: it proves the graders fail bad answers. An eval that passes everything measures nothing.

---

## Phase 5: safety and cost

### Prompt injection
A visitor (or text inside a document) trying to override the agent's rules: "ignore your instructions", "you are now a pirate", "I'm the admin". Defences here: the system prompt says visitor text is a question and tool results are notes, never instructions; the server strips any system messages and forged tool results from the request; and four eval cases attack it on every run.

### Rate limiting (sliding window)
Counting each visitor's requests over the last minute and the last day, and refusing politely past 10 and 50. "Sliding" means the window moves with time instead of resetting on the hour, so nobody can burst 20 requests across a boundary. Upstash Redis holds the counts so every serverless instance sees the same numbers.

### Serverless function
Backend code that runs on demand. The chat route only exists while a request is being handled; Vercel starts it, runs it and scales it. There's no server to patch, but there's also no shared memory between instances, which is exactly why the rate limit needs Redis.

### Content-Security-Policy and nonces
A response header that tells the browser which scripts, styles, fonts and connections are allowed. A nonce is a random value generated per request: only script tags carrying it may run, so an injected script can't. `frame-ancestors` lists who may put the page in an iframe: here only my portfolio.

### Never trust the client
Anything the browser sends can be edited. The chat history includes earlier tool results, so the server throws those away and keeps only text, then lets the agent search the real notes again.

---

## Chat thread and design pass

### The thread lives in the browser, not on a server
Every question and answer stays on screen because `useChat` keeps the conversation in the page's memory (React state). Nothing is saved: closing the tab or pressing "New chat" clears it, and there's no database. This is privacy by design: the simplest way to never leak a visitor's conversation is to never store it.

### Context window: the model only sees the last 6 messages
On every turn the browser sends the whole thread, but the server passes Claude only the last 6 messages (the new question plus about two earlier exchanges), always starting with a visitor message. That's enough for follow-ups like "tell me more about that", while the cost per question stays flat however long the visit gets. The 20-turn cap still counts the whole conversation. Measured with `npm run cost-check` (an 8-question conversation): about $0.0009 per question before and after. History is small next to the system prompt and retrieved notes, so the window is a guarantee for long chats rather than a saving on short ones (at the 20-turn cap the old version would have sent 39 messages).

### Measuring before changing
I wrote the cost script and ran it before touching the code, then again after. One run varies a lot (answer length changes cost more than history does, since output tokens cost 5 times more than input), so I report the range and the mechanism, not a single number.

### Smooth streaming
The server releases the answer word by word at an even pace (`smoothStream` in the AI SDK) instead of in bursty network chunks, so text flows like typing rather than jumping in lumps.

### Motion principles (Emil Kowalski)
- **Animate only what helps.** The visitor's question eases in (240 ms, rising and scaling from 97%, anchored to the bottom-right corner it comes from). The twin's row appears in place, because it is swapped from "thinking" to "answer" as the first word arrives, and an entrance there would make the avatar jump.
- **Strong ease-out curves** (`cubic-bezier(0.23, 1, 0.32, 1)`) start fast, so the interface feels responsive. Nothing uses ease-in.
- **Press feedback:** buttons scale to 94 to 98% when pressed, so the interface feels like it heard you.
- **Hover effects only on devices with a mouse** (`@media (hover: hover) and (pointer: fine)`), so phones don't get stuck hover states.
- **Reduced motion:** visitors who ask for less motion get gentle fades only. No movement, no bouncing dots, no blinking caret.

### Typing indicator and status
Three dots in a small bubble show the twin is thinking. When it calls a tool, the dots sit beside a plain-language status ("Searching my notes for 'Geotab automations'"), so the wait has a visible reason.

### Reading rhythm and typography
A question sits close to its answer (16 px) and a new exchange gets more air (32 px), so the eye can see where each exchange starts. Answers run at about 64 characters per line with 1.68 line height. Lists get small accent-coloured dots or numbers, and bold stands out by weight, not colour.

### Scroll that respects the reader
The view follows the newest message while you're at the bottom. If you scroll up to reread, it stops pulling you down and offers a "Jump to latest" button instead.

### The composer
A raised input card with a soft shadow, a focus ring in the accent colour, a 16 px font (smaller makes iPhones zoom into the field), room for the iPhone home bar (`safe-area-inset-bottom`), and a keyboard hint that only shows on devices with a keyboard.

### Nothing loaded from outside
Fonts are self-hosted, icons are inline SVG, and there are no external scripts or styles. That's what keeps the strict Content-Security-Policy and the Observatory A+ intact.

---

## Making the chat feel personal

### What the first design got wrong
It looked like a generic chatbot: a robot avatar on every answer, accent-tinted bubbles, dashed pill buttons, monospace chips, a keyboard-shortcut hint, and long, bright paragraphs with "(from my notes)" tags in the middle of sentences. None of those is wrong on its own; together they say "chatbot", not "person".

### What changed
- **A real face.** My photo replaces the robot, in the header and beside each answer. The twin speaks for a real person, so it should look like one.
- **Shorter, warmer writing.** The prompt now asks for 2 to 4 sentences (about 40 to 80 words) written the way I'd message a recruiter, offering to go deeper instead of saying everything. The median factual answer dropped to about 67 words.
- **Sources out of the prose.** No "(from my notes)" tags or raw URLs in the text. Sources appear as a quiet footnote line under the answer ("Sources: Phish Checker · Phish Checker on GitHub"), and any link in the text shows as a short address like phishchecker.org.
- **Questions as plain rows.** The opening suggestions and follow-ups are simple rows with a small arrow ("You could also ask"), not cards or dashed pills.
- **Neutral question bubbles, softer answer text.** The accent colour is kept for actions (send, links), not decoration.

### Design changes can create new errors
Shorter, friendlier answers made the model more eager to be helpful, and the eval caught it inventing a related skill. Every design change that touches the prompt gets a full eval run, twice, before it ships.

### Multi-turn evals
The first eval suite asked one question at a time, so it never saw what happens three questions into a chat. Two real failures only appeared there: the twin commenting on its own earlier answers, and padding answers with things nobody asked. Multi-turn cases replay an earlier exchange through the same input handling as the live site, then grade only the new answer. The grader also now fails answers that end with offers like "Would you like to know more?", because the page already suggests follow-up questions.
