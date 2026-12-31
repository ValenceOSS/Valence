import { describe, expect, it } from "vitest";
import { xtreamRecordingAddressOf } from "@ValenceServer/live/xtreamRecordingAddressOf";

describe("xtreamRecordingAddressOf", () => {
  it("asks for so many minutes of a channel from a start by the provider’s clock", () => {
    expect(
      xtreamRecordingAddressOf(
        { address: "http://line.example.com", username: "some one", password: "p/ss" },
        "10003",
        60,
        "2026-12-04:09-00",
      ),
    ).toBe("http://line.example.com/timeshift/some%20one/p%2Fss/60/2026-12-04:09-00/10003.ts");
  });
});
