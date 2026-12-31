import { StyleSheet } from "react-native";
import { DRAWN_LARGER } from "@ValenceMobile/platform/DRAWN_LARGER";

describe("DRAWN_LARGER", () => {
  it("draws a phone at the sizes it was declared at", () => {
    expect(DRAWN_LARGER).toBe(1);
    expect(StyleSheet.create({ box: { width: 40, fontSize: 16 } }).box).toEqual({
      width: 40,
      fontSize: 16,
    });
  });
});
