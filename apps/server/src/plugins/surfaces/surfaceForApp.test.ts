import { describe, expect, it } from "vitest";
import type { Surface } from "@ValenceSDK/surface/SurfaceSchema";
import { surfaceForApp } from "@ValenceServer/plugins/surfaces/surfaceForApp";

const SURFACE: Surface = {
  blocks: [{ type: "toggle", field: "a", label: "A", value: true, action: { id: "save" } }],
};

describe("surfaceForApp", () => {
  it("sends switch actions whole to an app that draws them", () => {
    expect(surfaceForApp(SURFACE, "something,toggleActions")).toBe(SURFACE);
  });

  it("puts them on a Save button for an app that names nothing, or not them", () => {
    for (const draws of [undefined, "", "somethingElse"]) {
      expect(surfaceForApp(SURFACE, draws).blocks).toEqual([
        { type: "toggle", field: "a", label: "A", value: true },
        { type: "button", label: "Save", action: { id: "save" }, tone: "secondary" },
      ]);
    }
  });
});
