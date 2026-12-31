import { describe, expect, it } from "vitest";
import { secondsOfFiles } from "@ValenceServer/chapters/secondsOfFiles";

describe("secondsOfFiles", () => {
  it("adds up the lengths that are known", () => {
    expect(secondsOfFiles([{ durationSeconds: 60 }, { durationSeconds: null }, {}])).toBe(60);
    expect(secondsOfFiles([])).toBe(0);
  });
});
