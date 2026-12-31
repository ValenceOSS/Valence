import { describe, expect, it } from "vitest";
import { prefersOnlyWhetherReady } from "@ValenceServer/music/prefersOnlyWhetherReady";

describe("prefersOnlyWhetherReady", () => {
  it("reads a wish for a minimal answer among other preferences", () => {
    expect(prefersOnlyWhetherReady(new Headers({ prefer: "respond-async, Return=Minimal" }))).toBe(
      true,
    );
  });

  it("sends the thing itself to anybody who did not say so", () => {
    expect(prefersOnlyWhetherReady(new Headers({ prefer: "respond-async" }))).toBe(false);
    expect(prefersOnlyWhetherReady(new Headers())).toBe(false);
  });
});
