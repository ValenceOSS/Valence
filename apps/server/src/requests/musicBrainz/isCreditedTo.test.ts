import { describe, expect, it } from "vitest";
import { isCreditedTo } from "@ValenceServer/requests/musicBrainz/isCreditedTo";

describe("isCreditedTo", () => {
  it("finds an artist among those a credit names, however it is spelled", () => {
    const credit = {
      "artist-credit": [
        { name: "Bicep", joinphrase: " & " },
        { name: "Hammer", joinphrase: "" },
      ],
    };

    expect(isCreditedTo(credit, "bicep")).toBe(true);
    expect(isCreditedTo(credit, "Floating Points")).toBe(false);
  });
});
