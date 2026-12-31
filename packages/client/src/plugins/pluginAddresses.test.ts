import { describe, expect, it } from "vitest";
import { pluginPath } from "@ValenceClient/plugins/pluginPath";
import { surfacePathOf } from "@ValenceClient/plugins/surfacePathOf";

describe("plugin addresses", () => {
  it("escapes every part of a path", () => {
    expect(pluginPath("a/b", "pages", "../x")).toBe("/api/plugins/a%2Fb/pages/..%2Fx");
  });

  it("names where a page and a panel are acted on", () => {
    expect(surfacePathOf({ kind: "page", pluginId: "p", pageId: "home" }, true)).toBe(
      "/api/plugins/p/pages/home/act?draws=toggleActions",
    );
    expect(
      surfacePathOf(
        { kind: "panel", pluginId: "p", panelId: "x", on: "album", subjectId: "a" },
        true,
      ),
    ).toBe("/api/plugins/p/panels/x/act?kind=album&subject=a&draws=toggleActions");
  });
});
