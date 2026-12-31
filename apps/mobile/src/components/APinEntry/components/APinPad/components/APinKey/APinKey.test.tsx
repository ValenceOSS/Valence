import { render, userEvent } from "@testing-library/react-native";
import * as Haptics from "expo-haptics";
import { Text } from "react-native";
import { APinKey } from "@ValenceMobile/components/APinEntry/components/APinPad/components/APinKey/APinKey";

describe("APinKey", () => {
  it("gives the lightest tap as it is pressed", async () => {
    const onPress = jest.fn();
    const drawn = await render(
      <APinKey label="7" tone="digit" side={72} onPress={onPress}>
        <Text>7</Text>
      </APinKey>,
    );

    await userEvent.press(drawn.getByRole("button", { name: "7" }));

    expect(onPress).toHaveBeenCalledTimes(1);
    expect(Haptics.selectionAsync).toHaveBeenCalled();
  });
});
