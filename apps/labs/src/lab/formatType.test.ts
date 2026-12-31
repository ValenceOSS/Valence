import { describe, expect, it } from "vitest";
import { formatType } from "@ValenceLabsSite/lab/formatType";

describe("formatType", () => {
  it("leaves a short type on one line", () => {
    expect(formatType("'sm' | 'md'")).toBe("'sm' | 'md'");
  });

  it("puts each member of a long union on its own line", () => {
    const type = "'primary' | 'secondary' | 'outline' | 'dashed' | 'ghost' | 'link'";
    expect(formatType(type).split("\n").length).toBeGreaterThan(1);
  });

  it("drops brackets around the whole type", () => {
    expect(formatType("('sm' | 'md')")).toBe("'sm' | 'md'");
  });
});
