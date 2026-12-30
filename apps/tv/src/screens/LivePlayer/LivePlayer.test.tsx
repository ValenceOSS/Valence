import { act, fireEvent, render, waitFor } from "@testing-library/react-native";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { LIVE_LEFT } from "@ValenceClient/live/LIVE_LEFT";
import { liveQueries } from "@ValenceClient/query/liveQueries";
import { rememberServerAddress } from "@ValenceClient/session/serverAddress";
import { aLiveChannel } from "@ValenceClient/testing/aLiveChannel";
import { aLiveProgramme } from "@ValenceClient/testing/aLiveProgramme";
import { keepTheSessionToken } from "@ValenceTv/platform/theSessionToken";
import { aFakeVideoPlayer as mockAFakeVideoPlayer } from "@ValenceTv/testing/aFakeVideoPlayer";
import { LivePlayer } from "@ValenceTv/screens/LivePlayer/LivePlayer";
import { startInsideAHalfHour } from "@ValenceTv/testing/startInsideAHalfHour";
import type {
  LiveChannel,
  LiveLeaving,
  LiveRecording,
  LiveStream,
} from "@ValenceContracts/schemas/LiveTv";
import type { Sent } from "@ValenceClient/requests/sendToRequests";

type Heard = (event: { eventType: string; eventKeyAction?: number }) => void;

const mockRemote = new Set<Heard>();

const mockVideo = { current: mockAFakeVideoPlayer() };

const mockMenu: { back: (() => void) | null } = { back: null };

const mockWatch = jest.fn<Promise<Sent<LiveStream | null>>, [string]>();
const mockWatchRecording = jest.fn<
  Promise<Sent<LiveStream | null>>,
  [string, LiveRecording, LiveLeaving | null]
>();
const mockLeft: (LiveLeaving | null)[] = [];

jest.mock("react-native/Libraries/Components/TV/TVEventHandler", () => ({
  __esModule: true,
  default: {
    addListener: (heard: Heard) => {
      mockRemote.add(heard);

      return {
        remove: () => {
          mockRemote.delete(heard);
        },
      };
    },
  },
}));

jest.mock("@ValenceClient/session/isTheServerUp", () => ({
  isTheServerUp: () => Promise.resolve(true),
}));

jest.mock("expo-video", () => ({
  useVideoPlayer: () => mockVideo.current,
  VideoView: () => null,
}));

jest.mock("@ValenceTv/navigation/useMenuButton", () => ({
  useMenuButton: (back: (() => void) | null) => {
    mockMenu.back = back;
  },
}));

jest.mock("@ValenceClient/live/watchLiveChannel", () => ({
  watchLiveChannel: (id: string, leaving: LiveLeaving | null = null) => {
    mockLeft.push(leaving);

    return mockWatch(id);
  },
}));

jest.mock("@ValenceClient/live/watchLiveRecording", () => ({
  watchLiveRecording: (id: string, recording: LiveRecording, leaving: LiveLeaving | null = null) =>
    mockWatchRecording(id, recording, leaving),
}));

const press = (eventType: string) =>
  act(() => {
    for (const heard of mockRemote) {
      heard({ eventType, eventKeyAction: 1 });
    }
  });

const HOUR_MS = 60 * 60 * 1000;

const HALF_HOUR_MS = HOUR_MS / 2;

const NEWS = aLiveChannel({ id: "00000000-0000-4000-8000-00000000c001", name: "News 24" });

const FILMS = aLiveChannel({
  id: "00000000-0000-4000-8000-00000000c002",
  name: "Film Four",
  isFavourite: true,
});

const QUIET = aLiveChannel({ id: "00000000-0000-4000-8000-00000000c003", name: "Quiet Hours" });

const aStream = (path: string): Sent<LiveStream | null> => ({
  value: { manifestUrl: path },
  refusal: { message: "" },
});

const ARCHIVED = aLiveChannel({
  id: "00000000-0000-4000-8000-00000000c004",
  name: "Catch-Up One",
  archiveDays: 3,
});

