import { describe, expect, it } from "vitest";
import { LOOK_COLOURS } from "@ValenceClient/profiles/LOOK_COLOURS";
import { PROFILE_GRADIENTS } from "@ValenceClient/profiles/PROFILE_GRADIENTS";
import { themeEndFor } from "@ValenceClient/profiles/themeEndFor";

describe("themeEndFor", () => {
  it("ends where the gradient the colour begins ends", () => {
    const [first] = PROFILE_GRADIENTS;

    expect(first).toBeDefined();
    expect(themeEndFor(first?.from ?? "")).toBe(first?.to);
  });

  it("ends in a deep shade for a colour no gradient begins", () => {
    expect(themeEndFor("#123456")).toBe(LOOK_COLOURS.dark);
  });
});
