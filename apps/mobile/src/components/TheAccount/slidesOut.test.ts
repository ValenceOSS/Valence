import type { ExitAnimationsValues } from "react-native-reanimated";
import { slidesOut } from "@ValenceMobile/components/TheAccount/slidesOut";

const LEAVING: ExitAnimationsValues = {
  currentOriginX: 0,
  currentOriginY: 0,
  currentWidth: 393,
  currentHeight: 852,
  currentBorderRadius: 0,
  currentGlobalOriginX: 0,
  currentGlobalOriginY: 0,
  windowWidth: 393,
  windowHeight: 852,
};

describe("slidesOut", () => {
  it("starts where the page was, moved back by however far the screen under it jumped", () => {
    expect(slidesOut(true, -240, 300)(LEAVING).initialValues).toEqual({
      transform: [{ translateX: 0 }, { translateY: -240 }],
    });
  });

  it("slides a page further in off to the start, keeping it where it was held", () => {
    expect(slidesOut(true, -240, 300)(LEAVING).animations).toMatchObject({
      transform: [{ translateX: { toValue: -393 } }, { translateY: { toValue: -240 } }],
    });
  });

  it("slides a page further back off to the end", () => {
    expect(slidesOut(false, 120, 300)(LEAVING).animations).toMatchObject({
      transform: [{ translateX: { toValue: 393 } }, { translateY: { toValue: 120 } }],
    });
  });
});
