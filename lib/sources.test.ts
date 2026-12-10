import { describe, expect, it } from "vitest";
import { sourcesFromParts } from "./sources";

const hit = (title: string, url: string, score: number) => ({ title, url, section: "", text: "", score });

describe("sourcesFromParts", () => {
  it("keeps only strong, unique search hits", () => {
    const parts = [
      {
        type: "tool-searchKnowledge",
        state: "output-available",
        output: {
          results: [
            hit("Phish Checker", "https://phishchecker.org", 10),
            hit("Phish Checker", "https://phishchecker.org", 9),
            hit("About David", "https://davidsongeorgethomas.com", 6),
            hit("Skills", "https://davidsongeorgethomas.com", 2), // below half of the best
          ],
        },
      },
    ];
    expect(sourcesFromParts(parts).map((s) => s.title)).toEqual(["Phish Checker", "About David"]);
  });

  it("adds project code links and LinkedIn, ignores unfinished tools", () => {
    const parts = [
      { type: "tool-searchKnowledge", state: "input-available" },
      {
        type: "tool-getProject",
        state: "output-available",
        output: { title: "Resume Studio", url: "https://getresumestudio.com", repo: "https://github.com/x/resume-studio" },
      },
      { type: "tool-getContact", state: "output-available", output: { linkedin: "https://www.linkedin.com/in/davidsongeorg/" } },
    ];
    expect(sourcesFromParts(parts).map((s) => s.title)).toEqual(["Resume Studio", "Resume Studio code", "LinkedIn"]);
  });

  it("never links to non-https urls", () => {
    const parts = [{ type: "tool-getProject", state: "output-available", output: { title: "X", url: "javascript:alert(1)" } }];
    expect(sourcesFromParts(parts)).toEqual([]);
  });
});
