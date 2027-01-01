import { Platform } from "react-native";
import { LETTER_SITS_LOW_BY } from "@ValenceMobile/theme/LETTER_SITS_LOW_BY";
import { letterStyle } from "@ValenceMobile/theme/letterStyle";

const was = Platform.OS;

afterEach(() => {
  Platform.OS = was;
});

describe("letterStyle", () => {
  it("lifts a letter by as much as its face sits low on Android", () => {
    Platform.OS = "android";

    expect(letterStyle("playfair", 100, "D").transform).toContainEqual({
      translateY: -LETTER_SITS_LOW_BY.playfair * 100,
    });
  });

  it("leaves the height to an iPhone", () => {
    Platform.OS = "ios";

    expect(letterStyle("playfair", 100, "D").transform).toContainEqual({ translateY: -0 });
  });

  it("moves each leaning letter back by its own amount, and one it does not know by the usual", () => {
    expect(letterStyle("pacifico", 100, "A").transform).toContainEqual({ translateX: -9.2 });
    expect(letterStyle("pacifico", 100, "É").transform).toContainEqual({ translateX: -6.4 });
  });
});
