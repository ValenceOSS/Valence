import { Text } from "react-native";
import { render, userEvent } from "@testing-library/react-native";
import { AFloatingCard } from "@ValenceMobile/components/AFloatingCard/AFloatingCard";

describe("AFloatingCard", () => {
  it("draws nothing until it is out", async () => {
    const drawn = await render(
      <AFloatingCard isOpen={false} title="Change picture" onClose={jest.fn()}>
        <Text>Faces</Text>
      </AFloatingCard>,
    );

    expect(drawn.queryByText("Faces")).toBeNull();
  });

  it("is put away by its close button or by pressing anywhere outside it", async () => {
    const onClose = jest.fn();
    const drawn = await render(
      <AFloatingCard isOpen title="Change picture" onClose={onClose}>
        <Text>Faces</Text>
      </AFloatingCard>,
    );

    for (const way of drawn.getAllByRole("button", { name: "Close" })) {
      await userEvent.press(way);
    }

    expect(drawn.getByText("Faces")).toBeTruthy();
    expect(onClose).toHaveBeenCalledTimes(2);
  });
});
