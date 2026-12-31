import { describe, expect, it } from "vitest";
import { valenceUserAgent } from "@ValenceCore/network/valenceUserAgent";

describe("valenceUserAgent", () => {
  it("names Valence and its version, as a media player names itself", () => {
    expect(valenceUserAgent("1.4.0")).toBe("Valence/1.4.0");
  });

  it("says where to read about Valence too, for a site that asks for that", () => {
    expect(valenceUserAgent("1.4.0", true)).toBe(
      "Valence/1.4.0 ( https://github.com/ValenceOSS/Valence )",
    );
  });
});
