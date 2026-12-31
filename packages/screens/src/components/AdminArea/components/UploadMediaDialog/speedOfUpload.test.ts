import { describe, expect, it } from "vitest";
import { speedOfUpload } from "@ValenceScreens/components/AdminArea/components/UploadMediaDialog/speedOfUpload";

describe("speedOfUpload", () => {
  it("gives nothing before anything has been sent", () => {
    expect(speedOfUpload([])).toBeNull();
  });

  it("gives nothing until it has a couple of seconds to judge by", () => {
    expect(
      speedOfUpload([
        { at: 0, bytes: 0 },
        { at: 1500, bytes: 1_000_000 },
      ]),
    ).toBeNull();
  });

  it("gives bytes a second over the time it has", () => {
    expect(
      speedOfUpload([
        { at: 0, bytes: 0 },
        { at: 2000, bytes: 4_000_000 },
      ]),
    ).toBe(2_000_000);
  });

  it("judges by the last few seconds, so a connection that slows shows it", () => {
    expect(
      speedOfUpload([
        { at: 0, bytes: 0 },
        { at: 2000, bytes: 100_000_000 },
        { at: 10_000, bytes: 104_000_000 },
        { at: 12_000, bytes: 108_000_000 },
      ]),
    ).toBe(2_000_000);
  });
});
