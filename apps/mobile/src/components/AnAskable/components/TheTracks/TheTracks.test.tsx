import { fireEvent, render } from "@testing-library/react-native";
import { TheTracks } from "@ValenceMobile/components/AnAskable/components/TheTracks/TheTracks";

const TRACKS = [
  { disc: 1, number: 1, title: "Taste", seconds: 157 },
  { disc: 1, number: 2, title: "Espresso", seconds: 175 },
];

describe("TheTracks", () => {
  it("lists the songs in order with how long each runs, and the label beneath", async () => {
    const drawn = await render(<TheTracks tracks={TRACKS} label="Island Records" />);

    expect(drawn.getByText("Taste")).toBeTruthy();
    expect(drawn.getByText("2:55")).toBeTruthy();
    expect(drawn.getByText("Island Records")).toBeTruthy();
    expect(drawn.queryByLabelText("Request Taste")).toBeNull();
  });

  it("requests a song on its own, where somebody may", async () => {
    const onRequest = jest.fn();
    const drawn = await render(<TheTracks tracks={TRACKS} label={null} onRequest={onRequest} />);

    await fireEvent.press(drawn.getByLabelText("Request Espresso"));

    expect(onRequest).toHaveBeenCalledWith(TRACKS[1]);
  });
});
