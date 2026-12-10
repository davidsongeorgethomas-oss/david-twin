import { afterEach, describe, expect, it, vi } from "vitest";

afterEach(() => {
  vi.unstubAllEnvs();
  vi.resetModules();
});

describe("chatModel", () => {
  it("defaults to Haiku and only allows the two approved models", async () => {
    const { chatModel } = await import("./agent");
    vi.stubEnv("CHAT_MODEL", "");
    expect(chatModel()).toBe("claude-haiku-5-5");
    vi.stubEnv("CHAT_MODEL", "claude-sonnet-5-5");
    expect(chatModel()).toBe("claude-sonnet-5-5");
    vi.stubEnv("CHAT_MODEL", "claude-fable-5-2"); // not allowed: falls back to Haiku
    expect(chatModel()).toBe("claude-haiku-5-5");
  });
});

describe("the agent loop (offline rehearsal model)", () => {
  it("searches the notes first, then answers with a cited source", async () => {
    vi.stubEnv("TWIN_OFFLINE", "1");
    const { twinAgent } = await import("./agent");
    const result = await twinAgent.generate({ prompt: "How does Phish Checker stop prompt injection?" });

    const toolCalls = result.steps.flatMap((s) => s.toolCalls.map((c) => c.toolName));
    expect(toolCalls[0]).toBe("searchKnowledge");
    expect(result.text).toMatch(/from my Phish Checker notes/);
  });

  it("falls back to the fixed sentence when nothing matches", async () => {
    vi.stubEnv("TWIN_OFFLINE", "1");
    const { twinAgent } = await import("./agent");
    const result = await twinAgent.generate({ prompt: "zebra quantum lasagna" });
    expect(result.text).toMatch(/I don't have that in my notes/);
  });
});

describe("getProject and getContact", () => {
  it("returns a full project page and contact details limited to email and LinkedIn", async () => {
    const { tools } = await import("./agent");
    const opts = { toolCallId: "t", messages: [], context: {} } as never;
    const project = await tools.getProject.execute!({ name: "resume-studio" }, opts);
    expect(project).toMatchObject({ title: "Resume Studio", url: "https://getresumestudio.com" });
    expect((project as { notes: string }).notes).toMatch(/truth rule/i);

    const contact = (await tools.getContact.execute!({}, opts)) as Record<string, string>;
    expect(Object.keys(contact).sort()).toEqual(["email", "linkedin", "portfolio", "title", "url"]);
    expect(JSON.stringify(contact)).not.toMatch(/phone|address/i);
  });
});
