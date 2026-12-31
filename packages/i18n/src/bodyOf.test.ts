import { describe, expect, it } from "vitest";
import { bodyOf } from "@ValenceI18n/bodyOf";
import { refuse } from "@ValenceI18n/refuse";

describe("bodyOf", () => {
  it("keeps only the body of a refusal carried with a status", () => {
    const withStatus = { ...refuse("error.common.nobodyIsSignedIn"), status: 401 };

    expect(bodyOf(withStatus)).toEqual(refuse("error.common.nobodyIsSignedIn"));
  });
});
