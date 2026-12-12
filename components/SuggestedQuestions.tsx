export const SUGGESTED_QUESTIONS = [
  "What did David build at Geotab?",
  "How does Phish Checker stop prompt injection?",
  "What tech stack does Resume Studio use?",
  "Is David open to new roles? How do I contact him?",
] as const;

/** Questions as plain, tappable rows: used for the opening suggestions and the follow-ups. */
export function QuestionList({
  questions,
  onPick,
  disabled,
  label,
  className = "",
}: {
  questions: readonly string[];
  onPick: (q: string) => void;
  disabled?: boolean;
  label: string;
  className?: string;
}) {
  return (
    <ul className={`qlist ${className}`} aria-label={label}>
      {questions.map((q) => (
        <li key={q}>
          <button type="button" onClick={() => onPick(q)} disabled={disabled}>
            <span>{q}</span>
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
              <path d="M3 8h9.5M8.5 4l4 4-4 4" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
        </li>
      ))}
    </ul>
  );
}

export function SuggestedQuestions({ onPick, disabled }: { onPick: (q: string) => void; disabled?: boolean }) {
  return <QuestionList questions={SUGGESTED_QUESTIONS} onPick={onPick} disabled={disabled} label="Suggested questions" />;
}
