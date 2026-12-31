import { Shuffle } from "@keyline-icons/react-native";
import { render } from "@testing-library/react-native";
import { APlayerAction } from "@ValenceMobile/components/Watching/components/APlayerAction/APlayerAction";

describe("APlayerAction", () => {
  it("says it is chosen while what it switches is on", async () => {
    const drawn = await render(
      <APlayerAction icon={Shuffle} label="Stop shuffling" isChosen onPress={jest.fn()} />,
    );

    expect(drawn.getByRole("button", { name: "Stop shuffling", selected: true })).toBeTruthy();
  });

  it("says nothing of being chosen where it switches nothing", async () => {
    const drawn = await render(
      <APlayerAction icon={Shuffle} label="Episodes" onPress={jest.fn()} />,
    );

    expect(drawn.queryByRole("button", { name: "Episodes", selected: true })).toBeNull();
  });
});
