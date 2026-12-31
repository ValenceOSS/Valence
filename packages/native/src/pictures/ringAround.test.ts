import { StyleSheet } from "react-native";

import { ringAround } from "@ValenceNative/pictures/ringAround";

describe("ringAround", () => {
  it("never draws the band thinner than two points on a small face", () => {
    expect(ringAround(20).band).toBe(2);
  });

  it("fills the size with the ring and the face together", () => {
    const { band, disc } = ringAround(96);

    expect(disc + 2 * (band + StyleSheet.hairlineWidth)).toBe(96);
  });
});
