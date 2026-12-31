import { act, render, userEvent } from "@testing-library/react-native";
import { Dimensions } from "react-native";
import { installPlatform } from "@ValenceClient/platform/installPlatform";
import { aFakePlatform } from "@ValenceClient/testing/aFakePlatform";
import { CacheScope } from "@ValenceClient/testing/CacheScope";
import { aTrack } from "@ValenceClient/testing/aTrack";
import { thePhonesMusicPlayer } from "@ValenceMobile/music/thePhonesMusicPlayer";
import { aWatchParty } from "@ValenceClient/testing/aWatchParty";
import { aWatchPartyStateWith } from "@ValenceClient/testing/aWatchPartyStateWith";
import { setListeningParty } from "@ValenceClient/party/listeningParty";
import { TheMusicPlayer } from "@ValenceMobile/components/TheMusicPlayer/TheMusicPlayer";
import { usePictureLights } from "@ValenceMobile/hooks/usePictureLights";
import { useIsShortScreen } from "@ValenceMobile/hooks/useIsShortScreen";

jest.mock("@ValenceMobile/hooks/usePictureLights", () => {
  const { usePictureLights: actual } = jest.requireActual<{
    usePictureLights: typeof usePictureLights;
  }>("@ValenceMobile/hooks/usePictureLights");

  return { usePictureLights: jest.fn(actual) };
});

jest.mock("@ValenceMobile/hooks/useIsShortScreen", () => ({
  useIsShortScreen: jest.fn(() => false),
}));

const UPRIGHT = Dimensions.get("window");

const WIDE = { width: 1194, height: 834, scale: 2, fontScale: 2 };

beforeEach(() => {
  installPlatform(aFakePlatform());
  jest.mocked(useIsShortScreen).mockReturnValue(false);
});

afterEach(() => {
  setListeningParty(null);
  Dimensions.set({ window: UPRIGHT, screen: UPRIGHT });
});

const aPlayer = (onArtist = jest.fn(), onAlbum = jest.fn()) => (
  <TheMusicPlayer onArtist={onArtist} onAlbum={onAlbum} onBack={jest.fn()} />
);

