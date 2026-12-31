import { describe, expect, it } from "vitest";
import { isMisreadOf, REPLACEMENT } from "@ValenceServer/music/isMisreadOf";

describe("isMisreadOf", () => {
  it("reads a name whose accented letter was lost as that name", () => {
    expect(isMisreadOf(`Beyonc${REPLACEMENT}`, "Beyoncé")).toBe(true);
    expect(isMisreadOf(`Bj${REPLACEMENT}rk`, "björk")).toBe(true);
  });

  it("matches a name written with its accent composed or apart, and spaced differently", () => {
    expect(isMisreadOf(`Ren${REPLACEMENT}e  Vale `, "Renée Vale")).toBe(true);
  });

  it("lets one replacement stand for two letters lost together", () => {
    expect(isMisreadOf(`Caf${REPLACEMENT}`, "Café©")).toBe(true);
  });

  it("never takes a letter that reads the same in both encodings as the one lost", () => {
    expect(isMisreadOf(`Beyonc${REPLACEMENT}`, "Beyonce")).toBe(false);
    expect(isMisreadOf(`Bj${REPLACEMENT}rk`, "Bjark")).toBe(false);
  });

  it("does not match a different name", () => {
    expect(isMisreadOf(`Beyonc${REPLACEMENT}`, "Beyoncé Knowles")).toBe(false);
  });

  it("reads punctuation in a name as itself rather than as a pattern", () => {
    expect(isMisreadOf(`Mot${REPLACEMENT}rhead (live)`, "Motörhead (live)")).toBe(true);
    expect(isMisreadOf(`Mot${REPLACEMENT}rhead (live)`, "Motörhead xlivex")).toBe(false);
  });

  it("needs a misread name on one side and a clean one on the other", () => {
    expect(isMisreadOf("Beyoncé", "Beyoncé")).toBe(false);
    expect(isMisreadOf(`Beyonc${REPLACEMENT}`, `Beyonc${REPLACEMENT}`)).toBe(false);
  });
});
