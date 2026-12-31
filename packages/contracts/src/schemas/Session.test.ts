import { describe, expect, it } from "vitest";
import { GetSessionResponseSchema, SignInResponseSchema } from "@ValenceContracts/schemas/Session";

describe("GetSessionResponseSchema", () => {
  it("treats a null body as signed out", () => {
    expect(GetSessionResponseSchema.parse(null)).toBeNull();
  });
});

describe("SignInResponseSchema", () => {
  it("accepts a two factor challenge", () => {
    expect(SignInResponseSchema.parse({ twoFactorRedirect: true })).toEqual({
      twoFactorRedirect: true,
    });
  });

  it("rejects a body that is neither", () => {
    expect(() => SignInResponseSchema.parse({ redirect: false })).toThrow();
  });
});
