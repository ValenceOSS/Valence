import { Heart } from "@keyline-icons/react-native";
import { render, userEvent } from "@testing-library/react-native";
import { StyleSheet } from "react-native";
import { ARoundAction } from "@ValenceMobile/components/ARoundAction/ARoundAction";

describe("ARoundAction", () => {
  it("says whether what it stands for is on", async () => {
    const drawn = await render(
      <ARoundAction icon={Heart} says="Favourite" isChosen onPress={jest.fn()} />,
    );

    expect(drawn.getByLabelText("Favourite")).toBeSelected();
  });

  it("is drawn greyed out and cannot be pressed while it is disabled", async () => {
    const onPress = jest.fn();
    const drawn = await render(
      <ARoundAction icon={Heart} says="Lyrics" isDisabled onPress={onPress} />,
    );

    expect(StyleSheet.flatten(drawn.getByText("Lyrics").parent?.props.style)).toMatchObject({
      opacity: 0.4,
    });

    await userEvent.press(drawn.getByLabelText("Lyrics"));

    expect(onPress).not.toHaveBeenCalled();
  });
});
