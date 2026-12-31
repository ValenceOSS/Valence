import { describe, expect, it } from "vitest";
import { aacKbpsFor } from "@ValenceCore/functions/aacKbpsFor";

describe("aacKbpsFor", () => {
  it("gives surround a bitrate that grows with its channels", () => {
    expect(aacKbpsFor(6)).toBe(768);
    expect(aacKbpsFor(8)).toBe(1024);
  });

  it("never goes under 384 kb/s", () => {
    expect(aacKbpsFor(1)).toBe(384);
    expect(aacKbpsFor(2)).toBe(384);
  });
});
