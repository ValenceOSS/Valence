import { render } from "@testing-library/react-native";
import { TheSungLines } from "@ValenceMobile/components/TheMusicPlayer/components/TheLyrics/components/TheSungLines/TheSungLines";

describe("TheSungLines", () => {
  it("lists words that are not timed without offering to play from them", async () => {
    const drawn = await render(
      <TheSungLines
        lines={[{ atMs: null, text: "Far away" }]}
        isSynced={false}
        sung={-1}
        onSeek={jest.fn()}
      />,
    );

    expect(drawn.getByText("Far away")).toBeTruthy();
    expect(drawn.queryByRole("button")).toBeNull();
  });
});
