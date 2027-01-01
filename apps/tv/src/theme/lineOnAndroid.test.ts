import { Platform } from "react-native";
import { lineFor } from "@ValenceTv/theme/lineFor";
import { lineOnAndroid } from "@ValenceTv/theme/lineOnAndroid";

const was = Platform.OS;

afterEach(() => {
  Platform.OS = was;
});

describe("lineOnAndroid", () => {
  it("sets the height of a line on Android", () => {
    Platform.OS = "android";

    expect(lineOnAndroid(28)).toEqual({ lineHeight: lineFor(28) });
  });

  it("leaves an Apple TV to space the line itself", () => {
    Platform.OS = "ios";

    expect(lineOnAndroid(28)).toEqual({});
  });
});
