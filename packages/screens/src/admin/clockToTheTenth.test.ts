import { describe, expect, it } from "vitest";
import { clockToTheTenth } from "@ValenceScreens/admin/clockToTheTenth";

describe("clockToTheTenth", () => {
  it("writes whole seconds as a clock", () => {
    expect(clockToTheTenth(90)).toBe("1:30");
    expect(clockToTheTenth(3723)).toBe("1:02:03");
  });

  it("keeps the tenth of a second a marker was set to", () => {
    expect(clockToTheTenth(83.4)).toBe("1:23.4");
    expect(clockToTheTenth(59.96)).toBe("1:00");
  });

  it("reads a moment before the start as the start", () => {
    expect(clockToTheTenth(-3)).toBe("0:00");
  });
});