describe("TheMusicPlayer", () => {
  it("says so while nothing is playing", async () => {
    thePhonesMusicPlayer().stop();
    const drawn = await render(aPlayer(), { wrapper: CacheScope });

    expect(drawn.getByText("Nothing is playing")).toBeTruthy();
  });

  it("is lit by the colours of a narrowed copy of the cover, not the whole one it draws", async () => {
    await act(() => {
      thePhonesMusicPlayer().play([aTrack(1)], 0);
    });
    jest.mocked(usePictureLights).mockClear();
    await render(aPlayer(), { wrapper: CacheScope });

    const read = jest.mocked(usePictureLights).mock.calls.map(([url]) => url);

    expect(read.length).toBeGreaterThan(0);
    expect(read.every((url) => url?.endsWith("/artwork?size=small"))).toBe(true);
  });

  it("shows the song, opens its artist and its album, and skips on", async () => {
    await act(() => {
      thePhonesMusicPlayer().play([aTrack(1), aTrack(2)], 0, { isOrdered: true });
    });
    const onArtist = jest.fn();
    const onAlbum = jest.fn();
    const drawn = await render(aPlayer(onArtist, onAlbum), { wrapper: CacheScope });

    expect(drawn.getByText("Track 1")).toBeTruthy();

    await userEvent.press(drawn.getByRole("button", { name: "Open Sleep Token" }));
    await userEvent.press(drawn.getByRole("button", { name: "Open Even In Arcadia" }));
    await userEvent.press(drawn.getByRole("button", { name: "Next" }));

    expect(onArtist).toHaveBeenCalledWith(aTrack(1).artists[0]?.id);
    expect(onAlbum).toHaveBeenCalledWith(aTrack(1).album.id);
    expect(thePhonesMusicPlayer().read().current?.id).toBe(aTrack(2).id);
  });

  it("steps shuffle through on, smart and off, saying what the next press does", async () => {
    await act(() => {
      thePhonesMusicPlayer().stop();
      thePhonesMusicPlayer().play([aTrack(1), aTrack(2)], 0);
    });
    const drawn = await render(aPlayer(), { wrapper: CacheScope });

    await userEvent.press(drawn.getByRole("button", { name: "Shuffle" }));

    expect(
      drawn.getByRole("button", { name: "Smart shuffle" }).props.accessibilityState,
    ).toMatchObject({ selected: true });

    await userEvent.press(drawn.getByRole("button", { name: "Smart shuffle" }));
    await userEvent.press(drawn.getByRole("button", { name: "Stop shuffling" }));

    expect(drawn.getByRole("button", { name: "Shuffle" }).props.accessibilityState).toMatchObject({
      selected: false,
    });
  });

  it("hands the song to the host of somebody else’s listening party", async () => {
    await act(() => {
      thePhonesMusicPlayer().stop();
      thePhonesMusicPlayer().play([aTrack(1), aTrack(2)], 0, { isOrdered: true });
    });
    const send = jest.fn();

    await act(() => {
      setListeningParty({
        party: aWatchParty({ kind: "listen", isPlaying: false }),
        hostName: "Dan",
        mayChoose: false,
        mayPlayPause: true,
        maySeek: false,
        send,
      });
    });
    const drawn = await render(aPlayer(), { wrapper: CacheScope });

    expect(drawn.getByRole("button", { name: "Next" }).props.accessibilityState).toMatchObject({
      disabled: true,
    });

    await userEvent.press(drawn.getByRole("button", { name: "Play" }));

    expect(send).toHaveBeenCalledWith(expect.objectContaining({ kind: "play" }));
  });

  it("opens the listening party beside the other ways to send the music elsewhere", async () => {
    await act(() => {
      thePhonesMusicPlayer().stop();
      thePhonesMusicPlayer().play([aTrack(1)], 0);
    });
    const watchParty = aWatchPartyStateWith(jest.fn);
    const drawn = await render(
      <TheMusicPlayer
        onArtist={jest.fn()}
        onAlbum={jest.fn()}
        onBack={jest.fn()}
        watchParty={watchParty}
      />,
      { wrapper: CacheScope },
    );

    await userEvent.press(drawn.getByRole("button", { name: "Party" }));
    await userEvent.press(drawn.getByLabelText("Start a listening party"));

    expect(watchParty.open).toHaveBeenCalledWith(aTrack(1).id, "listen", undefined);
  });

  it("greys the lyrics out for a song that has none", async () => {
    await act(() => {
      thePhonesMusicPlayer().stop();
      thePhonesMusicPlayer().play([aTrack(1)], 0);
    });
    const drawn = await render(aPlayer(), { wrapper: CacheScope });

    expect(drawn.getByRole("button", { name: "Lyrics" }).props.accessibilityState).toMatchObject({
      disabled: true,
    });
  });

  it("lets the lyrics be opened for a song that has some", async () => {
    const asked = jest
      .spyOn(globalThis, "fetch")
      .mockImplementation(() => new Promise<Response>(() => undefined));

    await act(() => {
      thePhonesMusicPlayer().stop();
      thePhonesMusicPlayer().play([aTrack(1, { hasLyrics: true })], 0);
    });
    try {
      const drawn = await render(aPlayer(), { wrapper: CacheScope });

      expect(drawn.getByRole("button", { name: "Lyrics" }).props.accessibilityState).toMatchObject({
        disabled: false,
      });
    } finally {
      asked.mockRestore();
    }
  });

  it("gives a short screen’s foot to the queue, all but the round buttons, until the cover is asked back", async () => {
    jest.mocked(useIsShortScreen).mockReturnValue(true);
    await act(() => {
      thePhonesMusicPlayer().stop();
      thePhonesMusicPlayer().play([aTrack(1), aTrack(2)], 0, { isOrdered: true });
    });
    const drawn = await render(aPlayer(), { wrapper: CacheScope });

    await userEvent.press(drawn.getByRole("button", { name: "Queue" }));

    expect(drawn.queryByRole("button", { name: /(Play|Pause)$/u })).toBeNull();
    expect(drawn.queryByRole("button", { name: "Shuffle" })).toBeNull();
    expect(drawn.queryByRole("button", { name: "Repeat all" })).toBeNull();
    expect(drawn.getByRole("button", { name: "Lyrics" })).toBeTruthy();
    expect(drawn.getByRole("button", { name: "Queue" })).toBeTruthy();
    expect(drawn.getByRole("button", { name: "Devices" })).toBeTruthy();

    await userEvent.press(drawn.getByRole("button", { name: "Show the cover" }));

    expect(drawn.getByRole("button", { name: "Play" })).toBeTruthy();
  });

  it("keeps the play button beside the queue on a screen that is not short", async () => {
    await act(() => {
      thePhonesMusicPlayer().stop();
      thePhonesMusicPlayer().play([aTrack(1), aTrack(2)], 0, { isOrdered: true });
    });
    const drawn = await render(aPlayer(), { wrapper: CacheScope });

    await userEvent.press(drawn.getByRole("button", { name: "Queue" }));

    expect(drawn.getByRole("button", { name: "Play" })).toBeTruthy();
  });

  it("stands the queue beside the player from the start and draws the round buttons once when held wide", async () => {
    Dimensions.set({ window: WIDE, screen: WIDE });
    await act(() => {
      thePhonesMusicPlayer().stop();
      thePhonesMusicPlayer().play([aTrack(1), aTrack(2)], 0, { isOrdered: true });
    });
    const drawn = await render(aPlayer(), { wrapper: CacheScope });

    expect(drawn.getAllByRole("button", { name: "Queue" })).toHaveLength(1);
    expect(drawn.getByRole("button", { name: "Queue" }).props.accessibilityState).toMatchObject({
      selected: true,
    });
    expect(drawn.getByRole("button", { name: "Clear Up Next" })).toBeTruthy();
  });
});
