import { describe, expect, it } from "vitest";
import { whySignInWasRefused } from "@ValenceClient/session/whySignInWasRefused";

const WRONG = "That password didn’t work.";

describe("whySignInWasRefused", () => {
  it("says the address is not trusted where that is why", () => {
    expect(whySignInWasRefused("INVALID_ORIGIN", WRONG)).toMatch(/doesn’t accept sign-ins/);
    expect(whySignInWasRefused("MISSING_OR_NULL_ORIGIN", WRONG)).toMatch(/doesn’t accept sign-ins/);
  });

  it("says what it was given for any other refusal", () => {
    expect(whySignInWasRefused("INVALID_EMAIL_OR_PASSWORD", WRONG)).toBe(WRONG);
    expect(whySignInWasRefused(undefined, WRONG)).toBe(WRONG);
    expect(whySignInWasRefused(null, WRONG)).toBe(WRONG);
  });
});
