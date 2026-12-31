import { describe, expect, it } from "vitest";
import { HardwareDeviceSettingsSchema } from "./DevicePlacement";

describe("HardwareDeviceSettingsSchema", () => {
  it("refuses a device that may take no streams at all", () => {
    expect(
      HardwareDeviceSettingsSchema.safeParse([{ id: "a", isOn: true, maxStreams: 0 }]).success,
    ).toBe(false);
  });
});
