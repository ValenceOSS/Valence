import { describe, expect, it } from "vitest";
import { SurfaceActionSchema } from "@ValenceSDK/surface/SurfaceActionSchema";

describe("SurfaceActionSchema", () => {
  it("refuses a payload over 4 KB and nested payload values", () => {
    expect(
      SurfaceActionSchema.safeParse({
        id: "big",
        payload: {
          text: "x".repeat(1000),
          more: "y".repeat(1000),
          again: "z".repeat(1000),
          last: "w".repeat(1000),
          over: "v".repeat(200),
        },
      }).success,
    ).toBe(false);
    expect(
      SurfaceActionSchema.safeParse({ id: "nested", payload: { inner: { a: 1 } } }).success,
    ).toBe(false);
  });

  it("refuses an id that is not a simple name", () => {
    expect(SurfaceActionSchema.safeParse({ id: "Do It" }).success).toBe(false);
  });

  it("refuses a confirmation that hides control or direction characters, like any shown text", () => {
    expect(
      SurfaceActionSchema.safeParse({ id: "go", confirm: "Delete\u202Eevery list?" }).success,
    ).toBe(false);
    expect(SurfaceActionSchema.safeParse({ id: "go", confirm: "Line\u0007bell" }).success).toBe(
      false,
    );
  });
});
