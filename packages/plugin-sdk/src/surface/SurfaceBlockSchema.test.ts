import { describe, expect, it } from "vitest";
import { SurfaceBlockSchema } from "@ValenceSDK/surface/SurfaceBlockSchema";

describe("SurfaceBlockSchema", () => {
  it("refuses a block type Valence does not draw", () => {
    expect(
      SurfaceBlockSchema.safeParse({ type: "html", html: "<script>alert(1)</script>" }).success,
    ).toBe(false);
    expect(
      SurfaceBlockSchema.safeParse({ type: "iframe", url: "https://example.com" }).success,
    ).toBe(false);
  });

  it("refuses a link that is not https, and progress outside nought to one", () => {
    expect(
      SurfaceBlockSchema.safeParse({ type: "link", label: "Go", url: "javascript:alert(1)" })
        .success,
    ).toBe(false);
    expect(SurfaceBlockSchema.safeParse({ type: "progress", value: 1.5 }).success).toBe(false);
  });

  it("refuses a control character hidden in a label, even inside a section", () => {
    expect(
      SurfaceBlockSchema.safeParse({
        type: "section",
        children: [{ type: "heading", text: "safe‮eman" }],
      }).success,
    ).toBe(false);
  });

  it("refuses a switch whose action is not one a button could carry", () => {
    expect(
      SurfaceBlockSchema.safeParse({
        type: "toggle",
        field: "scrobble",
        label: "Scrobble",
        value: true,
        action: { id: "Save Now" },
      }).success,
    ).toBe(false);
  });

  it("refuses a row whose action label hides a control character", () => {
    expect(
      SurfaceBlockSchema.safeParse({
        type: "row",
        label: "AniList",
        action: { id: "disconnect" },
        actionLabel: "Dis‮connect",
      }).success,
    ).toBe(false);
  });

  it("refuses a select with no options", () => {
    expect(
      SurfaceBlockSchema.safeParse({ type: "select", field: "x", label: "X", options: [] }).success,
    ).toBe(false);
  });
});
