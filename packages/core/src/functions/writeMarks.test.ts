import { describe, expect, it } from "vitest";
import { flattenMarks } from "@ValenceCore/functions/flattenMarks";
import { readMarks } from "@ValenceCore/functions/readMarks";
import type { MarkRun, MarkStyle } from "@ValenceCore/functions/readMarks.types";
import { writeMarks } from "@ValenceCore/functions/writeMarks";

const STYLES: readonly MarkStyle[] = ["bold", "italic", "underline", "strike", "spoiler"];

const EVERY_DRESS: readonly (readonly MarkStyle[])[] = Array.from(
  { length: 2 ** STYLES.length },
  (_, bits) => STYLES.filter((_style, at) => (bits & (2 ** at)) !== 0),
);

const run = (
  text: string,
  styles: readonly MarkStyle[] = [],
  href: string | null = null,
): MarkRun => ({
  text,
  styles: ["bold", "italic", "underline", "strike", "spoiler", "code"].flatMap((style) =>
    styles.flatMap((worn) => (worn === style ? [worn] : [])),
  ),
  href,
});

const upright = (runs: readonly MarkRun[]): MarkRun[] =>
  runs
    .flatMap((each) => {
      const [, leading = "", middle = "", trailing = ""] =
        /^(\s*)(.*?)(\s*)$/su.exec(each.text) ?? [];
      const plain = { ...each, styles: each.styles.filter((style) => style !== "italic") };

      return each.styles.includes("italic") && !each.styles.includes("code")
        ? [
            { ...plain, text: leading },
            { ...each, text: middle },
            { ...plain, text: trailing },
          ]
        : [each];
    })
    .filter((each) => each.text !== "")
    .reduce<MarkRun[]>((joined, each) => {
      const last = joined.at(-1);

      return last !== undefined &&
        last.styles.join() === each.styles.join() &&
        last.href === each.href
        ? [...joined.slice(0, -1), { ...last, text: last.text + each.text }]
        : [...joined, each];
    }, []);

const readBack = (runs: readonly MarkRun[]) => flattenMarks(readMarks(writeMarks(runs)));

describe("writeMarks", () => {
  it("writes plain words as they are", () => {
    expect(writeMarks([run("Server restarting at 10pm")])).toBe("Server restarting at 10pm");
  });

  it("writes each style with the marks a reader knows", () => {
    expect(
      writeMarks([
        run("bold", ["bold"]),
        run(" "),
        run("italic", ["italic"]),
        run(" "),
        run("under", ["underline"]),
        run(" "),
        run("struck", ["strike"]),
        run(" "),
        run("hidden", ["spoiler"]),
        run(" "),
        run("code", ["code"]),
      ]),
    ).toBe("**bold** *italic* __under__ ~~struck~~ ||hidden|| `code`");
  });

  it("escapes marks typed as words so they are read as words", () => {
    const runs = [run("2*3 = 6, a_b, ~~not~~, ||no||, [x] and \\ too")];

    expect(readBack(runs)).toEqual(runs);
  });

  it("writes a link as words and an address, and a bare address as itself", () => {
    expect(
      writeMarks([
        run("the docs", [], "https://example.org/a"),
        run(" or "),
        run("https://example.org/b", [], "https://example.org/b"),
      ]),
    ).toBe("[the docs](https://example.org/a) or https://example.org/b");
  });

  it("keeps formatting inside a link", () => {
    const runs = [
      run("see "),
      run("the", ["bold"], "https://example.org"),
      run(" docs", [], "https://example.org"),
    ];

    expect(readBack(runs)).toEqual(runs);
  });

  it("lets go of a link that is not a web page", () => {
    expect(writeMarks([run("click", [], "javascript:alert(1)")])).toBe("click");
  });

  it("spells out spaces and closing brackets in an address so it stays one link", () => {
    expect(readBack([run("a page", [], "https://example.org/a b)")])).toEqual([
      run("a page", [], "https://example.org/a%20b%29"),
    ]);
  });

  it("spells out every kind of space in an address, not just the plain one", () => {
    expect(readBack([run("a page", [], "https://example.org/a\u00a0b\u2003c")])).toEqual([
      run("a page", [], "https://example.org/a%C2%A0b%E2%80%83c"),
    ]);
  });

  it("keeps a link going where it says when its words are a different address", () => {
    const runs = [
      run("https://a.example.org", [], "https://b.example.org"),
      run(" and "),
      run("https://a.example.org/x]y", ["bold"], "https://b.example.org/z"),
    ];

    expect(writeMarks(runs)).toBe(
      String.raw`[https://a.example.org](https://b.example.org) and [**https://a.example.org/x\]y**](https://b.example.org/z)`,
    );
    expect(readBack(runs)).toEqual(runs);
  });

  it("keeps code that holds a backtick as words", () => {
    expect(readBack([run("a`b", ["code"])])).toEqual([run("a`b")]);
  });

  it("moves the spaces at either end of italic words outside them", () => {
    expect(readBack([run("a"), run(" lean ", ["italic"]), run("b")])).toEqual([
      run("a "),
      run("lean", ["italic"]),
      run(" b"),
    ]);
  });

  it("keeps code inside other formatting, and marks inside code as they are", () => {
    const runs = [run("run ", ["bold"]), run("**now**", ["bold", "code"])];

    expect(readBack(runs)).toEqual(runs);
  });

  it("writes nothing for nothing", () => {
    expect(writeMarks([])).toBe("");
  });

  it("lets go of italic it cannot write, and keeps every word", () => {
    expect(readBack([run("a"), run(" ", ["italic"]), run("b")])).toEqual([run("a b")]);
  });

  it(
    "reads back three neighbouring words, however each is dressed, whatever is in them",
    {
      timeout: 30_000,
    },
    () => {
      const wrong = [
        ["ab", "cd", "ef"],
        ["a b", " c ", "d e"],
        ["x", "-", "y"],
        ["*", "_", "|"],
      ].flatMap(([first = "", second = "", third = ""]) =>
        EVERY_DRESS.flatMap((one) =>
          EVERY_DRESS.flatMap((two) =>
            EVERY_DRESS.flatMap((three) => {
              const runs = [run(first, one), run(second, two), run(third, three)];

              return JSON.stringify(readBack(runs)) === JSON.stringify(upright(runs))
                ? []
                : [writeMarks(runs)];
            }),
          ),
        ),
      );

      expect(wrong).toEqual([]);
    },
  );

  it("reads back links and code among words dressed every way", () => {
    const wrong = [null, "https://example.org/a_b", "https://example.org/x%29"].flatMap((href) =>
      [...EVERY_DRESS, ...EVERY_DRESS.map((dress) => [...dress, "code" as const])].flatMap((one) =>
        EVERY_DRESS.flatMap((two) => {
          const runs = [run("see ", two), run("the docs", one, href), run(" now", two)];

          return JSON.stringify(readBack(runs)) === JSON.stringify(upright(runs))
            ? []
            : [writeMarks(runs)];
        }),
      ),
    );

    expect(wrong).toEqual([]);
  });
});
