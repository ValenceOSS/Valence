import { render } from "@testing-library/react-native";
import { Play } from "@keyline-icons/react-native";
import { Button } from "@ValenceTv/components/Button/Button";

describe("Button", () => {
  it("shows its words unless it is only an icon", async () => {
    const words = await render(<Button label="Play" icon={Play} onPress={jest.fn()} />);

    expect(words.getByText("Play")).toBeTruthy();

    const iconOnly = await render(
      <Button label="Pause" icon={Play} isIconOnly onPress={jest.fn()} />,
    );

    expect(iconOnly.queryByText("Pause")).toBeNull();
    expect(iconOnly.getByRole("button", { name: "Pause" })).toBeTruthy();
  });

  it("draws its icon before its words, unless told to draw it after", async () => {
    /**
     * Whether the icon is drawn ahead of the words, in the order the button lays them out.
     *
     * @param drawn - The button, as drawn.
     * @returns Whether the icon comes first.
     */
    const iconLeads = (drawn: Awaited<ReturnType<typeof render>>) => {
      const laidOut = JSON.stringify(drawn.toJSON());

      return laidOut.indexOf("RNSVG") < laidOut.lastIndexOf("Add time");
    };

    expect(
      iconLeads(await render(<Button label="Add time" icon={Play} onPress={jest.fn()} />)),
    ).toBe(true);
    expect(
      iconLeads(
        await render(<Button label="Add time" icon={Play} isIconAfter onPress={jest.fn()} />),
      ),
    ).toBe(false);
  });

  it("reads out its spoken label in place of its words where it is given one", async () => {
    const drawn = await render(
      <Button label="Request" spokenLabel="Request Low Tide" onPress={jest.fn()} />,
    );

    expect(drawn.getByText("Request")).toBeTruthy();
    expect(drawn.getByRole("button", { name: "Request Low Tide" })).toBeTruthy();
    expect(drawn.queryByRole("button", { name: "Request" })).toBeNull();
  });
});
