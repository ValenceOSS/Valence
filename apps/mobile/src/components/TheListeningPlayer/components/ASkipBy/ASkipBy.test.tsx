import { RotateCcw, RotateCw } from "@keyline-icons/react-native";
import { theGlyphsDrawn } from "@ValenceMobile/testing/theGlyphsDrawn";
import { ASkipBy } from "@ValenceMobile/components/TheListeningPlayer/components/ASkipBy/ASkipBy";

describe("ASkipBy", () => {
  it("turns its arrow back where it skips back, and on where it skips on", async () => {
    const back = await theGlyphsDrawn(<RotateCcw />);
    const on = await theGlyphsDrawn(<RotateCw />);

    expect(back).not.toEqual(on);
    expect(await theGlyphsDrawn(<ASkipBy seconds={15} isBack />)).toEqual(back);
    expect(await theGlyphsDrawn(<ASkipBy seconds={30} isBack={false} />)).toEqual(on);
  });
});
