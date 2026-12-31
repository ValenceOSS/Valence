import { describe, expect, it } from "vitest";
import { flattenMarks } from "@ValenceCore/functions/flattenMarks";

describe("flattenMarks", () => {
  it("lays nested formatting flat, each run carrying every style around it", () => {
    expect(
      flattenMarks([
        { kind: "text", text: "a " },
        {
          kind: "bold",
          marks: [
            { kind: "text", text: "b " },
            { kind: "italic", marks: [{ kind: "text", text: "c" }] },
          ],
        },
      ]),
    ).toEqual([
      { text: "a ", styles: [], href: null },
      { text: "b ", styles: ["bold"], href: null },
      { text: "c", styles: ["bold", "italic"], href: null },
    ]);
  });

  it("puts styles in one order whatever order they were nested in", () => {
    const inside = [{ kind: "text", text: "x" }] as const;

    expect(
      flattenMarks([{ kind: "spoiler", marks: [{ kind: "bold", marks: [...inside] }] }]),
    ).toEqual(flattenMarks([{ kind: "bold", marks: [{ kind: "spoiler", marks: [...inside] }] }]));
  });

  it("carries the link a run sits in, and code as a style", () => {
    expect(
      flattenMarks([
        { kind: "link", href: "https://example.org", marks: [{ kind: "code", text: "go" }] },
      ]),
    ).toEqual([{ text: "go", styles: ["code"], href: "https://example.org" }]);
  });

  it("joins neighbours dressed alike and drops empty runs", () => {
    expect(
      flattenMarks([
        { kind: "bold", marks: [{ kind: "text", text: "a" }] },
        { kind: "italic", marks: [] },
        { kind: "bold", marks: [{ kind: "text", text: "b" }] },
        { kind: "text", text: "" },
      ]),
    ).toEqual([{ text: "ab", styles: ["bold"], href: null }]);
  });
});
