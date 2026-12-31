import { describe, expect, it } from "vitest";
import { isBadHeader } from "@ValenceScreens/components/AdminArea/components/WebhooksPanel/components/CustomHeadersCard/isBadHeader";

describe("isBadHeader", () => {
  it("takes an ordinary header", () => {
    expect(isBadHeader({ name: "Authorization", value: "Bearer token", isSecret: true })).toBe(
      false,
    );
  });

  it("refuses a line break in either part", () => {
    expect(isBadHeader({ name: "X-Token\r\nHost", value: "a", isSecret: false })).toBe(true);
    expect(isBadHeader({ name: "X-Token", value: "a\nHost: b", isSecret: false })).toBe(true);
  });
});
