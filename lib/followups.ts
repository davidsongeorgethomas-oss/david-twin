/**
 * Next-question suggestions shown under the latest answer, so a visitor can keep
 * exploring with one tap. Questions related to the sources of the last answer come
 * first; anything already asked is skipped.
 */
type Followup = { q: string; topics: string[] };

const POOL: Followup[] = [
  { q: "What did David build at Geotab?", topics: ["Geotab service desk automations", "Work experience"] },
  { q: "Tell me about the EUM AI agent", topics: ["EUM AI agent", "Work experience"] },
  { q: "What's David's current role?", topics: ["Work experience", "About David"] },
  { q: "How does Phish Checker stop prompt injection?", topics: ["Phish Checker"] },
  { q: "What tech stack does Phish Checker use?", topics: ["Phish Checker"] },
  { q: "How does Resume Studio avoid inventing experience?", topics: ["Resume Studio"] },
  { q: "What tech stack does Resume Studio use?", topics: ["Resume Studio"] },
  { q: "How is this AI twin built?", topics: ["Ask David (this AI twin)", "FAQ and contact"] },
  { q: "How do you test this twin's answers?", topics: ["Ask David (this AI twin)"] },
  { q: "What certifications does David have?", topics: ["Skills and education"] },
  { q: "How did David get into cybersecurity?", topics: ["David outside work", "About David"] },
  { q: "What does David do outside work?", topics: ["David outside work"] },
  { q: "How can I contact David?", topics: ["FAQ and contact"] },
];

const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9 ]/g, "").trim();

export function pickFollowups(asked: string[], lastSourceTitles: string[], count = 3): string[] {
  const done = new Set(asked.map(norm));
  const open = POOL.filter((f) => !done.has(norm(f.q)));
  const related = open.filter((f) => f.topics.some((t) => lastSourceTitles.includes(t)));
  const rest = open.filter((f) => !related.includes(f));
  return [...related, ...rest].slice(0, count).map((f) => f.q);
}
