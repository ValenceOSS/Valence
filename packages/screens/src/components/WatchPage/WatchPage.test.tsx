import { NO_PROFILE_CONTROLS } from "@ValenceContracts/constants/NO_PROFILE_CONTROLS";
import { screen, act, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { renderInAShell } from "@ValenceScreens/testing/renderInAShell";
import { aShell } from "@ValenceClient/testing/aShell";
import { aWatchParty } from "@ValenceClient/testing/aWatchParty";
import { aPartyMember } from "@ValenceClient/testing/aPartyMember";
import { aWatchPartyStateWith } from "@ValenceClient/testing/aWatchPartyStateWith";
import { WatchPage } from "@ValenceScreens/components/WatchPage/WatchPage";
import { DEFAULT_DISCORD_PRESENCE } from "@ValenceContracts/schemas/DiscordPresence";
import type { VideoPlayerProps } from "@ValenceScreens/components/VideoPlayer/VideoPlayer.types";
import type { fetchPreRoll } from "@ValenceClient/playback/fetchPreRoll";
import type * as PreRollHook from "@ValenceClient/playback/usePreRoll";
import type { ViewerProfile } from "@ValenceContracts/schemas/ViewerProfile";
import { PLUS_JAKARTA_SANS_AS_STORED } from "@ValenceContracts/schemas/LetterFont";

const drawn = vi.hoisted((): { player: VideoPlayerProps | null } => ({ player: null }));

const held = vi.hoisted(() => ({ isKids: false, asksForClips: false }));

const clips = vi.hoisted(() => ({
  fetchPreRoll: vi.fn<typeof fetchPreRoll>(),
}));

vi.mock("@ValenceClient/playback/fetchPreRoll", () => clips);

vi.mock("@ValenceClient/playback/usePreRoll", async (importOriginal) => {
  const real = await importOriginal<typeof PreRollHook>();

  return {
    usePreRoll: (...asked: Parameters<typeof real.usePreRoll>) =>
      held.asksForClips ? real.usePreRoll(...asked) : { kind: "none" },
  };
});

vi.mock("@ValenceClient/profiles/useIsWatchingKids", () => ({
  useIsWatchingKids: () => held.isKids,
}));

vi.mock("@ValenceScreens/components/VideoPlayer/VideoPlayer", () => ({
  VideoPlayer: (props: VideoPlayerProps) => {
    drawn.player = props;

    return (
      <p>
        playing {props.media.title} from {String(props.startSeconds)}
      </p>
    );
  },
}));

const ARRIVAL = {
  id: "9c858901-8a57-4791-81fe-4c455b099bc9",
  libraryId: "3f2504e0-4f89-41d3-9a0c-0305e82c3301",
  title: "Arrival",
  year: 2016,
  durationSeconds: 6960,
  width: 3840,
  height: 2160,
  videoCodec: "hevc",
  videoRange: "HDR10",
  addedAt: "2026-08-10T00:00:00.000Z",
  hasPoster: false,
  hasBackdrop: false,
  hasLogo: false,
  seriesId: null,
};

const known = new Map([[ARRIVAL.id, ARRIVAL]]);

beforeEach(() => {
  drawn.player = null;
  held.isKids = false;
  held.asksForClips = false;
  clips.fetchPreRoll.mockReset().mockResolvedValue([]);
  vi.useFakeTimers({ shouldAdvanceTime: true });
  window.history.replaceState(null, "", `/watch/${ARRIVAL.id}`);
});

afterEach(() => {
  vi.useRealTimers();
});

describe("WatchPage", () => {
  it("plays the clips for a title one after another before starting it", async () => {
    held.asksForClips = true;
    clips.fetchPreRoll.mockImplementation((_, moment) =>
      Promise.resolve(
        moment === "start"
          ? [
              { id: "0123456789abcdef", address: "/api/pre-roll/one", isSkippable: true },
              { id: "fedcba9876543210", address: "/api/pre-roll/two", isSkippable: false },
            ]
          : [],
      ),
    );
    vi.spyOn(HTMLMediaElement.prototype, "play").mockResolvedValue();
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });

    renderInAShell(<WatchPage />, { known });

    await user.click(await screen.findByRole("button", { name: "Skip" }));

    expect(screen.queryByRole("button", { name: "Skip" })).not.toBeInTheDocument();
    expect(screen.queryByText("playing Arrival from 0")).not.toBeInTheDocument();

    act(() => {
      vi.advanceTimersByTime(6000);
    });

    expect(await screen.findByText("playing Arrival from 0")).toBeInTheDocument();
  });

  it("holds the wordmark up until it knows what it is playing", () => {
    renderInAShell(<WatchPage />, { title: "Living Room" });

    expect(screen.getByRole("status", { name: "Loading" })).toBeInTheDocument();
  });

  it("starts where the server says this viewer got to", () => {
    renderInAShell(<WatchPage />, {
      known,
      progress: new Map([
        [
          ARRIVAL.id,
          {
            mediaId: ARRIVAL.id,
            positionSeconds: 1800.6,
            durationSeconds: 6960,
            isFinished: false,
            updatedAt: "2026-08-10T00:00:00.000Z",
          },
        ],
      ]),
    });

    expect(screen.getByText("playing Arrival from 1800")).toBeInTheDocument();
  });

  it("waits for the saved position before starting, rather than beginning at the top", () => {
    renderInAShell(<WatchPage />, {
      known,
      isProgressReady: false,
      progress: new Map([
        [
          ARRIVAL.id,
          {
            mediaId: ARRIVAL.id,
            positionSeconds: 1800.6,
            durationSeconds: 6960,
            isFinished: false,
            updatedAt: "2026-08-10T00:00:00.000Z",
          },
        ],
      ]),
    });

    expect(screen.getByRole("status", { name: "Loading" })).toBeInTheDocument();
    expect(drawn.player).toBeNull();
  });

  it("opens somebody on screen, to come back to where the film was left and outside the party", async () => {
    const setStartOverride = vi.fn();

    renderInAShell(<WatchPage />, { known, setStartOverride });
    act(() => {
      drawn.player?.onScreen?.onOpenPerson(7, 1234.6);
    });

    expect(setStartOverride).toHaveBeenCalledWith({ mediaId: ARRIVAL.id, seconds: 1234 });
    await waitFor(() => {
      expect(window.location.search).toBe("?person=7");
    });

    act(() => {
      window.history.back();
    });
    await waitFor(() => {
      expect(window.location.pathname).toBe(`/watch/${ARRIVAL.id}`);
    });
    expect(window.location.search).toBe("");
  });

  it("does not wait for the saved position when something already asked for one", () => {
    renderInAShell(<WatchPage />, {
      known,
      isProgressReady: false,
      startOverride: { mediaId: ARRIVAL.id, seconds: 42 },
    });

    expect(screen.getByText("playing Arrival from 42")).toBeInTheDocument();
  });

  it("starts a finished thing again rather than at its credits", () => {
    renderInAShell(<WatchPage />, {
      known,
      progress: new Map([
        [
          ARRIVAL.id,
          {
            mediaId: ARRIVAL.id,
            positionSeconds: 6950,
            durationSeconds: 6960,
            isFinished: true,
            updatedAt: "2026-08-10T00:00:00.000Z",
          },
        ],
      ]),
    });

    expect(screen.getByText("playing Arrival from 0")).toBeInTheDocument();
  });

  it("waits for the room before starting, where the address invited it to one", () => {
    window.history.replaceState(null, "", `/watch/${ARRIVAL.id}?party=party-1`);

    renderInAShell(<WatchPage />, { known });

    expect(screen.getByRole("status", { name: "Joining the watch party" })).toBeInTheDocument();
  });

  it("gives up waiting for a room that never answers, rather than holding the screen", () => {
    window.history.replaceState(null, "", `/watch/${ARRIVAL.id}?party=party-1`);

    renderInAShell(<WatchPage />, { known });

    act(() => {
      vi.advanceTimersByTime(6000);
    });

    expect(screen.getByText("playing Arrival from 0")).toBeInTheDocument();
  });

  it("asks to join the party the address named", () => {
    window.history.replaceState(null, "", `/watch/${ARRIVAL.id}?party=party-1`);

    const join = vi.fn();
    const shell = aShell({ known });

    renderInAShell(<WatchPage />, { known, watchParty: { ...shell.watchParty, join } });

    expect(join).toHaveBeenCalledWith("party-1");
  });

  it("reports where it has got to, but not on every tick", () => {
    const reportProgress = vi.fn();

    renderInAShell(<WatchPage />, { known, reportProgress });

    act(() => {
      drawn.player?.onProgress?.(1, 6960);
      drawn.player?.onProgress?.(2, 6960);
    });

    expect(reportProgress).not.toHaveBeenCalled();

    act(() => {
      drawn.player?.onProgress?.(30, 6960);
    });

    expect(reportProgress).toHaveBeenCalledWith(
      expect.objectContaining({ mediaId: ARRIVAL.id, positionSeconds: 30 }),
    );
  });

  it("counts down to the next episode only while it will start without asking", async () => {
    const episode = (id: string, episodeNumber: number) => ({
      ...ARRIVAL,
      id,
      title: `Episode ${episodeNumber.toString()}`,
      durationSeconds: 1800,
      seriesId: "b7a1c2d3-0000-4000-8000-000000000001",
      seriesTitle: "A Show",
      seasonNumber: 1,
      episodeNumber,
    });
    const first = episode("a1a1a1a1-0000-4000-8000-000000000001", 1);
    const second = episode("a1a1a1a1-0000-4000-8000-000000000002", 2);
    const third = episode("a1a1a1a1-0000-4000-8000-000000000003", 3);
    const watcher: ViewerProfile = {
      id: "00000000-0000-4000-8000-000000000002",
      name: "Viewer",
      colour: "#3a8ee8",
      avatar: { kind: "initial", font: PLUS_JAKARTA_SANS_AS_STORED },
      askStillWatchingAfter: 1,
      showsWhatIamWatching: false,
      discordPresence: DEFAULT_DISCORD_PRESENCE,
      prefersBestCopy: false,
      showsSeasonalRows: true,
      skipsIntros: false,
      showsOnScreen: true,
      language: null,
      isOwner: true,
      hasPin: false,
      ...NO_PROFILE_CONTROLS,
      mayRequest: true,
      createdAt: "2026-01-01T00:00:00.000Z",
      updatedAt: "2026-01-01T00:00:00.000Z",
    };
    window.history.replaceState(null, "", `/watch/${first.id}`);

    renderInAShell(<WatchPage />, {
      known: new Map([first, second, third].map((one) => [one.id, one])),
      watcher,
    });

    expect(drawn.player?.willCarryOn).toBe(true);

    act(() => {
      drawn.player?.onEnded?.();
    });

    await vi.waitFor(() => {
      expect(drawn.player?.media.id).toBe(second.id);
    });

    expect(drawn.player?.willCarryOn).toBe(false);
  });

  it("never starts the next episode by itself for a kids’ profile, though it still offers it", async () => {
    held.isKids = true;

    const episode = (id: string, episodeNumber: number) => ({
      ...ARRIVAL,
      id,
      title: `Episode ${episodeNumber.toString()}`,
      durationSeconds: 1800,
      seriesId: "b7a1c2d3-0000-4000-8000-000000000001",
      seriesTitle: "A Show",
      seasonNumber: 1,
      episodeNumber,
    });
    const first = episode("a1a1a1a1-0000-4000-8000-000000000001", 1);
    const second = episode("a1a1a1a1-0000-4000-8000-000000000002", 2);
    window.history.replaceState(null, "", `/watch/${first.id}`);

    renderInAShell(<WatchPage />, {
      known: new Map([first, second].map((one) => [one.id, one])),
    });

    expect(drawn.player?.willCarryOn).toBe(false);
    expect(drawn.player?.following?.id).toBe(second.id);

    act(() => {
      drawn.player?.onEnded?.();
    });

    await waitFor(() => {
      expect(window.location.pathname).not.toContain("/watch/");
    });
    expect(window.location.search).toContain(first.id);
    expect(drawn.player?.media.id).not.toBe(second.id);
  });

  it("has the player ask whether anybody is still watching in place of the next, once enough have followed on, and counts afresh from a yes", async () => {
    const episode = (id: string, episodeNumber: number) => ({
      ...ARRIVAL,
      id,
      title: `Episode ${episodeNumber.toString()}`,
      durationSeconds: 1800,
      seriesId: "b7a1c2d3-0000-4000-8000-000000000001",
      seriesTitle: "A Show",
      seasonNumber: 1,
      episodeNumber,
    });
    const first = episode("a1a1a1a1-0000-4000-8000-000000000001", 1);
    const second = episode("a1a1a1a1-0000-4000-8000-000000000002", 2);
    const third = episode("a1a1a1a1-0000-4000-8000-000000000003", 3);
    const fourth = episode("a1a1a1a1-0000-4000-8000-000000000004", 4);
    const fifth = episode("a1a1a1a1-0000-4000-8000-000000000005", 5);
    const watcher: ViewerProfile = {
      id: "00000000-0000-4000-8000-000000000002",
      name: "Viewer",
      colour: "#3a8ee8",
      avatar: { kind: "initial", font: PLUS_JAKARTA_SANS_AS_STORED },
      askStillWatchingAfter: 1,
      showsWhatIamWatching: false,
      discordPresence: DEFAULT_DISCORD_PRESENCE,
      prefersBestCopy: false,
      showsSeasonalRows: true,
      skipsIntros: false,
      showsOnScreen: true,
      language: null,
      isOwner: true,
      hasPin: false,
      ...NO_PROFILE_CONTROLS,
      mayRequest: true,
      createdAt: "2026-01-01T00:00:00.000Z",
      updatedAt: "2026-01-01T00:00:00.000Z",
    };
    window.history.replaceState(null, "", `/watch/${first.id}`);

    renderInAShell(<WatchPage />, {
      known: new Map([first, second, third, fourth, fifth].map((one) => [one.id, one])),
      watcher,
    });

    act(() => {
      drawn.player?.onEnded?.();
    });

    await vi.waitFor(() => {
      expect(drawn.player?.media.id).toBe(second.id);
    });

    expect(drawn.player?.stillWatching).toBeUndefined();

    act(() => {
      drawn.player?.onEnded?.();
    });

    await vi.waitFor(() => {
      expect(drawn.player?.stillWatching?.upNext.id).toBe(third.id);
    });
    expect(drawn.player?.media.id).toBe(second.id);

    act(() => {
      drawn.player?.stillWatching?.onCarryOn();
    });

    await vi.waitFor(() => {
      expect(drawn.player?.media.id).toBe(third.id);
    });

    expect(drawn.player?.stillWatching).toBeUndefined();

    act(() => {
      drawn.player?.onEnded?.();
    });

    await vi.waitFor(() => {
      expect(drawn.player?.media.id).toBe(fourth.id);
    });

    expect(drawn.player?.stillWatching).toBeUndefined();

    act(() => {
      drawn.player?.onEnded?.();
    });

    await vi.waitFor(() => {
      expect(drawn.player?.stillWatching?.upNext.id).toBe(fifth.id);
    });
  });

  it("leaves the player for the episode it was on when nobody says they are still watching", async () => {
    const episode = (id: string, episodeNumber: number) => ({
      ...ARRIVAL,
      id,
      title: `Episode ${episodeNumber.toString()}`,
      durationSeconds: 1800,
      seriesId: "b7a1c2d3-0000-4000-8000-000000000001",
      seriesTitle: "A Show",
      seasonNumber: 1,
      episodeNumber,
    });
    const first = episode("a1a1a1a1-0000-4000-8000-000000000001", 1);
    const second = episode("a1a1a1a1-0000-4000-8000-000000000002", 2);
    const third = episode("a1a1a1a1-0000-4000-8000-000000000003", 3);
    const watcher: ViewerProfile = {
      id: "00000000-0000-4000-8000-000000000002",
      name: "Viewer",
      colour: "#3a8ee8",
      avatar: { kind: "initial", font: PLUS_JAKARTA_SANS_AS_STORED },
      askStillWatchingAfter: 1,
      showsWhatIamWatching: false,
      discordPresence: DEFAULT_DISCORD_PRESENCE,
      prefersBestCopy: false,
      showsSeasonalRows: true,
      skipsIntros: false,
      showsOnScreen: true,
      language: null,
      isOwner: true,
      hasPin: false,
      ...NO_PROFILE_CONTROLS,
      mayRequest: true,
      createdAt: "2026-01-01T00:00:00.000Z",
      updatedAt: "2026-01-01T00:00:00.000Z",
    };
    window.history.replaceState(null, "", `/watch/${first.id}`);

    renderInAShell(<WatchPage />, {
      known: new Map([first, second, third].map((one) => [one.id, one])),
      watcher,
    });

    act(() => {
      drawn.player?.onEnded?.();
    });

    await act(async () => {
      await vi.waitFor(() => {
        expect(drawn.player?.media.id).toBe(second.id);
      });
    });

    act(() => {
      drawn.player?.onEnded?.();
    });

    await act(async () => {
      await vi.waitFor(() => {
        expect(drawn.player?.stillWatching).toBeDefined();
      });
    });

    act(() => {
      drawn.player?.stillWatching?.onStop();
    });

    await act(async () => {
      await vi.waitFor(() => {
        expect(window.location.pathname).not.toContain("/watch/");
      });
    });
    expect(window.location.search).toContain(second.id);
  });

  it("plays on from the last episode of a season into the first of the next", async () => {
    const episode = (id: string, seasonNumber: number, episodeNumber: number) => ({
      ...ARRIVAL,
      id,
      title: `Season ${seasonNumber.toString()} episode ${episodeNumber.toString()}`,
      durationSeconds: 1800,
      seriesId: "b7a1c2d3-0000-4000-8000-000000000001",
      seriesTitle: "A Show",
      seasonNumber,
      episodeNumber,
    });
    const finale = episode("a1a1a1a1-0000-4000-8000-000000000010", 3, 12);
    const opener = episode("a1a1a1a1-0000-4000-8000-000000000011", 4, 1);

    window.history.replaceState(null, "", `/watch/${finale.id}`);

    renderInAShell(<WatchPage />, {
      known: new Map([finale, opener].map((one) => [one.id, one])),
    });

    await vi.waitFor(() => {
      expect(drawn.player?.following?.id).toBe(opener.id);
    });

    act(() => {
      drawn.player?.onEnded?.();
    });

    await vi.waitFor(() => {
      expect(drawn.player?.media.id).toBe(opener.id);
    });
  });

  it("plays the clip for after the credits before leaving a finished film", async () => {
    held.asksForClips = true;
    clips.fetchPreRoll.mockImplementation((_, moment) =>
      Promise.resolve(
        moment === "after"
          ? [{ id: "0123456789abcdef", address: "/api/pre-roll/one", isSkippable: true }]
          : [],
      ),
    );
    vi.spyOn(HTMLMediaElement.prototype, "play").mockResolvedValue();
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });

    renderInAShell(<WatchPage />, { known });
    await screen.findByText("playing Arrival from 0");
    await waitFor(() => {
      expect(clips.fetchPreRoll).toHaveBeenCalledWith(ARRIVAL.id, "after");
    });
    await act(() => vi.advanceTimersByTimeAsync(10));

    act(() => {
      drawn.player?.onEnded?.();
    });

    expect(window.location.pathname).toBe(`/watch/${ARRIVAL.id}`);

    await user.click(await screen.findByRole("button", { name: "Skip" }));

    await waitFor(() => {
      expect(window.location.pathname).not.toBe(`/watch/${ARRIVAL.id}`);
    });
  });

  it("hands the player every season of the show, not only the one playing", async () => {
    const episode = (id: string, seasonNumber: number, episodeNumber: number) => ({
      ...ARRIVAL,
      id,
      title: `Season ${seasonNumber.toString()} episode ${episodeNumber.toString()}`,
      durationSeconds: 1800,
      seriesId: "b7a1c2d3-0000-4000-8000-000000000001",
      seriesTitle: "A Show",
      seasonNumber,
      episodeNumber,
    });
    const earlier = episode("a1a1a1a1-0000-4000-8000-000000000020", 1, 4);
    const playing = episode("a1a1a1a1-0000-4000-8000-000000000021", 2, 1);
    const later = episode("a1a1a1a1-0000-4000-8000-000000000022", 3, 7);

    window.history.replaceState(null, "", `/watch/${playing.id}`);

    renderInAShell(<WatchPage />, {
      known: new Map([earlier, playing, later].map((one) => [one.id, one])),
    });

    await vi.waitFor(() => {
      expect(drawn.player?.episodes?.map((one) => one.id).sort()).toEqual(
        [earlier.id, playing.id, later.id].sort(),
      );
    });
  });

  it("shuffles through episodes not yet played, and stops once each has had its turn", async () => {
    const episode = (id: string, episodeNumber: number) => ({
      ...ARRIVAL,
      id,
      title: `Episode ${episodeNumber.toString()}`,
      durationSeconds: 1800,
      seriesId: "b7a1c2d3-0000-4000-8000-000000000001",
      seriesTitle: "A Show",
      seasonNumber: 1,
      episodeNumber,
    });
    const first = episode("a1a1a1a1-0000-4000-8000-000000000030", 1);
    const second = episode("a1a1a1a1-0000-4000-8000-000000000031", 2);
    const third = episode("a1a1a1a1-0000-4000-8000-000000000032", 3);
    const played = new Set([first.id]);

    window.history.replaceState(null, "", `/watch/${first.id}?shuffle=on`);

    renderInAShell(<WatchPage />, {
      known: new Map([first, second, third].map((one) => [one.id, one])),
    });

    for (let turn = 0; turn < 2; turn += 1) {
      await vi.waitFor(() => {
        expect(drawn.player?.following).toBeTruthy();
      });

      const next = drawn.player?.following?.id ?? "";

      expect(played.has(next)).toBe(false);
      played.add(next);

      act(() => {
        drawn.player?.onEnded?.();
      });

      await vi.waitFor(() => {
        expect(drawn.player?.media.id).toBe(next);
      });
    }

    expect(played).toEqual(new Set([first.id, second.id, third.id]));
    expect(drawn.player?.following ?? null).toBeNull();
    expect(drawn.player?.shuffle?.isOn).toBe(true);
  });

  it("turns shuffling on from the player", async () => {
    const episode = (id: string, episodeNumber: number) => ({
      ...ARRIVAL,
      id,
      title: `Episode ${episodeNumber.toString()}`,
      durationSeconds: 1800,
      seriesId: "b7a1c2d3-0000-4000-8000-000000000001",
      seriesTitle: "A Show",
      seasonNumber: 1,
      episodeNumber,
    });
    const first = episode("a1a1a1a1-0000-4000-8000-000000000040", 1);
    const second = episode("a1a1a1a1-0000-4000-8000-000000000041", 2);

    window.history.replaceState(null, "", `/watch/${first.id}`);

    renderInAShell(<WatchPage />, {
      known: new Map([first, second].map((one) => [one.id, one])),
    });

    await vi.waitFor(() => {
      expect(drawn.player?.shuffle?.isOn).toBe(false);
    });

    act(() => {
      drawn.player?.shuffle?.onToggle();
    });

    await vi.waitFor(() => {
      expect(drawn.player?.shuffle?.isOn).toBe(true);
    });
    expect(window.location.search).toBe("?shuffle=on");
  });

  it("goes back to what it was playing when the player is closed", async () => {
    renderInAShell(<WatchPage />, { known });

    act(() => {
      drawn.player?.onClose?.();
    });

    await act(async () => {
      await vi.waitFor(
        () => {
          expect(window.location.pathname).toBe("/");
        },
        { timeout: 5_000 },
      );
    });

    expect(window.location.search).toContain(`item=${ARRIVAL.id}`);
  });

  describe("in a watch party", () => {
    const episode = (id: string, episodeNumber: number) => ({
      ...ARRIVAL,
      id,
      title: `Episode ${episodeNumber.toString()}`,
      durationSeconds: 1800,
      seriesId: "b7a1c2d3-0000-4000-8000-000000000001",
      seriesTitle: "A Show",
      seasonNumber: 1,
      episodeNumber,
    });
    const first = episode("a1a1a1a1-0000-4000-8000-000000000001", 1);
    const second = episode("a1a1a1a1-0000-4000-8000-000000000002", 2);
    const inAPartyOn = (mediaId: string, role: "host" | "guest") => {
      const send = vi.fn();
      const leave = vi.fn();

      window.history.replaceState(null, "", `/watch/${mediaId}?party=p-1`);

      return {
        send,
        leave,
        watchParty: aWatchPartyStateWith(() => vi.fn(), {
          party: aWatchParty({ id: "p-1", mediaId, members: [aPartyMember({ role })] }),
          send,
          leave,
        }),
      };
    };

    it("stays at the end of a film rather than leaving it for the room to bring back", async () => {
      const party = inAPartyOn(ARRIVAL.id, "host");

      renderInAShell(<WatchPage />, { known, watchParty: party.watchParty });

      await act(async () => {
        await vi.waitFor(() => {
          expect(drawn.player).not.toBeNull();
        });
      });
      act(() => {
        drawn.player?.onEnded?.();
      });

      expect(window.location.pathname).toBe(`/watch/${ARRIVAL.id}`);
      expect(party.leave).not.toHaveBeenCalled();
    });

    it("moves the whole party on to the next episode where the viewer may", async () => {
      const party = inAPartyOn(first.id, "host");

      renderInAShell(<WatchPage />, {
        known: new Map([first, second].map((one) => [one.id, one])),
        watchParty: party.watchParty,
      });

      await act(async () => {
        await vi.waitFor(() => {
          expect(drawn.player?.willCarryOn).toBe(true);
        });
      });
      act(() => {
        drawn.player?.onEnded?.();
      });

      expect(party.send).toHaveBeenCalledWith({ kind: "changeWhatIsPlaying", mediaId: second.id });
      expect(window.location.pathname).toBe(`/watch/${first.id}`);
    });

    it("waits at the end for the room where the viewer may not move the party", async () => {
      const party = inAPartyOn(first.id, "guest");

      renderInAShell(<WatchPage />, {
        known: new Map([first, second].map((one) => [one.id, one])),
        watchParty: party.watchParty,
      });

      await act(async () => {
        await vi.waitFor(() => {
          expect(drawn.player).not.toBeNull();
        });
      });

      expect(drawn.player?.willCarryOn).toBe(false);

      act(() => {
        drawn.player?.onEnded?.();
      });

      expect(party.send).not.toHaveBeenCalled();
      expect(window.location.pathname).toBe(`/watch/${first.id}`);
    });

    it("offers a guest no episodes to pick and nothing coming up, since the party moves on", async () => {
      const party = inAPartyOn(first.id, "guest");

      renderInAShell(<WatchPage />, {
        known: new Map([first, second].map((one) => [one.id, one])),
        watchParty: party.watchParty,
      });

      await act(async () => {
        await vi.waitFor(() => {
          expect(drawn.player).not.toBeNull();
        });
      });

      expect(drawn.player?.episodes).toEqual([]);
      expect(drawn.player?.following).toBeNull();
    });

    it("leaves the party when the viewer says they have stopped watching", async () => {
      const party = inAPartyOn(first.id, "host");
      const watcher: ViewerProfile = {
        id: "00000000-0000-4000-8000-000000000002",
        name: "Viewer",
        colour: "#3a8ee8",
        avatar: { kind: "initial", font: PLUS_JAKARTA_SANS_AS_STORED },
        askStillWatchingAfter: 1,
        showsWhatIamWatching: false,
        discordPresence: DEFAULT_DISCORD_PRESENCE,
        prefersBestCopy: false,
        showsSeasonalRows: true,
        skipsIntros: false,
        showsOnScreen: true,
        language: null,
        isOwner: true,
        hasPin: false,
        ...NO_PROFILE_CONTROLS,
        mayRequest: true,
        createdAt: "2026-01-01T00:00:00.000Z",
        updatedAt: "2026-01-01T00:00:00.000Z",
      };

      renderInAShell(<WatchPage />, {
        known: new Map([first, second].map((one) => [one.id, one])),
        watchParty: party.watchParty,
        watcher,
      });

      await act(async () => {
        await vi.waitFor(() => {
          expect(drawn.player).not.toBeNull();
        });
      });
      act(() => {
        drawn.player?.onEnded?.();
      });
      act(() => {
        drawn.player?.onEnded?.();
      });

      await act(async () => {
        await vi.waitFor(() => {
          expect(drawn.player?.stillWatching).toBeDefined();
        });
      });
      act(() => {
        drawn.player?.stillWatching?.onStop();
      });

      expect(party.leave).toHaveBeenCalled();
    });
  });
});
