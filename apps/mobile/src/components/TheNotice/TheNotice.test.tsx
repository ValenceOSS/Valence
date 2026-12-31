import { render, userEvent } from "@testing-library/react-native";
import { TheNotice } from "@ValenceMobile/components/TheNotice/TheNotice";

describe("TheNotice", () => {
  it("offers something to do about it, beside the dismissal", async () => {
    const onPress = jest.fn();
    const drawn = await render(
      <TheNotice
        says="Intro skipped"
        onDismiss={jest.fn()}
        action={{ label: "Watch the intro", onPress }}
      />,
    );

    await userEvent.press(drawn.getByLabelText("Watch the intro"));

    expect(onPress).toHaveBeenCalled();
    expect(drawn.getByLabelText("Dismiss")).toBeTruthy();
  });

  it("draws an announcement's formatting, and leaves the server's own words as they are", async () => {
    const formatted = await render(
      <TheNotice says="Back **soon**" isFormatted onDismiss={jest.fn()} />,
    );

    expect(formatted.getByText("soon")).toHaveStyle({ fontFamily: "Satoshi-Bold" });

    const plain = await render(<TheNotice says="Back **soon**" onDismiss={jest.fn()} />);

    expect(plain.getByText("Back **soon**")).toBeTruthy();
  });
});