const drawPlayer = async (
  channelId: string,
  onLeave = jest.fn(),
  onShowing = jest.fn(),
  channels: LiveChannel[] = [NEWS, FILMS, QUIET],
  recordings: LiveRecording[] = [],
  startsOn: LiveRecording | undefined = undefined,
) => {
  const cache = new QueryClient({
    defaultOptions: { queries: { retry: false, staleTime: Infinity, gcTime: Infinity } },
  });
  const now = Date.now();
  const from = Math.floor(now / HALF_HOUR_MS) * HALF_HOUR_MS;

  cache.setQueryData(
    liveQueries.guide(new Date(from).toISOString(), new Date(from + 4 * HOUR_MS).toISOString())
      .queryKey,
    {
      hasProxy: false,
      channels,
      programmes: [
        aLiveProgramme(FILMS.id, "Arrival", now - HALF_HOUR_MS, now + HALF_HOUR_MS),
        aLiveProgramme(FILMS.id, "Dune", now + HALF_HOUR_MS, now + 3 * HOUR_MS),
      ],
    },
  );

  cache.setQueryData(liveQueries.recordings(ARCHIVED.id).queryKey, recordings);

  const drawn = await render(
    <QueryClientProvider client={cache}>
      <LivePlayer
        channelId={channelId}
        onLeave={onLeave}
        onShowing={onShowing}
        startsOn={startsOn}
      />
    </QueryClientProvider>,
  );

  return { ...drawn, onLeave, onShowing };
};

