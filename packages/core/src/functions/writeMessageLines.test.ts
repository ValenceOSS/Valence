import { describe, expect, it } from "vitest";
import { flattenMarks } from "@ValenceCore/functions/flattenMarks";
import { readMessageLines } from "@ValenceCore/functions/readMessageLines";
import type { RunLine } from "@ValenceCore/functions/readMarks.types";
import { writeMessageLines } from "@ValenceCore/functions/writeMessageLines";

const line = (kind: RunLine["kind"], text: string): RunLine => ({
  kind,
  runs: text === "" ? [] : [{ text, styles: [], href: null }],
});

describe("writeMessageLines", () => {
  it("writes plain lines, quotes and list items one to a line", () => {
    expect(
      writeMessageLines([
        line("line", "Restarting"),
        line("quote", "Be back soon"),
        line("item", "Films"),
        line("item", "Shows"),
      ]),
    ).toBe("Restarting\n> Be back soon\n- Films\n- Shows");
  });

  it("escapes a plain line that would be read as a quote or a list item", () => {
    const lines = [
      line("line", "> not a quote"),
      line("line", "- not an item"),
      line("line", "-5 degrees"),
    ];
    const read = readMessageLines(writeMessageLines(lines));

    expect(read.map((each) => each.kind)).toEqual(["line", "line", "line"]);
    expect(read.map((each) => flattenMarks(each.marks)[0]?.text)).toEqual([
      "> not a quote",
      "- not an item",
      "-5 degrees",
    ]);
  });

  it("keeps empty lines, quotes and items", () => {
    const lines = [line("line", "a"), line("line", ""), line("quote", ""), line("item", "")];

    expect(readMessageLines(writeMessageLines(lines)).map((each) => each.kind)).toEqual([
      "line",
      "line",
      "quote",
      "item",
    ]);
  });

  it("writes nothing for no lines", () => {
    expect(writeMessageLines([])).toBe("");
  });
});
