import { describe, expect, it } from "vitest";
import { fullerOverview } from "@ValenceClient/books/fullerOverview";

const WHOLE =
  "<p>After more than two years on the bestseller lists, Khaled Hosseini returns with a novel.</p><p>It is a breathtaking story.</p>";

describe("fullerOverview", () => {
  it("takes what is known in place of its own first lines, cut short", () => {
    expect(
      fullerOverview("After more than two years on the bestseller lists, Khaled...", WHOLE),
    ).toBe(WHOLE);
  });

  it("knows an ellipsis written as one character", () => {
    expect(fullerOverview("After more than two years on the…", WHOLE)).toBe(WHOLE);
  });

  it("keeps what the library holds where it is whole", () => {
    expect(fullerOverview("A book about bears.", WHOLE)).toBe("A book about bears.");
  });

  it("keeps a description ending in an ellipsis that is not the known one cut short", () => {
    expect(fullerOverview("Somebody wrote this, and then...", WHOLE)).toBe(
      "Somebody wrote this, and then...",
    );
  });

  it("keeps what the library holds where nothing more is known, and takes what is known where it holds nothing", () => {
    expect(fullerOverview("First lines...", null)).toBe("First lines...");
    expect(fullerOverview(null, WHOLE)).toBe(WHOLE);
    expect(fullerOverview(null, null)).toBeNull();
  });
});
