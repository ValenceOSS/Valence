import { render, userEvent, waitFor } from "@testing-library/react-native";
import { TheChoices } from "@ValenceMobile/components/Watching/components/TheChoices/TheChoices";
import type { ASetOfChoices } from "@ValenceMobile/components/Watching/components/TheChoices/TheChoices.types";

const audio: ASetOfChoices = {
  heading: "Audio",
  chosen: "2",
  choices: [
    { id: "1", label: "Japanese" },
    { id: "2", label: "English" },
  ],
  onChoose: jest.fn(),
};

const quality: ASetOfChoices = {
  heading: "Quality",
  chosen: "original",
  choices: [
    { id: "original", label: "Original", detail: "Original quality" },
    { id: "1080p", label: "1080p", detail: "up to 4.5 Mbps" },
  ],
  onChoose: jest.fn(),
};

describe("TheChoices", () => {
  it("says which one is in force, so it is not only a tick", async () => {
    const drawn = await render(<TheChoices sets={[audio]} onClose={jest.fn()} />);

    expect(drawn.getByRole("button", { name: "English", selected: true })).toBeTruthy();
    expect(drawn.getByRole("button", { name: "Japanese", selected: false })).toBeTruthy();
  });

  it("says which one they picked", async () => {
    const onChoose = jest.fn();
    const drawn = await render(<TheChoices sets={[{ ...audio, onChoose }]} onClose={jest.fn()} />);

    await userEvent.press(drawn.getByText("Japanese"));

    expect(onChoose).toHaveBeenCalledWith("1");
  });

  it("will not take a choice that is not worth making", async () => {
    const onChoose = jest.fn();
    const drawn = await render(
      <TheChoices
        sets={[
          {
            ...quality,
            onChoose,
            choices: [{ id: "720p", label: "720p", detail: "no smaller", isDisabled: true }],
          },
        ]}
        onClose={jest.fn()}
      />,
    );

    await userEvent.press(drawn.getByText("720p"));

    expect(onChoose).not.toHaveBeenCalled();
  });

  it("closes on the button", async () => {
    const onClose = jest.fn();
    const drawn = await render(<TheChoices sets={[audio]} onClose={onClose} />);

    const [, onTheButton] = drawn.getAllByLabelText("Close settings");

    await userEvent.press(onTheButton ?? drawn.getByText("Settings"));

    await waitFor(() => {
      expect(onClose).toHaveBeenCalled();
    });
  });

  it("closes when they press the film behind it", async () => {
    const onClose = jest.fn();
    const drawn = await render(<TheChoices sets={[audio]} onClose={onClose} />);

    const [behindIt] = drawn.getAllByLabelText("Close settings");

    await userEvent.press(behindIt ?? drawn.getByText("Settings"));

    await waitFor(() => {
      expect(onClose).toHaveBeenCalled();
    });
  });
});
