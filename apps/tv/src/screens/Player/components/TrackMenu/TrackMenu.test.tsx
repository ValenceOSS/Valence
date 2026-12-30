import { render, userEvent } from "@testing-library/react-native";
import { TrackMenu } from "@ValenceTv/screens/Player/components/TrackMenu/TrackMenu";

const CHOICES = [
  { id: "off", label: "Off" },
  { id: "en", label: "English" },
  { id: "fr", label: "French" },
] as const;

describe("TrackMenu", () => {
  it("will not take a choice that is not worth making", async () => {
    const onChoose = jest.fn();
    const drawn = await render(
      <TrackMenu
        title="Quality"
        choices={[
          { id: "original", label: "Original (1080p)" },
          { id: "720p", label: "720p", detail: "no smaller than the original", isDisabled: true },
        ]}
        chosen="original"
        onChoose={onChoose}
      />,
    );

    await userEvent.press(
      drawn.getByRole("button", { name: "720p, no smaller than the original" }),
    );

    expect(onChoose).not.toHaveBeenCalled();
  });

  it("starts the remote on the one in use", async () => {
    const drawn = await render(
      <TrackMenu title="Subtitles" choices={CHOICES} chosen="en" onChoose={jest.fn()} />,
    );

    expect(drawn.getByRole("button", { name: "English" })).toHaveProp("hasTVPreferredFocus", true);
    expect(drawn.getByRole("button", { name: "Off" })).toHaveProp("hasTVPreferredFocus", false);
  });
});
