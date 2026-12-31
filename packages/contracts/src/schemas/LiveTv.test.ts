import { describe, expect, it } from "vitest";
import { XtreamUserAgentSchema } from "@ValenceContracts/schemas/LiveTv";

describe("XtreamUserAgentSchema", () => {
  it("reads a user agent as somebody would paste it, trimmed", () => {
    expect(XtreamUserAgentSchema.parse("  VLC/3.0.21 LibVLC/3.0.21 ")).toBe(
      "VLC/3.0.21 LibVLC/3.0.21",
    );
  });

  it("refuses one that would end the line it is sent on, or is otherwise unprintable", () => {
    expect(XtreamUserAgentSchema.safeParse("VLC/3.0\r\nX-Other: 1").success).toBe(false);
    expect(XtreamUserAgentSchema.safeParse("VLC\u00073.0").success).toBe(false);
    expect(XtreamUserAgentSchema.safeParse("").success).toBe(false);
  });
});
