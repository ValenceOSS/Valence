import { render, userEvent } from "@testing-library/react-native";
import { APinPad } from "@ValenceMobile/components/APinEntry/components/APinPad/APinPad";

describe("APinPad", () => {
  it("takes no digits while it is disabled", async () => {
    const onDigit = jest.fn();
    const drawn = await render(
      <APinPad onDigit={onDigit} onDelete={jest.fn()} onClear={jest.fn()} isDisabled />,
    );

    expect(drawn.getByRole("button", { name: "1" })).toBeDisabled();

    await userEvent.press(drawn.getByRole("button", { name: "1" }));

    expect(onDigit).not.toHaveBeenCalled();
  });
});
