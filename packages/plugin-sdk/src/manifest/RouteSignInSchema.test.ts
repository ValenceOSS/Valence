import { describe, expect, it } from "vitest";
import { RouteSignInSchema } from "@ValenceSDK/manifest/RouteSignInSchema";

describe("RouteSignInSchema", () => {
  it("refuses a parameter name that is not a plain word, and anything it does not know", () => {
    expect(RouteSignInSchema.safeParse({ kind: "query", secret: "a b" }).success).toBe(false);
    expect(RouteSignInSchema.safeParse({ kind: "query", secret: "" }).success).toBe(false);
    expect(RouteSignInSchema.safeParse({ kind: "cookie" }).success).toBe(false);
    expect(RouteSignInSchema.safeParse({ kind: "bearer", header: "x" }).success).toBe(false);
  });
});
