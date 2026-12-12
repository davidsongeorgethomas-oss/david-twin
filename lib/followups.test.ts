import { describe, expect, it } from "vitest";
import { pickFollowups } from "./followups";

describe("pickFollowups", () => {
  it("puts questions related to the last answer first and never repeats one already asked", () => {
    const next = pickFollowups(["How does Phish Checker stop prompt injection?"], ["Phish Checker"]);
    expect(next[0]).toBe("What tech stack does Phish Checker use?");
    expect(next).not.toContain("How does Phish Checker stop prompt injection?");
    expect(next).toHaveLength(3);
  });

  it("ignores case and punctuation when matching asked questions", () => {
    const next = pickFollowups(["what did david build at geotab"], ["Geotab service desk automations"]);
    expect(next).not.toContain("What did David build at Geotab?");
    expect(next[0]).toBe("Tell me about the EUM AI agent");
  });

  it("returns fewer when almost everything has been asked", () => {
    expect(pickFollowups([], [], 50).length).toBeGreaterThan(10);
  });
});
