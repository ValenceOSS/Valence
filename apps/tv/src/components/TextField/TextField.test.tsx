import { fireEvent, render, userEvent } from "@testing-library/react-native";
import { TextInput } from "react-native";
import { TextField } from "@ValenceTv/components/TextField/TextField";

describe("TextField", () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it("opens the keyboard when pressed", async () => {
    const focus = jest.spyOn(TextInput.prototype, "focus");
    const drawn = await render(
      <TextField label="Server address" value="" onChange={jest.fn()} onSubmit={jest.fn()} />,
    );

    await userEvent.press(drawn.getByRole("button", { name: "Server address" }));

    expect(focus).toHaveBeenCalled();
  });

  it("hides a secret as it is typed", async () => {
    const drawn = await render(
      <TextField
        label="PIN"
        value=""
        placeholder="PIN"
        isSecret
        onChange={jest.fn()}
        onSubmit={jest.fn()}
      />,
    );

    await fireEvent.changeText(drawn.getByPlaceholderText("PIN"), "1234");

    expect(drawn.getByText("••••")).toBeOnTheScreen();
    expect(drawn.queryByText("1234")).toBeNull();
  });
});
