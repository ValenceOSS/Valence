import { describe, expect, it } from "vitest";
import { episodeDateOf } from "@ValenceClient/podcasts/episodeDateOf";

describe("episodeDateOf", () => {
  it("writes the day an episode came out, and nothing where its feed does not say", () => {
    expect(episodeDateOf({ publishedAt: "2026-12-09T12:00:00.000Z" })).toContain("2026");
    expect(episodeDateOf({ publishedAt: null })).toBeNull();
  });
});
