import { act, render } from "@testing-library/react-native";
import { tracksOf } from "@ValenceClient/books/tracksOf";
import { anAudiobook } from "@ValenceClient/testing/anAudiobook";
import { aFakeAudiobookPlayer } from "@ValenceMobile/testing/aFakeAudiobookPlayer";
import { theDrawnRoot } from "@ValenceMobile/testing/theDrawnRoot";
import { ABookProgress } from "@ValenceMobile/components/TheNowPlayingBar/components/ABookProgress/ABookProgress";

let mockFake = aFakeAudiobookPlayer();

jest.mock("@ValenceMobile/books/thePhonesAudiobookPlayer", () => ({
  thePhonesAudiobookPlayer: () => mockFake.player,
}));

beforeEach(() => {
  mockFake = aFakeAudiobookPlayer();
});

describe("ABookProgress", () => {
  it("follows how far through the whole book it is", async () => {
    const { book, chapters } = anAudiobook();

    await act(() => {
      mockFake.player.open(book, tracksOf(chapters), null);
      mockFake.audio.fire("loadedmetadata");
    });

    await render(<ABookProgress />);

    await act(() => {
      mockFake.player.seek(mockFake.player.read().durationSeconds / 4);
    });

    expect(theDrawnRoot().children[0]).toHaveStyle({ width: "25%" });
  });
});
