import { Fragment, type ReactNode } from "react";
import type { TwinUIMessage } from "@/lib/agent";
import { sourcesFromParts } from "@/lib/sources";
import { SourceChips } from "./SourceChips";

const LINK = /(https?:\/\/[^\s<>()]+[^\s<>().,;:!?'"]|[\w.+-]+@[\w-]+\.[\w.-]+[a-z])/gi;

/** Turns URLs and email addresses into links. Builds React elements, never raw HTML. */
function linkify(text: string): ReactNode[] {
  return text.split(LINK).map((piece, i) => {
    if (i % 2 === 0) return <Fragment key={i}>{piece}</Fragment>;
    const href = piece.includes("@") && !piece.startsWith("http") ? `mailto:${piece}` : piece;
    return (
      <a key={i} href={href} target={href.startsWith("http") ? "_blank" : undefined} rel="noopener noreferrer">
        {piece}
      </a>
    );
  });
}

/** **bold** becomes <strong>; links inside it still work. */
function inline(text: string): ReactNode[] {
  return text
    .split(/\*\*(.+?)\*\*/g)
    .map((piece, i) =>
      i % 2 === 1 ? <strong key={i}>{linkify(piece)}</strong> : <Fragment key={i}>{linkify(piece)}</Fragment>,
    );
}

/** Minimal formatting for plain-text answers: paragraphs, "- " lists and **bold**. */
function Formatted({ text, caret }: { text: string; caret?: boolean }) {
  const blocks = text.trim().split(/\n{2,}/);
  return (
    <>
      {blocks.map((block, i) => {
        const tail = caret && i === blocks.length - 1 ? <span className="caret" aria-hidden="true" /> : null;
        const lines = block.split("\n");
        if (lines.every((l) => /^\s*[-*•]\s+/.test(l))) {
          return (
            <ul key={i}>
              {lines.map((l, j) => (
                <li key={j}>
                  {inline(l.replace(/^\s*[-*•]\s+/, ""))}
                  {j === lines.length - 1 && tail}
                </li>
              ))}
            </ul>
          );
        }
        return (
          <p key={i}>
            {inline(block)}
            {tail}
          </p>
        );
      })}
    </>
  );
}

function searchingLabel(message: TwinUIMessage): string | null {
  // Show the latest tool that is still running, in plain words.
  for (let i = message.parts.length - 1; i >= 0; i--) {
    const p = message.parts[i];
    if (p.type === "tool-searchKnowledge" && (p.state === "input-streaming" || p.state === "input-available")) {
      return p.input?.query ? `Searching my notes for “${p.input.query}”` : "Searching my notes";
    }
    if (p.type === "tool-getProject" && (p.state === "input-streaming" || p.state === "input-available")) {
      return "Opening the project notes";
    }
    if (p.type === "tool-getContact" && (p.state === "input-streaming" || p.state === "input-available")) {
      return "Getting David's contact details";
    }
  }
  return null;
}

export function Message({ message, streaming }: { message: TwinUIMessage; streaming: boolean }) {
  const text = message.parts
    .filter((p) => p.type === "text")
    .map((p) => p.text)
    .join("\n\n");

  if (message.role === "user") {
    return (
      <div className="msg user">
        <p className="bubble">
          <span className="sr-only">You asked: </span>
          {text}
        </p>
      </div>
    );
  }

  const status = streaming ? searchingLabel(message) : null;
  const sources = sourcesFromParts(message.parts);

  return (
    <article className="msg bot" aria-label="Answer">
      {status && (
        <p className="status">
          <span className="pulse" aria-hidden="true" />
          <span>{status}</span>
        </p>
      )}
      {text && (
        <div className="body">
          <Formatted text={text} caret={streaming && !status} />
        </div>
      )}
      {(!streaming || text) && <SourceChips sources={sources} />}
    </article>
  );
}
