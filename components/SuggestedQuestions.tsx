export const SUGGESTED_QUESTIONS = [
  "What did David build at Geotab?",
  "How does Phish Checker stop prompt injection?",
  "What tech stack does Resume Studio use?",
  "Is David open to new roles? How do I contact him?",
] as const;

export function SuggestedQuestions({ onPick, disabled }: { onPick: (q: string) => void; disabled?: boolean }) {
  return (
    <ul className="suggest" aria-label="Suggested questions">
      {SUGGESTED_QUESTIONS.map((q) => (
        <li key={q}>
          <button type="button" onClick={() => onPick(q)} disabled={disabled}>
            {q}
          </button>
        </li>
      ))}
    </ul>
  );
}
