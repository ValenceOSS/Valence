import { describe, expect, it } from "vitest";
import { troubleWatch } from "@ValenceServer/sources/troubleWatch";
import { keepLastGood } from "@ValenceServer/sources/keepLastGood";

const failing = (answer: string) => () => {
  troubleWatch.report({ source: "Open Library", reason: "unreachable" });

  return Promise.resolve(answer);
};

describe("keepLastGood", () => {
  it("answers with what the site says, and remembers it", async () => {
    const held = new Map<string, string>();

    await expect(keepLastGood(held, "books", () => Promise.resolve("fresh"))).resolves.toBe(
      "fresh",
    );
    expect(held.get("books")).toBe("fresh");
  });

  it("answers with the last good answer where the site is failing, saying nothing went wrong", async () => {
    const held = new Map([["books", "good"]]);

    await expect(
      troubleWatch.during(() => keepLastGood(held, "books", failing(""))),
    ).resolves.toEqual({
      value: "good",
      trouble: null,
    });
  });

  it("says the site is failing where it has never answered well", async () => {
    const held = new Map<string, string>();

    await expect(
      troubleWatch.during(() => keepLastGood(held, "books", failing(""))),
    ).resolves.toEqual({
      value: "",
      trouble: { source: "Open Library", reason: "unreachable" },
    });
    expect(held.has("books")).toBe(false);
  });
});
