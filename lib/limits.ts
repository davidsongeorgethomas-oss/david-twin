/** Shared by the browser (to warn early) and the API route (to enforce). */
export const LIMITS = {
  /** Longest single message a visitor can send. */
  maxChars: 1000,
  /** Visitor messages per conversation. */
  maxTurns: 20,
  /** Per IP: messages per minute and per day (Upstash sliding windows). */
  perMinute: 10,
  perDay: 50,
} as const;

/** The friendly messages the API returns, so the UI can show them as-is. */
export const LIMIT_MESSAGES = {
  rate_minute: "You're asking faster than I can keep up. Give it a minute and try again.",
  rate_day: "That's the daily limit for this chat. For more, email David or message him on LinkedIn.",
  too_long: `Please keep questions under ${1000} characters.`,
  too_many_turns: "This conversation has reached its limit. Start a new chat to keep going, or contact David directly.",
  bad_request: "Something about that request didn't look right. Please try again.",
  unavailable: "The twin is resting right now. Please try again later, or contact David directly.",
} as const;

export type LimitCode = keyof typeof LIMIT_MESSAGES;
