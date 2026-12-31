import { describe, expect, it } from "vitest";
import { formatBytes } from "@ValenceCore/functions/formatBytes";

describe("formatBytes", () => {
  it("climbs to the unit that reads as a small number", () => {
    expect(formatBytes(1024)).toBe("1.0 KB");
    expect(formatBytes(1024 ** 2)).toBe("1.0 MB");
    expect(formatBytes(3.4 * 1024 ** 3)).toBe("3.4 GB");
  });

  it("writes as many decimal places as it is asked for, so a running total moves as it climbs", () => {
    expect(formatBytes(6.4 * 1024 ** 3, 2)).toBe("6.40 GB");
    expect(formatBytes(20.04 * 1024 ** 3, 2)).toBe("20.04 GB");
    expect(formatBytes(511.27 * 1024 ** 2, 2)).toBe("511.27 MB");
  });
});
