import { fireEvent, render } from "@testing-library/react-native";
import { aPersonOnScreen } from "@ValenceClient/testing/aPersonOnScreen";
import { aSongOnScreen } from "@ValenceClient/testing/aSongOnScreen";
import { OnScreenPanel } from "@ValenceTv/screens/Player/components/OnScreenPanel/OnScreenPanel";
import type { OnScreenPanelProps } from "@ValenceTv/screens/Player/components/OnScreenPanel/OnScreenPanel.types";

const ways = () => ({ onOpenPerson: jest.fn(), onOpenAlbum: jest.fn(), onClose: jest.fn() });

const NOW: OnScreenPanelProps["now"] = { people: [aPersonOnScreen(7)], song: aSongOnScreen() };

describe("OnScreenPanel", () => {
  it("opens a person and an album", async () => {
    const told = ways();
    const drawn = await render(<OnScreenPanel now={NOW} {...told} />);

    await fireEvent.press(drawn.getByText("Person 7"));
    await fireEvent.press(drawn.getByText("First Light"));

    expect(told.onOpenPerson).toHaveBeenCalledWith(7);
    expect(told.onOpenAlbum).toHaveBeenCalledWith(aSongOnScreen().track?.album.id);
  });

  it("keeps who was there as it opened while the film plays on", async () => {
    const told = ways();
    const drawn = await render(<OnScreenPanel now={NOW} {...told} />);

    await drawn.rerender(<OnScreenPanel now={{ people: [], song: null }} {...told} />);

    expect(drawn.getByText("Person 7")).toBeTruthy();
  });

  it("closes on a song the library does not have, and where nobody is recognised", async () => {
    const told = ways();
    const drawn = await render(
      <OnScreenPanel now={{ people: [], song: aSongOnScreen({ track: null }) }} {...told} />,
    );

    await fireEvent.press(drawn.getByText("First Light"));
    expect(told.onClose).toHaveBeenCalledTimes(1);

    const empty = await render(<OnScreenPanel now={{ people: [], song: null }} {...told} />);

    expect(empty.getByText("Nobody recognised in this scene")).toBeTruthy();
  });
});