describe("LivePlayer", () => {
  let putTheClockBack: () => void;

  beforeEach(() => {
    putTheClockBack = startInsideAHalfHour();
    mockVideo.current = mockAFakeVideoPlayer();
    mockWatch.mockReset();
    mockWatch.mockImplementation((id) => Promise.resolve(aStream(`/api/live/relay/${id}`)));
    mockWatchRecording.mockReset();
    mockWatchRecording.mockImplementation((id) =>
      Promise.resolve(aStream(`/api/live/recording/${id}`)),
    );
    mockLeft.length = 0;
    LIVE_LEFT.leaving = null;
    rememberServerAddress("https://valence.test");
    keepTheSessionToken("a-session");
  });

  afterEach(() => {
    putTheClockBack();
    mockRemote.clear();
  });

  it("plays the channel chosen, asked for as whoever is signed in", async () => {
    await drawPlayer(FILMS.id);

    await waitFor(() => {
      expect(mockVideo.current.replaceAsync).toHaveBeenCalledWith({
        uri: `https://valence.test/api/live/relay/${FILMS.id}`,
        headers: { authorization: "Bearer a-session" },
        contentType: "hls",
      });
    });
    expect(mockVideo.current.play).toHaveBeenCalled();
  });

  it("says what is on now and what is on next over the picture", async () => {
    const drawn = await drawPlayer(FILMS.id);

    expect(drawn.getByText("Film Four")).toBeOnTheScreen();
    expect(drawn.getByText("Arrival")).toBeOnTheScreen();
    expect(drawn.getByText(/Next at .*: Dune$/)).toBeOnTheScreen();
  });

  it("changes channel with up and down, favourites first, starting the stream once it rests", async () => {
    const drawn = await drawPlayer(FILMS.id);

    await waitFor(() => {
      expect(mockWatch).toHaveBeenCalledWith(FILMS.id);
    });

    await press("down");

    expect(drawn.getByText("News 24")).toBeOnTheScreen();
    expect(mockWatch).not.toHaveBeenCalledWith(NEWS.id);

    await waitFor(() => {
      expect(mockWatch).toHaveBeenCalledWith(NEWS.id);
    });

    await press("up");
    await press("up");

    expect(drawn.getByText("Quiet Hours")).toBeOnTheScreen();
  });

  it("says a channel that is a web page plays on a computer or phone", async () => {
    mockWatch.mockResolvedValue({
      value: { embedUrl: "https://example.com/live" },
      refusal: { message: "" },
    });

    const drawn = await drawPlayer(FILMS.id);

    expect(
      await drawn.findByText("This channel plays on a computer or phone, not on a TV."),
    ).toBeOnTheScreen();
  });

  it("says why the server would not play a channel", async () => {
    mockWatch.mockResolvedValue({
      value: null,
      refusal: { message: "The stream’s server didn’t answer." },
    });

    const drawn = await drawPlayer(NEWS.id);

    expect(await drawn.findByText("The stream’s server didn’t answer.")).toBeOnTheScreen();
  });

  it("goes back to the guide with the channel last watched", async () => {
    const drawn = await drawPlayer(FILMS.id);

    await press("down");
    await act(() => {
      mockMenu.back?.();
    });

    expect(drawn.onLeave).toHaveBeenCalledWith(NEWS.id);
  });

  it("puts the details away first where the picture is playing", async () => {
    const drawn = await drawPlayer(FILMS.id);

    await act(() => {
      mockVideo.current.tell("statusChange", { status: "readyToPlay" });
    });
    await act(() => {
      mockMenu.back?.();
    });

    expect(drawn.onLeave).not.toHaveBeenCalled();

    await act(() => {
      mockMenu.back?.();
    });

    expect(drawn.onLeave).toHaveBeenCalledWith(FILMS.id);
  });

  it("says which channel it is showing as the remote changes it", async () => {
    const drawn = await drawPlayer(FILMS.id);

    await press("down");

    expect(drawn.onShowing).toHaveBeenCalledWith(FILMS.id);
    expect(drawn.onShowing).toHaveBeenLastCalledWith(NEWS.id);
  });

  it("names a channel still starting as the one it leaves, so its stream is handed on", async () => {
    mockWatch.mockImplementation(() => new Promise(() => undefined));

    await drawPlayer(FILMS.id);

    await waitFor(() => {
      expect(mockWatch).toHaveBeenCalledWith(FILMS.id);
    });
    await press("down");
    await waitFor(() => {
      expect(mockWatch).toHaveBeenCalledWith(NEWS.id);
    });

    expect(mockLeft.at(-1)).toEqual({ channelId: FILMS.id });
  });

  it("takes no news of the last channel’s stream as news of the next", async () => {
    const drawn = await drawPlayer(FILMS.id);

    await waitFor(() => {
      expect(mockVideo.current.replaceAsync).toHaveBeenCalledTimes(1);
    });

    mockVideo.current.replaceAsync.mockImplementation(() => new Promise(() => {}));
    await press("down");
    await waitFor(() => {
      expect(mockVideo.current.replaceAsync).toHaveBeenCalledTimes(2);
    });
    await act(() => {
      mockVideo.current.tell("statusChange", { status: "readyToPlay" });
    });
    await act(() => {
      mockMenu.back?.();
    });

    expect(drawn.onLeave).toHaveBeenCalledWith(NEWS.id);
  });

  it("tunes in again when the stream is lost, handing the lost one over", async () => {
    await drawPlayer(FILMS.id);

    await waitFor(() => {
      expect(mockVideo.current.play).toHaveBeenCalled();
    });
    await act(() => {
      mockVideo.current.tell("statusChange", { status: "error", error: { message: "Gone" } });
    });

    await waitFor(() => {
      expect(mockWatch).toHaveBeenCalledTimes(2);
    });
    expect(mockLeft.at(-1)).toEqual({ channelId: FILMS.id });
  });

  it("tunes in again when the stream stops for too long", async () => {
    await drawPlayer(FILMS.id);

    await waitFor(() => {
      expect(mockVideo.current.play).toHaveBeenCalled();
    });

    jest.useFakeTimers();

    try {
      await act(() => {
        mockVideo.current.tell("statusChange", { status: "loading" });
      });
      await act(() => {
        jest.advanceTimersByTime(9000);
      });

      expect(mockWatch).toHaveBeenCalledTimes(1);

      await act(async () => {
        jest.advanceTimersByTime(1000);
        await Promise.resolve();
      });
    } finally {
      jest.useRealTimers();
    }

    await waitFor(() => {
      expect(mockWatch).toHaveBeenCalledTimes(2);
    });
  });

  it("says the channel sent no pictures where it never starts", async () => {
    jest.useFakeTimers();

    try {
      mockVideo.current.replaceAsync.mockImplementation(() => new Promise(() => {}));

      const drawn = await drawPlayer(FILMS.id);

      await act(() => {
        jest.advanceTimersByTime(20_000);
      });

      expect(drawn.getByText(/sent no pictures/)).toBeOnTheScreen();
    } finally {
      jest.useRealTimers();
    }
  });

  describe("catching up", () => {
    const now = Date.now();
    const EARLIER: LiveRecording = {
      startsAt: new Date(now - 2 * HOUR_MS).toISOString(),
      endsAt: new Date(now - HOUR_MS).toISOString(),
      title: "The Morning Show",
      description: null,
    };
    const drawArchived = () =>
      drawPlayer(ARCHIVED.id, jest.fn(), jest.fn(), [ARCHIVED, NEWS], [EARLIER]);

    it("says right lists earlier programmes only on a channel whose provider keeps an archive", async () => {
      const archived = await drawArchived();

      expect(
        archived.getByText("Up and down change the channel, and right lists earlier programmes"),
      ).toBeOnTheScreen();

      const plain = await drawPlayer(NEWS.id);

      await press("right");

      expect(plain.getByText("Up and down change the channel")).toBeOnTheScreen();
      expect(plain.queryByText("Catch up")).toBeNull();
    });

    it("plays the earlier programme it was opened on, in place of the channel live", async () => {
      await drawPlayer(ARCHIVED.id, jest.fn(), jest.fn(), [ARCHIVED, NEWS], [EARLIER], EARLIER);

      await waitFor(() => {
        expect(mockWatchRecording).toHaveBeenCalledWith(ARCHIVED.id, EARLIER, null);
      });
      expect(mockWatch).not.toHaveBeenCalled();
    });

    it("says which channel it is tuning in to while it starts", async () => {
      mockWatch.mockImplementation(() => new Promise(() => undefined));

      const drawn = await drawPlayer(ARCHIVED.id, jest.fn(), jest.fn(), [ARCHIVED, NEWS]);

      expect(await drawn.findByText("Tuning in to Catch-Up One…")).toBeOnTheScreen();
    });

    it("plays an earlier programme from its start, naming the channel it left", async () => {
      const drawn = await drawArchived();

      await waitFor(() => {
        expect(mockWatch).toHaveBeenCalledWith(ARCHIVED.id);
      });
      await press("right");
      await fireEvent.press(await drawn.findByLabelText(/The Morning Show, /));

      await waitFor(() => {
        expect(mockWatchRecording).toHaveBeenCalledWith(ARCHIVED.id, EARLIER, {
          channelId: ARCHIVED.id,
        });
      });
      expect(
        drawn.getByText("Left and right move through it, and Back returns to live"),
      ).toBeOnTheScreen();
    });

    it("starts the programme again from the minute stepped past what has been made", async () => {
      const drawn = await drawArchived();

      await waitFor(() => {
        expect(mockWatch).toHaveBeenCalledWith(ARCHIVED.id);
      });
      await press("right");
      await fireEvent.press(await drawn.findByLabelText(/The Morning Show, /));
      await waitFor(() => {
        expect(mockWatchRecording).toHaveBeenCalledTimes(1);
      });

      mockVideo.current.currentTime = 1795;
      mockVideo.current.bufferedPosition = 1800;
      await press("right");

      await waitFor(() => {
        expect(mockWatchRecording).toHaveBeenCalledTimes(2);
      });
      expect(mockWatchRecording).toHaveBeenLastCalledWith(
        ARCHIVED.id,
        {
          ...EARLIER,
          startsAt: new Date(Date.parse(EARLIER.startsAt) + 30 * 60 * 1000).toISOString(),
        },
        { channelId: ARCHIVED.id, startsAt: EARLIER.startsAt, endsAt: EARLIER.endsAt },
      );
      await waitFor(() => {
        expect(mockVideo.current.seekBy).toHaveBeenLastCalledWith(
          5 - mockVideo.current.currentTime,
        );
      });
    });

    it("steps through the programme with left and right, and goes back to live with Back", async () => {
      const drawn = await drawArchived();

      await waitFor(() => {
        expect(mockWatch).toHaveBeenCalledWith(ARCHIVED.id);
      });
      await press("right");
      await fireEvent.press(await drawn.findByLabelText(/The Morning Show, /));
      await waitFor(() => {
        expect(mockVideo.current.replaceAsync).toHaveBeenLastCalledWith(
          expect.objectContaining({
            uri: `https://valence.test/api/live/recording/${ARCHIVED.id}`,
          }),
        );
      });

      mockVideo.current.currentTime = 100;
      mockVideo.current.bufferedPosition = 600;
      await press("right");
      await press("left");

      expect(mockVideo.current.seekBy.mock.calls).toEqual([[10], [-10]]);

      await act(() => {
        mockVideo.current.tell("statusChange", { status: "readyToPlay" });
      });
      await act(() => {
        mockMenu.back?.();
      });
      await act(() => {
        mockMenu.back?.();
      });

      await waitFor(() => {
        expect(mockLeft.at(-1)).toEqual({
          channelId: ARCHIVED.id,
          startsAt: EARLIER.startsAt,
          endsAt: EARLIER.endsAt,
        });
      });
    });
  });
});
