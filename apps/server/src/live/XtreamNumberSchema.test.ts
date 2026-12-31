import { describe, expect, it } from "vitest";
import { XtreamNumberSchema } from "@ValenceServer/live/XtreamNumberSchema";

describe("XtreamNumberSchema", () => {
  it("reads a number sent as a number or as a string, as panels send both", () => {
    expect(XtreamNumberSchema.parse(2)).toBe(2);
    expect(XtreamNumberSchema.parse("2")).toBe(2);
    expect(XtreamNumberSchema.parse(" 1767225600 ")).toBe(1_767_225_600);
  });

  it("reads nothing as nothing", () => {
    expect(XtreamNumberSchema.parse(null)).toBeNull();
    expect(XtreamNumberSchema.parse(undefined)).toBeNull();
    expect(XtreamNumberSchema.parse("")).toBeNull();
    expect(XtreamNumberSchema.parse("unlimited")).toBeNull();
  });
});
