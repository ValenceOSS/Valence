import { describe, expect, it } from "vitest";
import { readMostStreams } from "@ValenceScreens/components/AdminArea/components/EncodingSettings/components/DevicePlacement/components/DeviceRow/readMostStreams";

describe("readMostStreams", () => {
  it("reads an empty field as no limit of its own", () => {
    expect(readMostStreams("")).toBeNull();
  });

  it("refuses what is not a number of streams", () => {
    expect(readMostStreams("0")).toBeUndefined();
    expect(readMostStreams("2.5")).toBeUndefined();
    expect(readMostStreams("65")).toBeUndefined();
    expect(readMostStreams("lots")).toBeUndefined();
  });
});
