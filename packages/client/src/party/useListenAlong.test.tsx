import { act, renderHook, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { aShell } from "@ValenceClient/testing/aShell";
import { aFakeMusicPlayer } from "@ValenceClient/testing/aFakeMusicPlayer";
import { aTrack } from "@ValenceClient/testing/aTrack";
import { readListeningParty, setListeningParty } from "@ValenceClient/party/listeningParty";
import { useListenAlong } from "@ValenceClient/party/useListenAlong";
import type { PartyMember, WatchParty } from "@ValenceContracts/schemas/WatchParty";
import type { WatchPartyState } from "@ValenceClient/party/useWatchParty";
import type { MusicTrack } from "@ValenceContracts/schemas/Music";

const music = vi.hoisted(() => ({ fetchTracks: vi.fn() }));

vi.mock("@ValenceClient/music/fetchMusic", async (original) => ({
  ...(await original<Record<string, never>>()),
  fetchTracks: music.fetchTracks,
}));

const ONE = aTrack(1);

const TWO = aTrack(2);

const member = (connectionId: string, name: string, role: PartyMember["role"]): PartyMember => ({
  connectionId,
  accountId: `account-${connectionId}`,
  profileId: null,
  name,
  role,
  joinedAtMs: role === "host" ? 0 : 1,
  isWatching: true,
  isReady: true,
  positionSeconds: 0,
  reportedAtMs: 0,
  bufferedAheadSeconds: 0,
});

const aParty = (overrides: Partial<WatchParty> = {}): WatchParty => ({
  id: "p1",
  kind: "listen",
  mediaId: ONE.id,
  createdAtMs: 0,
  everyoneMaySeek: false,
  everyoneMayPlayPause: false,
  hasPassword: false,
  isPlaying: true,
  isHeld: false,
  members: [member("dan", "Dan", "host"), member("sam", "Sam", "guest")],
  timekeeperId: "dan",
  chatIsOn: false,
  ...overrides,
});

const inParty = (
  me: string,
  party: WatchParty | null,
  overrides: Partial<WatchPartyState> = {},
): WatchPartyState => ({
  ...aShell().watchParty,
  party,
  meConnectionId: me,
  startedHere: null,
  send: vi.fn(),
  join: vi.fn(),
  report: vi.fn(),
  ...overrides,
});

const playing = (track: MusicTrack | null, overrides = {}) =>
  aFakeMusicPlayer({
    current: track,
    isPlaying: track !== null,
    positionSeconds: 10,
    durationSeconds: 200,
    ...overrides,
  });

beforeEach(() => {
  music.fetchTracks.mockResolvedValue([TWO]);
});

afterEach(() => {
  setListeningParty(null);
});

describe("useListenAlong", () => {
  describe("listening along", () => {
    it("puts on the song the party is playing, where the host has got to", async () => {
      const { player } = playing(null);
      const party = inParty("sam", aParty({ mediaId: TWO.id }), { referenceSeconds: 42 });

      renderHook(() => {
        useListenAlong(party, null, player);
      });

      await waitFor(() => {
        expect(player.play).toHaveBeenCalledWith([TWO], 0, {
          isOrdered: true,
          positionSeconds: 42,
          isPlaying: true,
        });
      });
      expect(music.fetchTracks).toHaveBeenCalledWith([TWO.id]);
    });

    it("stops when the host stops", () => {
      const { player } = playing(ONE);

      renderHook(() => {
        useListenAlong(inParty("sam", aParty({ isPlaying: false })), null, player);
      });

      expect(player.pause).toHaveBeenCalled();
    });

    it("goes wherever the host skips to", () => {
      const { player } = playing(ONE);
      const party = inParty("sam", aParty(), {
        command: {
          sequence: 1,
          atMs: 0,
          byName: "Dan",
          byConnectionId: "dan",
          command: { kind: "seek", atSeconds: 90 },
        },
      });

      renderHook(() => {
        useListenAlong(party, null, player);
      });

      expect(player.seek).toHaveBeenCalledWith(90);
    });

    it("catches up with the host after drifting away from them", () => {
      const { player } = playing(ONE, { positionSeconds: 50 });

      renderHook(() => {
        useListenAlong(inParty("sam", aParty(), { referenceSeconds: 100 }), null, player);
      });

      expect(player.seek).toHaveBeenCalledWith(100);
    });

    it("leaves a listener a moment behind alone", () => {
      const { player } = playing(ONE, { positionSeconds: 99 });

      renderHook(() => {
        useListenAlong(inParty("sam", aParty(), { referenceSeconds: 100 }), null, player);
      });

      expect(player.seek).not.toHaveBeenCalled();
    });
  });

  describe("hosting", () => {
    it("moves the party on to whatever the host moves on to", () => {
      const { player } = playing(TWO);
      const party = inParty("dan", aParty());

      renderHook(() => {
        useListenAlong(party, null, player);
      });

      expect(party.send).toHaveBeenCalledWith({ kind: "changeWhatIsPlaying", mediaId: TWO.id });
    });

    it("stops the party when the host pauses", () => {
      const { player, set } = playing(ONE);
      const party = inParty("dan", aParty());

      renderHook(() => {
        useListenAlong(party, null, player);
      });

      act(() => {
        set({ isPlaying: false, positionSeconds: 12 });
      });

      expect(party.send).toHaveBeenCalledWith({ kind: "pause", atSeconds: 12 });
    });

    it("takes the party with the host when they skip through the song", () => {
      let at = 0;
      const { player, set } = playing(ONE, { positionSeconds: 10 });
      const party = inParty("dan", aParty());

      renderHook(() => {
        useListenAlong(party, null, player, () => at);
      });

      at = 500;

      act(() => {
        set({ positionSeconds: 120 });
      });

      expect(party.send).toHaveBeenCalledWith({ kind: "seek", atSeconds: 120 });
    });

    it("says nothing while the song simply plays on", () => {
      let at = 0;
      const { player, set } = playing(ONE, { positionSeconds: 10 });
      const party = inParty("dan", aParty());

      renderHook(() => {
        useListenAlong(party, null, player, () => at);
      });

      at = 1000;

      act(() => {
        set({ positionSeconds: 11 });
      });

      expect(party.send).not.toHaveBeenCalled();
    });
  });

  it("says where it has got to, so the party can measure drift", () => {
    const { player } = playing(ONE, { positionSeconds: 33 });
    const party = inParty("sam", aParty());

    renderHook(() => {
      useListenAlong(party, null, player);
    });

    expect(party.report).toHaveBeenCalledWith({
      positionSeconds: 33,
      bufferedAheadSeconds: 0,
      isWatching: true,
      isReady: true,
    });
  });

  it("joins the party an invitation names", () => {
    const party = inParty("sam", null);

    renderHook(() => {
      useListenAlong(party, "p9", playing(null).player);
    });

    expect(party.join).toHaveBeenCalledWith("p9");
  });

  it("tells the rest of the window which listening party it is in", () => {
    renderHook(() => {
      useListenAlong(inParty("sam", aParty()), null, playing(ONE).player);
    });

    expect(readListeningParty()).toMatchObject({ hostName: "Dan", mayChoose: false });
  });

  it("is in no listening party while watching a film together", () => {
    renderHook(() => {
      useListenAlong(inParty("sam", aParty({ kind: "watch" })), null, playing(ONE).player);
    });

    expect(readListeningParty()).toBeNull();
  });
});
