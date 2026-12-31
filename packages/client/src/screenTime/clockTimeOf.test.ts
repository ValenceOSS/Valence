import { describe, expect, it } from "vitest";
import { clockTimeOf } from "@ValenceClient/screenTime/clockTimeOf";

describe("clockTimeOf", () => {
  it("reads a minute of the day as the clock time it is", () => {
    expect(clockTimeOf(7 * 60)).toBe(
      new Date(2000, 0, 1, 7, 0).toLocaleTimeString(undefined, {
        hour: "2-digit",
        minute: "2-digit",
      }),
    );
    expect(clockTimeOf(19 * 60 + 30)).toContain("30");
  });
});
