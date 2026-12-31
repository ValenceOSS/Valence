import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, fireEvent, render, userEvent, waitFor } from "@testing-library/react-native";
import { liveQueries } from "@ValenceClient/query/liveQueries";
import { watchLiveRecording } from "@ValenceClient/live/watchLiveRecording";
import type { ReactNode } from "react";
import { installPlatform } from "@ValenceClient/platform/installPlatform";
import { aFakePlatform } from "@ValenceClient/testing/aFakePlatform";
import { watchLiveChannel } from "@ValenceClient/live/watchLiveChannel";
import { settleTheOrientation } from "@ValenceMobile/platform/settleTheOrientation";
import { rememberLiveLeft } from "@ValenceClient/live/rememberLiveLeft";
import { isTheServerUp } from "@ValenceClient/session/isTheServerUp";
import { theFakePlayer } from "@ValenceMobile/testing/theFakePlayer";
import { ALivePlayer } from "@ValenceMobile/components/ALivePlayer/ALivePlayer";

jest.mock("@ValenceClient/live/watchLiveChannel", () => ({ watchLiveChannel: jest.fn() }));

jest.mock("@ValenceClient/live/watchLiveRecording", () => ({ watchLiveRecording: jest.fn() }));

jest.mock("@ValenceClient/session/isTheServerUp", () => ({ isTheServerUp: jest.fn() }));

jest.mock("@ValenceMobile/platform/settleTheOrientation", () => ({
  settleTheOrientation: jest.fn(() => Promise.resolve()),
}));

const CHANNEL = {
  id: "3fa85f64-5717-4562-b3fc-2c963f66afa6",
  sourceId: "3fa85f64-5717-4562-b3fc-2c963f66afa7",
  number: null,
  name: "Five",
  group: null,
  region: null,
  health: "onAir" as const,
  checkedAt: null,
  hasLogo: false,
  isFavourite: false,
  isEmbedded: false,
  isAdult: false,
  archiveDays: null,
};

const RECORDING = {
  startsAt: "2026-12-04T09:00:00.000Z",
  endsAt: "2026-12-04T10:00:00.000Z",
  title: "Morning news",
  description: null,
};

const STREAM = { value: { manifestUrl: "/api/live/streams/1/index.m3u8" }, refusal: null };

/**
 * Holds what is read beneath a test, with the channel's earlier programmes already read.
 *
 * @param children - What is drawn.
 */
const WithRecordings = ({ children }: { children: ReactNode }) => {
  const cache = new QueryClient({ defaultOptions: { queries: { staleTime: Infinity } } });

  cache.setQueryData(liveQueries.recordings(CHANNEL.id).queryKey, [RECORDING]);

  return <QueryClientProvider client={cache}>{children}</QueryClientProvider>;
};

beforeEach(() => {
  installPlatform(aFakePlatform());
  jest.mocked(watchLiveChannel).mockReturnValue(new Promise(() => undefined));
  jest.mocked(watchLiveRecording).mockReturnValue(new Promise(() => undefined));
  jest.mocked(isTheServerUp).mockReset().mockResolvedValue(true);
});

