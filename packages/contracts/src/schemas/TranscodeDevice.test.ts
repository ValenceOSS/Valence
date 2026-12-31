import { describe, expect, it } from "vitest";
import { TranscodeDeviceSchema } from "@ValenceContracts/schemas/TranscodeDevice";

describe("TranscodeDeviceSchema", () => {
  it("reads a device the media service has not checked yet", () => {
    expect(
      TranscodeDeviceSchema.parse({ id: "pci:0000:01:00.0", name: "RTX 5080", vendor: "nvidia" }),
    ).toEqual({
      id: "pci:0000:01:00.0",
      name: "RTX 5080",
      vendor: "nvidia",
      accels: [],
      probed: false,
      encoders: [],
      capacity: 0,
      streams: 0,
      busyPercent: null,
    });
  });
});
