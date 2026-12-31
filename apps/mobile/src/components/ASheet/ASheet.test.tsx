import { Text } from "react-native";
import { useContext } from "react";
import { fireEvent, render } from "@testing-library/react-native";
import { SHEET_HOLD } from "@ValenceMobile/components/ASheet/SHEET_HOLD";
import { ASheet } from "@ValenceMobile/components/ASheet/ASheet";

describe("ASheet", () => {
  it("stops scrolling while something in it holds it, and scrolls again once let go", async () => {
    const Holder = () => {
      const hold = useContext(SHEET_HOLD);

      return (
        <Text
          onPress={() => {
            hold?.(true);
          }}
          onLongPress={() => {
            hold?.(false);
          }}
        >
          Picture
        </Text>
      );
    };
    const drawn = await render(
      <ASheet isOpen title="Profile picture" onClose={jest.fn()}>
        <Holder />
      </ASheet>,
    );
    const scrolling = () =>
      drawn.root?.queryAll((node) => node.props.scrollEnabled === false) ?? [];

    expect(scrolling()).toHaveLength(0);

    await fireEvent.press(drawn.getByText("Picture"));

    expect(scrolling().length).toBeGreaterThan(0);

    await fireEvent(drawn.getByText("Picture"), "longPress");

    expect(scrolling()).toHaveLength(0);
  });
});
