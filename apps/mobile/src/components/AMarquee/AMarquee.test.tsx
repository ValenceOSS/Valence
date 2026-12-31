import { fireEvent, render } from "@testing-library/react-native";
import { Animated, Text } from "react-native";
import { theDrawnRoot } from "@ValenceMobile/testing/theDrawnRoot";
import { AMarquee } from "@ValenceMobile/components/AMarquee/AMarquee";

describe("AMarquee", () => {
  it("slides along only where what it holds is wider than the room it has", async () => {
    const loop = jest.spyOn(Animated, "loop");

    await render(
      <AMarquee>
        <Text>Short</Text>
      </AMarquee>,
    );

    await fireEvent(theDrawnRoot(), "layout", { nativeEvent: { layout: { width: 200 } } });
    await fireEvent(theDrawnRoot(), "contentSizeChange", 100, 20);

    expect(loop).not.toHaveBeenCalled();

    await fireEvent(theDrawnRoot(), "contentSizeChange", 320, 20);

    expect(loop).toHaveBeenCalled();
    loop.mockRestore();
  });
});
