import { describe, expect, it } from "vitest";
import { prefersAnAnswerNow } from "@ValenceServer/music/prefersAnAnswerNow";

describe("prefersAnAnswerNow", () => {
  it("hears respond-async among the preferences, and nothing else", () => {
    expect(prefersAnAnswerNow(new Headers({ prefer: "return=minimal, Respond-Async" }))).toBe(true);
    expect(prefersAnAnswerNow(new Headers({ prefer: "return=minimal" }))).toBe(false);
    expect(prefersAnAnswerNow(new Headers())).toBe(false);
  });
});
