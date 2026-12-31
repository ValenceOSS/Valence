import { describe, expect, it } from "vitest";
import { PasswordResetRequestSchema } from "@ValenceContracts/schemas/PasswordResetRequest";

const BACK = "https://valence.example/reset-password";

describe("PasswordResetRequestSchema", () => {
  it("takes a username or address somebody typed, trimmed", () => {
    expect(PasswordResetRequestSchema.parse({ identifier: "  ada ", redirectTo: BACK })).toEqual({
      identifier: "ada",
      redirectTo: BACK,
    });
  });

  it("refuses a request that names nobody", () => {
    expect(
      PasswordResetRequestSchema.safeParse({ identifier: " ", redirectTo: BACK }).success,
    ).toBe(false);
    expect(PasswordResetRequestSchema.safeParse({ redirectTo: BACK }).success).toBe(false);
    expect(
      PasswordResetRequestSchema.safeParse({ profileId: "not-an-id", redirectTo: BACK }).success,
    ).toBe(false);
  });
});