describe("ALivePlayer", () => {
  it("moves along the channels from either side of play, and leaves", async () => {
    const onPrevious = jest.fn();
    const onNext = jest.fn();
    const onClose = jest.fn();
    const drawn = await render(
      <ALivePlayer
        channel={CHANNEL}
        onNow={null}
        upNext={null}
        now={Date.now()}
        onPrevious={onPrevious}
        onNext={onNext}
        onToggleFavourite={jest.fn()}
        onClose={onClose}
      />,
    );

    await userEvent.press(await drawn.findByLabelText("Previous channel"));
    await userEvent.press(drawn.getByLabelText("Next channel"));
    await userEvent.press(drawn.getByLabelText("Stop watching"));

    expect(onPrevious).toHaveBeenCalled();
    expect(onNext).toHaveBeenCalled();
    await waitFor(() => {
      expect(onClose).toHaveBeenCalled();
    });
  });

  it("offers catch-up only on a channel whose provider keeps an archive", async () => {
    const drawn = await render(
      <ALivePlayer
        channel={CHANNEL}
        onNow={null}
        upNext={null}
        now={Date.now()}
        onToggleFavourite={jest.fn()}
        onClose={jest.fn()}
      />,
    );

    await drawn.findByLabelText("Stop watching");

    expect(drawn.queryByLabelText("Catch up")).toBeNull();
  });

  it("plays a programme caught up on, naming the channel it left, and goes back to live", async () => {
    jest.mocked(watchLiveChannel).mockResolvedValue(STREAM);
    jest.mocked(watchLiveRecording).mockResolvedValue(STREAM);

    const drawn = await render(
      <ALivePlayer
        channel={{ ...CHANNEL, archiveDays: 3 }}
        onNow={null}
        upNext={null}
        now={Date.parse("2026-12-04T12:00:00.000Z")}
        onToggleFavourite={jest.fn()}
        onClose={jest.fn()}
      />,
      { wrapper: WithRecordings },
    );

    await userEvent.press(await drawn.findByLabelText("Catch up"));
    await userEvent.press(await drawn.findByLabelText("Morning news"));

    expect(watchLiveRecording).toHaveBeenLastCalledWith(CHANNEL.id, RECORDING, {
      channelId: CHANNEL.id,
    });

    await userEvent.press(drawn.getByLabelText("Back to live"));

    expect(watchLiveChannel).toHaveBeenLastCalledWith(CHANNEL.id, {
      channelId: CHANNEL.id,
      startsAt: RECORDING.startsAt,
      endsAt: RECORDING.endsAt,
    });
  });

  it("greys out what plays where the channel is refused, and leaves changing channel", async () => {
    jest.mocked(watchLiveChannel).mockResolvedValue({
      value: null,
      refusal: { message: "This provider allows one stream at a time." },
    });

    const drawn = await render(
      <ALivePlayer
        channel={CHANNEL}
        onNow={null}
        upNext={null}
        now={Date.now()}
        onPrevious={jest.fn()}
        onNext={jest.fn()}
        onToggleFavourite={jest.fn()}
        onClose={jest.fn()}
      />,
    );

    expect(await drawn.findByText("This provider allows one stream at a time.")).toBeOnTheScreen();
    expect(drawn.getByLabelText("Play")).toBeDisabled();
    expect(drawn.getByLabelText("Pop out")).toBeDisabled();
    expect(drawn.getByLabelText("Next channel")).toBeEnabled();
  });

  it("turns the phone sideways before it shows the picture, and back once it is closed", async () => {
    let turned: () => void = () => undefined;

    jest
      .mocked(settleTheOrientation)
      .mockClear()
      .mockImplementationOnce(
        () =>
          new Promise((resolve) => {
            turned = resolve;
          }),
      );

    const drawn = await render(
      <ALivePlayer
        channel={CHANNEL}
        onNow={null}
        upNext={null}
        now={Date.now()}
        onToggleFavourite={jest.fn()}
        onClose={jest.fn()}
      />,
    );

    await waitFor(() => {
      expect(settleTheOrientation).toHaveBeenCalledWith(1);
    });
    expect(drawn.queryByLabelText("Stop watching")).toBeNull();

    turned();

    expect(await drawn.findByLabelText("Stop watching")).toBeOnTheScreen();

    await drawn.unmount();

    expect(settleTheOrientation).toHaveBeenLastCalledWith(-1);
  });

  it("names the channel closed just before as the one it is leaving, so its stream is handed on", async () => {
    const left = { channelId: "3fa85f64-5717-4562-b3fc-2c963f66afa8" };

    rememberLiveLeft(left);

    await render(
      <ALivePlayer
        channel={CHANNEL}
        onNow={null}
        upNext={null}
        now={Date.now()}
        onToggleFavourite={jest.fn()}
        onClose={jest.fn()}
      />,
    );

    await waitFor(() => {
      expect(watchLiveChannel).toHaveBeenLastCalledWith(CHANNEL.id, left);
    });
  });

  it("turns the phone upright before it closes, so the picture and the app turn as one", async () => {
    let upright: () => void = () => undefined;
    const onClose = jest.fn();

    jest.mocked(settleTheOrientation).mockClear();

    const drawn = await render(
      <ALivePlayer
        channel={CHANNEL}
        onNow={null}
        upNext={null}
        now={Date.now()}
        onToggleFavourite={jest.fn()}
        onClose={onClose}
      />,
    );

    const stop = await drawn.findByLabelText("Stop watching");

    jest.mocked(settleTheOrientation).mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          upright = resolve;
        }),
    );
    await userEvent.press(stop);

    expect(settleTheOrientation).toHaveBeenLastCalledWith(-1);
    expect(onClose).not.toHaveBeenCalled();

    upright();

    await waitFor(() => {
      expect(onClose).toHaveBeenCalledTimes(1);
    });

    await drawn.unmount();

    expect(jest.mocked(settleTheOrientation).mock.calls.filter(([by]) => by === -1)).toHaveLength(
      1,
    );
  });

  it("tunes in again when the stream is lost, handing the lost one over", async () => {
    jest.mocked(watchLiveChannel).mockReset().mockResolvedValue(STREAM);

    await render(
      <ALivePlayer
        channel={CHANNEL}
        onNow={null}
        upNext={null}
        now={Date.now()}
        onToggleFavourite={jest.fn()}
        onClose={jest.fn()}
      />,
    );
    await waitFor(() => {
      expect(theFakePlayer.source).not.toBeNull();
    });

    await act(() => {
      theFakePlayer.say("statusChange", { status: "error", error: { message: "Gone" } });
    });

    await waitFor(() => {
      expect(watchLiveChannel).toHaveBeenCalledTimes(2);
    });
    expect(watchLiveChannel).toHaveBeenLastCalledWith(CHANNEL.id, { channelId: CHANNEL.id });
  });

  describe("seeking through a programme caught up on", () => {
    const seekTo = async (playedAt: number, made: number) => {
      jest.mocked(watchLiveChannel).mockResolvedValue(STREAM);
      jest.mocked(watchLiveRecording).mockReset().mockResolvedValue(STREAM);

      const drawn = await render(
        <ALivePlayer
          channel={{ ...CHANNEL, archiveDays: 3 }}
          onNow={null}
          upNext={null}
          now={Date.parse("2026-12-04T12:00:00.000Z")}
          onToggleFavourite={jest.fn()}
          onClose={jest.fn()}
        />,
        { wrapper: WithRecordings },
      );

      await userEvent.press(await drawn.findByLabelText("Catch up"));
      await userEvent.press(await drawn.findByLabelText("Morning news"));
      await waitFor(() => {
        expect(theFakePlayer.source).not.toBeNull();
      });

      theFakePlayer.currentTime = playedAt;
      theFakePlayer.bufferedPosition = made;
      await act(() => {
        theFakePlayer.say("timeUpdate", {
          currentTime: playedAt,
          bufferedPosition: made,
          currentLiveTimestamp: null,
          currentOffsetFromLive: null,
        });
      });
      await act(() => {
        void fireEvent(drawn.getByLabelText("Seek through Morning news"), "accessibilityAction", {
          nativeEvent: { actionName: "increment" },
        });
      });
    };

    it("seeks within what has been made", async () => {
      await seekTo(1795, 2000);

      expect(theFakePlayer.currentTime).toBe(1805);
      expect(watchLiveRecording).toHaveBeenCalledTimes(1);
    });

    it("starts the programme again from the minute sought past what has been made", async () => {
      await seekTo(1795, 1800);

      await waitFor(() => {
        expect(watchLiveRecording).toHaveBeenCalledTimes(2);
      });
      expect(watchLiveRecording).toHaveBeenLastCalledWith(
        CHANNEL.id,
        { ...RECORDING, startsAt: "2026-12-04T09:30:00.000Z" },
        { channelId: CHANNEL.id, startsAt: RECORDING.startsAt, endsAt: RECORDING.endsAt },
      );
    });
  });

  it("plays the earlier programme it is asked to start on, in place of the channel live", async () => {
    jest.mocked(watchLiveChannel).mockReset().mockResolvedValue(STREAM);
    jest.mocked(watchLiveRecording).mockReset().mockResolvedValue(STREAM);

    const drawn = await render(
      <ALivePlayer
        channel={{ ...CHANNEL, archiveDays: 3 }}
        onNow={null}
        upNext={null}
        now={Date.parse("2026-12-04T12:00:00.000Z")}
        onToggleFavourite={jest.fn()}
        onClose={jest.fn()}
        startsOn={RECORDING}
      />,
      { wrapper: WithRecordings },
    );

    expect(await drawn.findByLabelText("Back to live")).toBeOnTheScreen();
    expect(jest.mocked(watchLiveRecording).mock.calls[0]?.slice(0, 2)).toEqual([
      CHANNEL.id,
      RECORDING,
    ]);
    expect(watchLiveChannel).not.toHaveBeenCalled();
  });
});
