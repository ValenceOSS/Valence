import { act, render, userEvent } from "@testing-library/react-native";
import { installPlatform } from "@ValenceClient/platform/installPlatform";
import { aFakePlatform } from "@ValenceClient/testing/aFakePlatform";
import { CacheScope } from "@ValenceClient/testing/CacheScope";
import { aTrack } from "@ValenceClient/testing/aTrack";
import { tracksOf } from "@ValenceClient/books/tracksOf";
import { anAudiobook } from "@ValenceClient/testing/anAudiobook";
import { thePhonesMusicPlayer } from "@ValenceMobile/music/thePhonesMusicPlayer";
import { aFakeAudiobookPlayer } from "@ValenceMobile/testing/aFakeAudiobookPlayer";
import { TheNowPlayingBar } from "@ValenceMobile/components/TheNowPlayingBar/TheNowPlayingBar";
import { usePictureLights } from "@ValenceMobile/hooks/usePictureLights";

jest.mock("@ValenceMobile/hooks/usePictureLights", () => {
  const { usePictureLights: actual } = jest.requireActual<{
    usePictureLights: typeof usePictureLights;
  }>("@ValenceMobile/hooks/usePictureLights");

  return { usePictureLights: jest.fn(actual) };
});

let mockFake = aFakeAudiobookPlayer();

jest.mock("@ValenceMobile/books/thePhonesAudiobookPlayer", () => ({
  thePhonesAudiobookPlayer: () => mockFake.player,
}));

beforeEach(() => {
  installPlatform(aFakePlatform());
  mockFake = aFakeAudiobookPlayer();
});

describe("TheNowPlayingBar", () => {
  it("is tinted by a narrowed copy of the cover, not the whole one", async () => {
    await act(() => {
      thePhonesMusicPlayer().play([aTrack(1)], 0);
    });
    await render(<TheNowPlayingBar onOpen={jest.fn()} />, { wrapper: CacheScope });

    expect(usePictureLights).toHaveBeenLastCalledWith(
      expect.stringMatching(/\/artwork\?size=small$/u),
    );
  });

  it("draws nothing while nothing is playing", async () => {
    thePhonesMusicPlayer().stop();
    const drawn = await render(<TheNowPlayingBar onOpen={jest.fn()} />, { wrapper: CacheScope });

    expect(drawn.toJSON()).toBeNull();
  });

  it("shows what is playing, and opens the player when pressed", async () => {
    await act(() => {
      thePhonesMusicPlayer().play([aTrack(1)], 0);
    });
    const onOpen = jest.fn();
    const drawn = await render(<TheNowPlayingBar onOpen={onOpen} />, { wrapper: CacheScope });

    expect(drawn.getByText("Track 1")).toBeTruthy();

    await userEvent.press(drawn.getByRole("button", { name: "Open the player" }));

    expect(onOpen).toHaveBeenCalledWith("music");
  });

  it("names the artists under the song playing here, and offers somewhere else to play it", async () => {
    await act(() => {
      thePhonesMusicPlayer().play([aTrack(2)], 0);
    });
    const drawn = await render(<TheNowPlayingBar onOpen={jest.fn()} />, { wrapper: CacheScope });

    expect(drawn.getByText("Track 2")).toBeTruthy();
    expect(drawn.getAllByText("Sleep Token").length).toBeGreaterThan(0);
    expect(drawn.getByRole("button", { name: "Play on another device" })).toBeTruthy();
  });

  it("shows the book being heard instead, going on thirty seconds and opening its player", async () => {
    const { book, chapters } = anAudiobook();

    await act(() => {
      mockFake.player.open(book, tracksOf(chapters), null);
      mockFake.audio.fire("loadedmetadata");
      mockFake.audio.fire("playing");
    });
    const onOpen = jest.fn();
    const drawn = await render(<TheNowPlayingBar onOpen={onOpen} />, { wrapper: CacheScope });

    expect(drawn.getByText("Red Rising")).toBeTruthy();
    expect(drawn.getByText("Pierce Brown")).toBeTruthy();

    await userEvent.press(drawn.getByRole("button", { name: "Skip forward 30 seconds" }));
    await userEvent.press(drawn.getByRole("button", { name: "Open the player" }));

    expect(mockFake.player.read().bookPositionSeconds).toBe(30);
    expect(onOpen).toHaveBeenCalledWith("book");
  });
});
