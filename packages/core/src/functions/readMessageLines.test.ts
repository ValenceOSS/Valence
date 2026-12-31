import { describe, expect, it } from "vitest";
import { readMessageLines } from "@ValenceCore/functions/readMessageLines";

describe("readMessageLines", () => {
  it("reads quoted lines, list items and plain lines, each with its formatting", () => {
    expect(readMessageLines("> **Heads up**\n- one\n* two\nthe rest")).toEqual([
      { kind: "quote", marks: [{ kind: "bold", marks: [{ kind: "text", text: "Heads up" }] }] },
      { kind: "item", marks: [{ kind: "text", text: "one" }] },
      { kind: "item", marks: [{ kind: "text", text: "two" }] },
      { kind: "line", marks: [{ kind: "text", text: "the rest" }] },
    ]);
  });

  it("keeps an empty line, so a gap written between lines stays", () => {
    expect(readMessageLines("one\n\ntwo").map((line) => line.marks)).toEqual([
      [{ kind: "text", text: "one" }],
      [],
      [{ kind: "text", text: "two" }],
    ]);
  });
});
