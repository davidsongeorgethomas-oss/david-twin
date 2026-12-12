/** The projects the getProject tool can return. Each must exist as knowledge/projects/<slug>.md. */
export const PROJECT_SLUGS = [
  "phish-checker",
  "resume-studio",
  "geotab-automations",
  "eum-ai-agent",
  "portfolio",
  "ask-david",
] as const;

export type ProjectSlug = (typeof PROJECT_SLUGS)[number];

export type ProjectPage = { title: string; url: string; repo?: string; body: string };

export type ProjectsFile = Record<ProjectSlug, ProjectPage>;
