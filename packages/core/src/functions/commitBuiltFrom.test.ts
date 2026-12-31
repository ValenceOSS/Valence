import { execFileSync } from "node:child_process";
import { afterEach, describe, expect, it, vi } from "vitest";
import { commitBuiltFrom } from "@ValenceCore/functions/commitBuiltFrom";

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("commitBuiltFrom", () => {
  it("reads the checkout it is run in", () => {
    vi.stubEnv("VALENCE_COMMIT", "");

    expect(commitBuiltFrom()).toBe(
      execFileSync("git", ["rev-parse", "--short", "HEAD"]).toString().trim(),
    );
  });

  it("keeps the commit a build named for itself", () => {
    vi.stubEnv("VALENCE_COMMIT", "37c8562");

    expect(commitBuiltFrom()).toBe("37c8562");
  });
});
