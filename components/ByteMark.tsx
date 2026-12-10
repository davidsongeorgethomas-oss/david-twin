/** Byte, the portfolio's security robot, drawn as a small line mark (head, antenna, eyes). */
export function ByteMark({ size = 26 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" fill="none" aria-hidden="true">
      <path d="M16 3.5v4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      <circle cx="16" cy="3.2" r="1.6" fill="currentColor" />
      <rect x="5" y="8" width="22" height="17" rx="6" stroke="currentColor" strokeWidth="1.8" />
      <circle cx="12" cy="16" r="2.2" fill="currentColor" />
      <circle cx="20" cy="16" r="2.2" fill="currentColor" />
      <path d="M13 21.2h6" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" opacity=".6" />
      <path d="M3 14.5v4M29 14.5v4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}
