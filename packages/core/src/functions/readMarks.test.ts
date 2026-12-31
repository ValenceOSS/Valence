import { describe, expect, it } from "vitest";
import { readMarks } from "@ValenceCore/functions/readMarks";

describe("readMarks", () => {
  it("keeps plain words as they were written", () => {
    expect(readMarks("Server restarting at 10pm")).toEqual([
      { kind: "text", text: "Server restarting at 10pm" },
    ]);
  });

  it("reads bold, italic, underline, struck-through and hidden words", () => {
    expect(readMarks("**a** *b* _c_ __d__ ~~e~~ ||f||")).toEqual([
      { kind: "bold", marks: [{ kind: "text", text: "a" }] },
      { kind: "text", text: " " },
      { kind: "italic", marks: [{ kind: "text", text: "b" }] },
      { kind: "text", text: " " },
      { kind: "italic", marks: [{ kind: "text", text: "c" }] },
      { kind: "text", text: " " },
      { kind: "underline", marks: [{ kind: "text", text: "d" }] },
      { kind: "text", text: " " },
      { kind: "strike", marks: [{ kind: "text", text: "e" }] },
      { kind: "text", text: " " },
      { kind: "spoiler", marks: [{ kind: "text", text: "f" }] },
    ]);
  });

  it("nests formatting inside formatting", () => {
    expect(readMarks("**very *much* so**")).toEqual([
      {
        kind: "bold",
        marks: [
          { kind: "text", text: "very " },
          { kind: "italic", marks: [{ kind: "text", text: "much" }] },
          { kind: "text", text: " so" },
        ],
      },
    ]);
  });

  it("reads nothing inside code", () => {
    expect(readMarks("run `**not bold**`")).toEqual([
      { kind: "text", text: "run " },
      { kind: "code", text: "**not bold**" },
    ]);
  });

  it("writes a mark as it is where a backslash comes before it", () => {
    expect(readMarks("\\*not italic\\*")).toEqual([{ kind: "text", text: "*not italic*" }]);
  });

  it("leaves underscores inside a word alone", () => {
    expect(readMarks("snake_case_name")).toEqual([{ kind: "text", text: "snake_case_name" }]);
  });

  it("makes links of named web addresses and bare ones, leaving trailing punctuation outside", () => {
    expect(readMarks("[the docs](https://example.org/a) or https://example.org/b.")).toEqual([
      { kind: "link", href: "https://example.org/a", marks: [{ kind: "text", text: "the docs" }] },
      { kind: "text", text: " or " },
      {
        kind: "link",
        href: "https://example.org/b",
        marks: [{ kind: "text", text: "https://example.org/b" }],
      },
      { kind: "text", text: "." },
    ]);
  });

  it("makes no link inside a link's words, so it goes where it says even when they are an address", () => {
    expect(readMarks("[https://a.example.org](https://b.example.org)")).toEqual([
      {
        kind: "link",
        href: "https://b.example.org",
        marks: [{ kind: "text", text: "https://a.example.org" }],
      },
    ]);
    expect(readMarks("[**https://a.example.org**](https://b.example.org)")).toEqual([
      {
        kind: "link",
        href: "https://b.example.org",
        marks: [{ kind: "bold", marks: [{ kind: "text", text: "https://a.example.org" }] }],
      },
    ]);
  });

  it("makes no link of an address that is not a web page", () => {
    expect(readMarks("[click](javascript:alert(1))")).toEqual([
      { kind: "text", text: "[click](javascript:alert(1))" },
    ]);
  });

  it("leaves a lone mark that opens nothing as it was written", () => {
    expect(readMarks("5 * 3 = 15 and a ** b")).toEqual([
      { kind: "text", text: "5 * 3 = 15 and a ** b" },
    ]);
  });

  it("never makes a link that is not a web page, however it is dressed up", () => {
    for (const written of [
      "[x](javascript:alert(1))",
      "[x](JaVaScRiPt:alert(1))",
      "[x](data:text/html,<script>alert(1)</script>)",
      "[x](vbscript:msgbox(1))",
      "[x](//evil.example)",
      "javascript:alert(1)",
    ]) {
      expect(readMarks(written).filter((mark) => mark.kind === "link")).toEqual([]);
    }
  });

  it("keeps markup that was typed as text, never as markup", () => {
    expect(readMarks("<img src=x onerror=alert(1)> **<b>hi</b>**")).toEqual([
      { kind: "text", text: "<img src=x onerror=alert(1)> " },
      { kind: "bold", marks: [{ kind: "text", text: "<b>hi</b>" }] },
    ]);
  });

  it("never lets an escaped mark or code inside formatting close it early", () => {
    expect(readMarks("**2\\*\\* and `**`**")).toEqual([
      {
        kind: "bold",
        marks: [
          { kind: "text", text: "2** and " },
          { kind: "code", text: "**" },
        ],
      },
    ]);
  });

  it("writes a quote or list mark as it is where a backslash comes before it", () => {
    expect(readMarks("\\> and \\- too")).toEqual([{ kind: "text", text: "> and - too" }]);
  });

  it("keeps a lone backtick inside formatting as it was written", () => {
    expect(readMarks("**it`s**")).toEqual([
      { kind: "bold", marks: [{ kind: "text", text: "it`s" }] },
    ]);
  });

  it("reads a long message of escapes and backticks in no time at all", () => {
    const started = performance.now();

    readMarks(`**${"\\`".repeat(200)}${"`a".repeat(100)}`);

    expect(performance.now() - started).toBeLessThan(100);
  });

  it("reads a long message built to make a pattern backtrack in no time at all", () => {
    const started = performance.now();

    readMarks(`${"*a ".repeat(160)}${"_".repeat(20)}${"|".repeat(20)}`);

    expect(performance.now() - started).toBeLessThan(100);
  });
});
