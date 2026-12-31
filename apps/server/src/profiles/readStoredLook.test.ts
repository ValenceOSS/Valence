import { describe, expect, it } from "vitest";
import { z } from "zod";
import { PLAIN_LOOK } from "@ValenceContracts/schemas/ProfileLook";
import type { ProfileLook } from "@ValenceContracts/schemas/ProfileLook";
import { readStoredLook } from "@ValenceServer/profiles/readStoredLook";

describe("readStoredLook", () => {
  it("reads nothing when no look was kept", () => {
    expect(readStoredLook(null)).toBeNull();
  });

  it("keeps every part it can read", () => {
    const look = {
      border: { kind: "glow" as const, colour: "#ff0000", to: "#00ff00" },
      nameStyle: null,
      theme: { from: "#000000", to: "#ffffff" },
    };

    expect(readStoredLook(look)).toEqual(look);
  });

  it("forgets a part it cannot read rather than the whole look", () => {
    const stored = z.custom<ProfileLook>().parse({
      border: { kind: "sparkles", colour: "#ffffff", to: "#ffffff" },
      nameStyle: null,
      theme: { from: "#000000", to: "#ffffff" },
    });

    expect(readStoredLook(stored)).toEqual({
      ...PLAIN_LOOK,
      theme: { from: "#000000", to: "#ffffff" },
    });
  });
});
