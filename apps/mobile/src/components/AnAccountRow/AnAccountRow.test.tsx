import { ShieldCheck } from "@keyline-icons/react-native/fill";
import { render, userEvent } from "@testing-library/react-native";
import { theColours } from "@ValenceMobile/theme/theColours";
import { AnAccountRow } from "@ValenceMobile/components/AnAccountRow/AnAccountRow";

describe("AnAccountRow", () => {
  it("draws something that cannot be taken back in red, with nothing to open", async () => {
    const onPress = jest.fn();
    const drawn = await render(
      <AnAccountRow icon={ShieldCheck} says="Sign out" isDestructive onPress={onPress} />,
    );

    expect(drawn.getByText("Sign out")).toHaveStyle({ color: theColours.light.danger });

    await userEvent.press(drawn.getByText("Sign out"));

    expect(onPress).toHaveBeenCalled();
  });
});
