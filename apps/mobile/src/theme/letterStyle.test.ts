import { LETTER_SITS_LOW_BY } from "@ValenceMobile/theme/LETTER_SITS_LOW_BY";
import { letterStyle } from "@ValenceMobile/theme/letterStyle";

describe("letterStyle", () => {
  it("moves a letter back by as much as its face sits low or high", () => {
    expect(letterStyle("playfair", 100, "D").transform).toContainEqual({
      translateY: -LETTER_SITS_LOW_BY.playfair * 100,
    });
    expect(letterStyle("bebas", 100, "D").transform).toContainEqual({
      translateY: -LETTER_SITS_LOW_BY.bebas * 100,
    });
  });

  it("moves each leaning letter back by its own amount, and one it does not know by the usual", () => {
    expect(letterStyle("pacifico", 100, "A").transform).toContainEqual({ translateX: -9.2 });
    expect(letterStyle("pacifico", 100, "É").transform).toContainEqual({ translateX: -6.4 });
  });
});
