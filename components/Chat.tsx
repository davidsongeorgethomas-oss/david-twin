"use client";

import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport } from "ai";
import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import type { TwinUIMessage } from "@/lib/agent";
import { CONTACT } from "@/lib/contact";
import { pickFollowups } from "@/lib/followups";
import { LIMIT_MESSAGES, LIMITS } from "@/lib/limits";
import { sourcesFromParts } from "@/lib/sources";
import { ByteMark } from "./ByteMark";
import { Message, Thinking } from "./Message";
import { SuggestedQuestions } from "./SuggestedQuestions";

/** The API answers errors with { message }; anything else gets a calm generic line. */
function friendlyError(error: Error | undefined): string | null {
  if (!error) return null;
  try {
    const body = JSON.parse(error.message) as { message?: string };
    if (body.message) return body.message;
  } catch {
    /* not JSON */
  }
  return "Something went wrong on my side. Please try again, or contact David directly.";
}

export function Chat() {
  const { messages, sendMessage, status, stop, error, setMessages, clearError, regenerate } = useChat<TwinUIMessage>({
    transport: new DefaultChatTransport({ api: "/api/chat" }),
  });
  const [input, setInput] = useState("");
  const logRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  // True while the visitor is reading near the bottom; false once they scroll up.
  const pinned = useRef(true);
  const [showJump, setShowJump] = useState(false);

  const busy = status === "submitted" || status === "streaming";
  const turns = messages.filter((m) => m.role === "user").length;
  const outOfTurns = turns >= LIMITS.maxTurns;
  const tooLong = input.length > LIMITS.maxChars;
  const errorText = friendlyError(error);

  // Next-question chips under the latest finished answer.
  const last = messages.at(-1);
  const followups =
    !busy && !error && !outOfTurns && last?.role === "assistant"
      ? pickFollowups(
          messages
            .filter((m) => m.role === "user")
            .map((m) => m.parts.map((p) => (p.type === "text" ? p.text : "")).join(" ")),
          sourcesFromParts(last.parts, 10).map((s) => s.title),
        )
      : [];

  // Follow the conversation as it streams, unless the visitor has scrolled up to read.
  useEffect(() => {
    const el = logRef.current;
    if (!el) return;
    if (status === "submitted") pinned.current = true; // a new question always brings the view down
    if (pinned.current) el.scrollTo({ top: el.scrollHeight });
  }, [messages, status]);

  function onScroll() {
    const el = logRef.current;
    if (!el) return;
    const atBottom = el.scrollHeight - el.scrollTop - el.clientHeight < 80;
    pinned.current = atBottom;
    if (atBottom) setShowJump(false);
    else if (el.scrollHeight - el.scrollTop - el.clientHeight > 240) setShowJump(true);
  }

  function jumpToLatest() {
    const el = logRef.current;
    if (!el) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    pinned.current = true;
    setShowJump(false);
    el.scrollTo({ top: el.scrollHeight, behavior: reduce ? "auto" : "smooth" });
  }

  function ask(text: string) {
    const q = text.trim();
    if (!q || busy || outOfTurns || q.length > LIMITS.maxChars) return;
    if (error) clearError();
    sendMessage({ text: q });
    setInput("");
  }

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    ask(input);
  }

  function onKeyDown(e: KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      ask(input);
    }
  }

  function newChat() {
    stop();
    setMessages([]);
    setShowJump(false);
    pinned.current = true;
    if (error) clearError();
    inputRef.current?.focus();
  }

  return (
    <div className="shell">
      <header className="head">
        <div className="byte">
          <ByteMark />
        </div>
        <div>
          <h1>Ask David</h1>
          <p>An AI twin of Davidson George Thomas</p>
        </div>
        {messages.length > 0 && (
          <button type="button" className="ghost reset" onClick={newChat}>
            New chat
          </button>
        )}
      </header>

      <main
        className="log"
        ref={logRef}
        onScroll={onScroll}
        role="log"
        aria-live="polite"
        aria-busy={busy}
        aria-label="Conversation"
      >
        {messages.length === 0 ? (
          <section className="empty" aria-labelledby="hello">
            <h2 id="hello">Hi, I&rsquo;m David&rsquo;s AI twin.</h2>
            <p>
              Ask me about my work in IT and security automation, my projects like Phish Checker and Resume Studio, or
              how to reach me. I answer only from notes David wrote and approved.
            </p>
            <SuggestedQuestions onPick={ask} disabled={busy} />
          </section>
        ) : (
          <div className="thread">
            {messages.map((m, i) => (
              <Message key={m.id} message={m} streaming={busy && i === messages.length - 1 && m.role === "assistant"} />
            ))}
            {status === "submitted" && messages.at(-1)?.role === "user" && <Thinking />}
            {followups.length > 0 && (
              <ul className="next" aria-label="Suggested next questions">
                {followups.map((q) => (
                  <li key={q}>
                    <button type="button" onClick={() => ask(q)}>
                      {q}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}

        {errorText && (
          <div className="notice" role="alert">
            <p>{errorText}</p>
            <button type="button" className="ghost" onClick={() => regenerate()} disabled={busy}>
              Try again
            </button>
          </div>
        )}

        {outOfTurns && !busy && (
          <p className="notice">
            {LIMIT_MESSAGES.too_many_turns}{" "}
            <button type="button" className="ghost" onClick={newChat}>
              New chat
            </button>
          </p>
        )}
      </main>

      <form className="composer" onSubmit={onSubmit}>
        {showJump && (
          <button type="button" className="jump" onClick={jumpToLatest}>
            <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
              <path d="M7 2.5v9M7 11.5 3 7.5M7 11.5l4-4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            Jump to latest
          </button>
        )}
        <label htmlFor="q" className="sr-only">
          Your question for David&rsquo;s AI twin
        </label>
        <div className="field">
          <textarea
            id="q"
            ref={inputRef}
            rows={1}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={onKeyDown}
            placeholder={outOfTurns ? "Start a new chat to ask more" : "Ask about David's work, projects or skills"}
            disabled={outOfTurns}
            maxLength={LIMITS.maxChars + 200}
            aria-describedby="disclaimer"
            autoComplete="off"
          />
          {busy ? (
            <button type="button" className="send stop" onClick={stop} aria-label="Stop the answer">
              <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true">
                <rect x="2" y="2" width="10" height="10" rx="2" fill="currentColor" />
              </svg>
            </button>
          ) : (
            <button type="submit" className="send" disabled={!input.trim() || tooLong || outOfTurns} aria-label="Send question">
              <svg width="18" height="18" viewBox="0 0 18 18" fill="none" aria-hidden="true">
                <path d="M9 14.5V3.5M9 3.5 4.5 8M9 3.5 13.5 8" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>
          )}
        </div>
        <div className="meta">
          <p id="disclaimer" className="m-0">
            AI twin. Answers come from David&rsquo;s own notes and may be imperfect. For anything important,{" "}
            <a href={CONTACT.linkedin} target="_blank" rel="noopener noreferrer">
              contact David
            </a>
            .
          </p>
          {input.length > LIMITS.maxChars * 0.8 ? (
            <span className={`count${tooLong ? " over" : ""}`} aria-live="polite">
              {input.length}/{LIMITS.maxChars}
            </span>
          ) : (
            <span className="hint" aria-hidden="true">
              Enter to send · Shift+Enter for a new line
            </span>
          )}
        </div>
      </form>
    </div>
  );
}
