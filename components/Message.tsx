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
    // Show "phishchecker.org" rather than "https://phishchecker.org/".
    const shown = piece.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "");
    return (
      <a key={i} href={href} target={href.startsWith("http") ? "_blank" : undefined} rel="noopener noreferrer">
        {shown}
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

const BULLET = /^\s*(?:[-*•]|\d+[.)])\s+/;

/**
 * Minimal formatting for plain-text answers: paragraphs, "- " and "1." lists, and **bold**.
 * A list may follow an intro line in the same block ("The main pieces were:\n- ...").
 */
function Formatted({ text, caret }: { text: string; caret?: boolean }) {
  const blocks = text.trim().split(/\n{2,}/);
  return (
    <>
      {blocks.map((block, i) => {
        const tail = caret && i === blocks.length - 1 ? <span className="caret" aria-hidden="true" /> : null;
        const lines = block.split("\n").filter((l) => l.trim());
        const firstItem = lines.findIndex((l) => BULLET.test(l));
        if (firstItem >= 0 && lines.slice(firstItem).every((l) => BULLET.test(l))) {
          const intro = lines.slice(0, firstItem).join(" ");
          const items = lines.slice(firstItem);
          const ordered = /^\s*\d/.test(items[0]);
          const List = ordered ? "ol" : "ul";
          return (
            <Fragment key={i}>
              {intro && <p>{inline(intro)}</p>}
              <List>
                {items.map((l, j) => (
                  <li key={j}>
                    {inline(l.replace(BULLET, ""))}
                    {j === items.length - 1 && tail}
                  </li>
                ))}
              </List>
            </Fragment>
          );
        }
        return (
          <p key={i}>
            {inline(lines.join("\n"))}
            {tail}
          </p>
        );
      })}
    </>
  );
}

function runningTool(message: TwinUIMessage): string | null {
  // The latest tool that is still running, in plain words.
  for (let i = message.parts.length - 1; i >= 0; i--) {
    const p = message.parts[i];
    const running = "state" in p && (p.state === "input-streaming" || p.state === "input-available");
    if (!running) continue;
    if (p.type === "tool-searchKnowledge") return p.input?.query ? `Searching my notes for “${p.input.query}”` : "Searching my notes";
    if (p.type === "tool-getProject") return "Opening the project notes";
    if (p.type === "tool-getContact") return "Getting David's contact details";
  }
  return null;
}

/** Three dots while the twin is thinking, in the twin's own row. */
export function Thinking({ label }: { label?: string }) {
  return (
    <div className="row bot">
      <Avatar />
      <div className="col">
        <div className={label ? "status" : "typing"} role="status">
          <span className="dots" aria-hidden="true">
            <i />
            <i />
            <i />
          </span>
          {label ? <span>{label}</span> : <span className="sr-only">David&rsquo;s twin is thinking</span>}
        </div>
      </div>
    </div>
  );
}

/** David's photo: the twin speaks for a real person, so it shows him rather than a robot. */
export function Avatar({ size = "sm" }: { size?: "sm" | "lg" }) {
  // eslint-disable-next-line @next/next/no-img-element -- a 10 KB local photo; no optimisation needed
  return <img className={`avatar ${size}`} src="/david.jpg" alt="" width={size === "lg" ? 56 : 30} height={size === "lg" ? 56 : 30} />;
}

export function Message({ message, streaming }: { message: TwinUIMessage; streaming: boolean }) {
  const text = message.parts
    .filter((p) => p.type === "text")
    .map((p) => p.text)
    .join("\n\n");

  if (message.role === "user") {
    return (
      <div className="row user">
        <p className="bubble">
          <span className="sr-only">You asked: </span>
          {text}
        </p>
      </div>
    );
  }

  const tool = streaming ? runningTool(message) : null;
  // Before the first word arrives, show the thinking state instead of an empty row.
  if (!text.trim()) return streaming ? <Thinking label={tool ?? undefined} /> : null;

  const sources = sourcesFromParts(message.parts);
  return (
    <article className="row bot" aria-label="Answer">
      <Avatar />
      <div className="col">
        <div className="body">
          <Formatted text={text} caret={streaming && !tool} />
        </div>
        {tool && (
          <p className="status">
            <span className="dots" aria-hidden="true">
              <i />
              <i />
              <i />
            </span>
            <span>{tool}</span>
          </p>
        )}
        {!streaming && <SourceChips sources={sources} />}
      </div>
    </article>
  );
}
