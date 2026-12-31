import { describe, expect, it } from "vitest";
import { linesOf } from "@ValenceLabs/core/components/CodeBlock/linesOf";

describe("linesOf", () => {
  it("splits a piece that runs over a line end", () => {
    expect(
      linesOf([
        { kind: "string", text: "`a\nb`" },
        { kind: "plain", text: ";" },
      ]),
    ).toEqual([
      [{ kind: "string", text: "`a" }],
      [
        { kind: "string", text: "b`" },
        { kind: "plain", text: ";" },
      ],
    ]);
  });

  it("keeps empty lines", () => {
    expect(linesOf([{ kind: "plain", text: "a\n\nb" }])).toHaveLength(3);
  });
});
