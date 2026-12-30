import { verbatimMessage } from "@ValenceI18n/verbatimMessage";
import { describe, expect, it, vi } from "vitest";
import { identifyDevice } from "@ValenceCore/functions/identifyDevice";
import { createPresenceService } from "./PresenceService";
import type { PlaybackPlan, Reason } from "@ValenceContracts/schemas/PlaybackPlan";

const reason: Reason = {
  code: "ClientSupportsSource",
  detail: verbatimMessage("Client declares support"),
};

const plan: PlaybackPlan = {
  mediaId: "3f2504e0-4f89-41d3-9a0c-0305e82c3301",
  container: { kind: "passthrough", reason },
  video: { kind: "passthrough", reason },
  audio: { kind: "passthrough", streamIndex: 1, reason },
  subtitles: { kind: "none", reason },
};

const PLAYBACK = {
  mediaId: "media-1",
  mediaTitle: "Arrival",
  seriesTitle: null,
  seasonNumber: null,
  episodeNumber: null,
  hasPoster: true,
  hasBackdrop: true,
  mode: "direct" as const,
  reuse: null,
  transcoderSessionId: null,
  plan,
};

describe("createPresenceService", () => {
  it("says how long ago a player measured its stream, and forgets once the viewing ends", () => {
    let nowMs = 10_000;
    const presence = createPresenceService({}, () => nowMs);

    presence.connect({
      clientId: "tab-1",
      socketId: "socket-1",
      accountId: "account-1",
      profileId: "profile-1",
      profileName: "Dan",
      deviceLabel: "Chrome on Mac",
      send: vi.fn(),
    });
    presence.startPlayback("tab-1", PLAYBACK);
    presence.heartbeatPlayback("tab-1", true);

    expect(presence.healthAgeOf("tab-1")).toBeNull();

    presence.heartbeatPlayback("tab-1", true, {
      positionSeconds: 30,
      durationSeconds: 6000,
      bufferedAheadSeconds: 10,
      presentedWidth: 1920,
      presentedHeight: 1080,
    });
    nowMs = 14_500;

    expect(presence.healthAgeOf("tab-1")).toBe(4500);

    presence.stopPlayback("tab-1");

    expect(presence.healthAgeOf("tab-1")).toBeNull();
  });

  it("lists nobody before anyone connects", () => {
    const presence = createPresenceService();

    expect(presence.list()).toEqual([]);
  });

  it("lists a tab as soon as it connects, watching nothing", () => {
    const presence = createPresenceService();

    presence.connect({
      clientId: "tab-1",
      socketId: "socket-1",
      accountId: null,
      profileId: "profile-1",
      profileName: "Dan",
      deviceLabel: "Chrome on Mac",
      send: vi.fn(),
    });

    expect(presence.list()).toEqual([
      expect.objectContaining({ clientId: "tab-1", profileName: "Dan", playback: null }),
    ]);
  });

  it("says which account a tab belongs to, and nothing for one it has never heard of", () => {
    const presence = createPresenceService();

    presence.connect({
      clientId: "tab-1",
      socketId: "socket-1",
      accountId: "me",
      profileId: null,
      profileName: null,
      deviceLabel: "Chrome on Mac",
      send: vi.fn(),
    });

    expect(presence.ownerOf("tab-1")).toBe("me");
    expect(presence.ownerOf("tab-2")).toBeNull();
  });

  it("refuses to let one account take over a tab belonging to another", () => {
    const presence = createPresenceService();
    const mine = vi.fn();

    expect(
      presence.connect({
        clientId: "tab-1",
        socketId: "socket-1",
        accountId: "me",
        profileId: null,
        profileName: "Mine",
        deviceLabel: "Chrome on Mac",
        send: mine,
      }),
    ).toBe(true);

    expect(
      presence.connect({
        clientId: "tab-1",
        socketId: "socket-2",
        accountId: "somebody-else",
        profileId: null,
        profileName: "Theirs",
        deviceLabel: "Chrome on Windows",
        send: vi.fn(),
      }),
    ).toBe(false);

    expect(presence.ownerOf("tab-1")).toBe("me");
    expect(presence.list()).toEqual([
      expect.objectContaining({ clientId: "tab-1", profileName: "Mine" }),
    ]);
  });

  it("lets the tab itself sign in as somebody else, which is what signing out and back in is", () => {
    const presence = createPresenceService();

    presence.connect({
      clientId: "tab-1",
      socketId: "socket-1",
      accountId: "me",
      profileId: null,
      profileName: "Mine",
      deviceLabel: "Chrome on Mac",
      send: vi.fn(),
    });

    expect(
      presence.connect({
        clientId: "tab-1",
        socketId: "socket-1",
        accountId: "somebody-else",
        profileId: null,
        profileName: "Theirs",
        deviceLabel: "Chrome on Mac",
        send: vi.fn(),
      }),
    ).toBe(true);

    expect(presence.list()[0]?.profileName).toBe("Theirs");
  });

  it("keeps a tab listed when a socket that was replaced finally closes", () => {
    const presence = createPresenceService();

    const arriving = (socketId: string) => ({
      clientId: "tab-1",
      socketId,
      accountId: "me",
      profileId: null,
      profileName: "Mine",
      deviceLabel: "Chrome on Mac",
      send: vi.fn(),
    });

    presence.connect(arriving("socket-1"));
    presence.startPlayback("tab-1", PLAYBACK);
    presence.connect(arriving("socket-2"));
    presence.disconnect("tab-1", "socket-1");

    expect(presence.list()).toHaveLength(1);
    expect(presence.list()[0]?.playback).not.toBeNull();
  });

  it("lets the same account reconnect a tab it already had, as a new socket does", () => {
    const presence = createPresenceService();

    presence.connect({
      clientId: "tab-1",
      socketId: "socket-1",
      accountId: "me",
      profileId: null,
      profileName: null,
      deviceLabel: "Chrome on Mac",
      send: vi.fn(),
    });

    expect(
      presence.connect({
        clientId: "tab-1",
        socketId: "socket-1",
        accountId: "me",
        profileId: null,
        profileName: null,
        deviceLabel: "Chrome on Mac",
        send: vi.fn(),
      }),
    ).toBe(true);
  });

  it("forgets a tab once it disconnects", () => {
    const presence = createPresenceService();

    presence.connect({
      clientId: "tab-1",
      socketId: "socket-1",
      accountId: null,
      profileId: null,
      profileName: null,
      deviceLabel: "Chrome on Mac",
      send: vi.fn(),
    });
    presence.disconnect("tab-1", "socket-1");

    expect(presence.list()).toEqual([]);
  });

  it("shows what a tab starts watching", () => {
    const presence = createPresenceService();

    presence.connect({
      clientId: "tab-1",
      socketId: "socket-1",
      accountId: null,
      profileId: null,
      profileName: null,
      deviceLabel: "Chrome on Mac",
      send: vi.fn(),
    });
    presence.startPlayback("tab-1", PLAYBACK);

    expect(presence.list()).toMatchObject([
      { playback: { mediaTitle: "Arrival", isPlaying: true } },
    ]);
  });

  it("says when a viewing pauses and carries on, and how far it got at most once a minute", () => {
    let nowMs = 0;
    const told: string[] = [];
    const health = (positionSeconds: number) => ({
      positionSeconds,
      durationSeconds: 6000,
      bufferedAheadSeconds: 10,
      presentedWidth: 1920,
      presentedHeight: 1080,
    });
    const presence = createPresenceService(
      {
        onPlaybackPaused: (viewing) => told.push(`paused at ${String(viewing.positionSeconds)}`),
        onPlaybackResumed: (viewing) => told.push(`resumed at ${String(viewing.positionSeconds)}`),
        onPlaybackProgress: (viewing) => told.push(`at ${String(viewing.positionSeconds)}`),
      },
      () => nowMs,
    );

    presence.connect({
      clientId: "tab-1",
      socketId: "socket-1",
      accountId: "account-1",
      profileId: "profile-1",
      profileName: "Dan",
      deviceLabel: "Chrome on Mac",
      send: vi.fn(),
    });
    presence.startPlayback("tab-1", PLAYBACK);
    nowMs = 30_000;
    presence.heartbeatPlayback("tab-1", true, health(30));
    nowMs = 61_000;
    presence.heartbeatPlayback("tab-1", true, health(61));
    nowMs = 70_000;
    presence.heartbeatPlayback("tab-1", false, health(70));
    nowMs = 200_000;
    presence.heartbeatPlayback("tab-1", false, health(70));
    presence.heartbeatPlayback("tab-1", true, health(70));

    expect(told).toEqual(["at 61", "paused at 70", "resumed at 70"]);

    presence.pause("tab-1", "Paused by an administrator");
    presence.heartbeatPlayback("tab-1", false, health(70));
    presence.resume("tab-1");
    presence.heartbeatPlayback("tab-1", true, health(70));

    expect(told).toEqual([
      "at 61",
      "paused at 70",
      "resumed at 70",
      "paused at 70",
      "resumed at 70",
    ]);
  });

  it("carries what the media service found already made through to the session list", () => {
    const presence = createPresenceService();

    presence.connect({
      clientId: "tab-1",
      socketId: "socket-1",
      accountId: null,
      profileId: null,
      profileName: null,
      deviceLabel: "Chrome on Mac",
      send: vi.fn(),
    });
    presence.startPlayback("tab-1", { ...PLAYBACK, mode: "transcode", reuse: "shared" });

    expect(presence.list()).toMatchObject([{ playback: { reuse: "shared" } }]);
  });

  it("carries the graphics device a stream was placed on through to the session list", () => {
    const presence = createPresenceService();
    const hardware = { deviceId: "pci:0", deviceName: "RTX 5080", accel: "nvenc" };

    presence.connect({
      clientId: "tab-1",
      socketId: "socket-1",
      accountId: null,
      profileId: null,
      profileName: null,
      deviceLabel: "Chrome on Mac",
      send: vi.fn(),
    });
    presence.startPlayback("tab-1", { ...PLAYBACK, mode: "transcode", hardware });

    expect(presence.list()).toMatchObject([{ playback: { hardware } }]);
  });

  it("says a stream is on no particular device where it was not placed", () => {
    const presence = createPresenceService();

    presence.connect({
      clientId: "tab-1",
      socketId: "socket-1",
      accountId: null,
      profileId: null,
      profileName: null,
      deviceLabel: "Chrome on Mac",
      send: vi.fn(),
    });
    presence.startPlayback("tab-1", PLAYBACK);

    expect(presence.list()).toMatchObject([{ playback: { hardware: null } }]);
  });

  it("clears playback once a tab stops watching", () => {
    const presence = createPresenceService();

    presence.connect({
      clientId: "tab-1",
      socketId: "socket-1",
      accountId: null,
      profileId: null,
      profileName: null,
      deviceLabel: "Chrome on Mac",
      send: vi.fn(),
    });
    presence.startPlayback("tab-1", PLAYBACK);
    presence.stopPlayback("tab-1");

    expect(presence.list()).toEqual([expect.objectContaining({ playback: null })]);
  });

  it("records whether a tab is actually playing", () => {
    const presence = createPresenceService();

    presence.connect({
      clientId: "tab-1",
      socketId: "socket-1",
      accountId: null,
      profileId: null,
      profileName: null,
      deviceLabel: "Chrome on Mac",
      send: vi.fn(),
    });
    presence.startPlayback("tab-1", PLAYBACK);
    presence.heartbeatPlayback("tab-1", false);

    expect(presence.list()).toMatchObject([{ playback: { isPlaying: false } }]);
  });

  describe("a player that says nothing is buffered", () => {
    const watchingOne = () => {
      let nowMs = 0;
      const presence = createPresenceService({}, () => nowMs);

      presence.connect({
        clientId: "tab-1",
        socketId: "socket-1",
        accountId: null,
        profileId: null,
        profileName: null,
        deviceLabel: "iPhone",
        send: vi.fn(),
      });
      presence.startPlayback("tab-1", PLAYBACK);

      return {
        presence,
        beat: (isPlaying: boolean, positionSeconds: number, bufferedAheadSeconds: number) => {
          nowMs += 1000;
          presence.heartbeatPlayback("tab-1", isPlaying, {
            positionSeconds,
            durationSeconds: 7200,
            bufferedAheadSeconds,
            presentedWidth: 3840,
            presentedHeight: 2160,
          });
        },
        buffered: () => presence.list()[0]?.playback?.health?.bufferedAheadSeconds,
      };
    };

    it("is not listed as empty while the film plays on", () => {
      const { beat, buffered } = watchingOne();

      beat(true, 600, 10);
      beat(true, 601, 0);
      expect(buffered()).toBe(9);

      beat(true, 602, 10);
      expect(buffered()).toBe(10);
    });

    it("is listed as empty, and said to be, once the film stops moving", () => {
      const { presence, beat, buffered } = watchingOne();

      beat(true, 600, 10);
      beat(true, 601, 0);

      const told = vi.fn();

      presence.watch(told);
      beat(true, 601, 0);

      expect(buffered()).toBe(0);
      expect(told).toHaveBeenCalledOnce();
    });

    it("is believed where another source of the same film starts", () => {
      const { presence, beat, buffered } = watchingOne();

      beat(true, 600, 10);
      presence.startPlayback("tab-1", PLAYBACK);
      beat(true, 601, 0);

      expect(buffered()).toBe(0);
    });

    it("is believed where a paused film is moved a little", () => {
      const { beat, buffered } = watchingOne();

      beat(false, 600, 10);
      beat(false, 601, 0);

      expect(buffered()).toBe(0);
    });

    it("is believed after a pause it said nothing about its buffer in", () => {
      const { presence, beat, buffered } = watchingOne();

      beat(true, 600, 10);
      presence.heartbeatPlayback("tab-1", false);
      presence.heartbeatPlayback("tab-1", true);
      beat(true, 601, 0);

      expect(buffered()).toBe(0);
    });

    it("is believed after an administrator paused it and let it go on", () => {
      const { presence, beat, buffered } = watchingOne();

      beat(true, 600, 10);
      presence.pause("tab-1", "Paused by an administrator");
      presence.resume("tab-1");
      beat(true, 601, 0);

      expect(buffered()).toBe(0);
    });
  });

  it("has no health to report until a heartbeat carries one", () => {
    const presence = createPresenceService();

    presence.connect({
      clientId: "tab-1",
      socketId: "socket-1",
      accountId: null,
      profileId: null,
      profileName: null,
      deviceLabel: "Chrome on Mac",
      send: vi.fn(),
    });
    presence.startPlayback("tab-1", PLAYBACK);

    expect(presence.list()).toMatchObject([{ playback: { health: null } }]);
  });

  it("records what the player reports about buffer and picture size", () => {
    const presence = createPresenceService();

    presence.connect({
      clientId: "tab-1",
      socketId: "socket-1",
      accountId: null,
      profileId: null,
      profileName: null,
      deviceLabel: "Chrome on Mac",
      send: vi.fn(),
    });
    presence.startPlayback("tab-1", PLAYBACK);
    presence.heartbeatPlayback("tab-1", true, {
      positionSeconds: 600,
      durationSeconds: 7200,
      bufferedAheadSeconds: 12,
      presentedWidth: 1920,
      presentedHeight: 1080,
    });

    expect(presence.list()).toMatchObject([
      {
        playback: {
          health: {
            positionSeconds: 600,
            durationSeconds: 7200,
            bufferedAheadSeconds: 12,
            presentedWidth: 1920,
            presentedHeight: 1080,
          },
        },
      },
    ]);
  });

  it("tells a tab something without touching what it is watching", () => {
    const presence = createPresenceService();
    const send = vi.fn();

    presence.connect({
      clientId: "tab-1",
      socketId: "socket-1",
      accountId: null,
      profileId: null,
      profileName: null,
      deviceLabel: "Chrome on Mac",
      send: send,
    });
    presence.startPlayback("tab-1", PLAYBACK);

    expect(presence.message("tab-1", "Restarting in five minutes")).toBe(true);
    expect(send).toHaveBeenCalledWith({ kind: "message", text: "Restarting in five minutes" });
    expect(presence.list()).toMatchObject([
      { playback: { isPlaying: true, pausedByAdmin: false } },
    ]);
  });

  it("does not tell anybody watching the session list that a message changed it", () => {
    const presence = createPresenceService();
    const watcher = vi.fn();

    presence.connect({
      clientId: "tab-1",
      socketId: "socket-1",
      accountId: null,
      profileId: null,
      profileName: null,
      deviceLabel: "Chrome on Mac",
      send: vi.fn(),
    });
    presence.startPlayback("tab-1", PLAYBACK);
    presence.watch(watcher);
    presence.message("tab-1", "Tea is ready");

    expect(watcher).not.toHaveBeenCalled();
  });

  it("messages a tab that is watching nothing, since a banner is not a playback change", () => {
    const presence = createPresenceService();
    const send = vi.fn();

    presence.connect({
      clientId: "tab-1",
      socketId: "socket-1",
      accountId: null,
      profileId: null,
      profileName: null,
      deviceLabel: "Chrome on Mac",
      send: send,
    });

    expect(presence.message("tab-1", "Tea is ready")).toBe(true);
  });

  it("fails quietly for a tab that has just closed", () => {
    const presence = createPresenceService();

    expect(presence.message("gone", "Tea is ready")).toBe(false);
  });

  it("pauses a tab that is watching something, and tells it why", () => {
    const presence = createPresenceService();
    const send = vi.fn();

    presence.connect({
      clientId: "tab-1",
      socketId: "socket-1",
      accountId: null,
      profileId: null,
      profileName: null,
      deviceLabel: "Chrome on Mac",
      send: send,
    });
    presence.startPlayback("tab-1", PLAYBACK);

    expect(presence.pause("tab-1", "This stream was paused by an admin.")).toBe(true);
    expect(send).toHaveBeenCalledWith({
      kind: "paused",
      reason: "This stream was paused by an admin.",
    });
    expect(presence.list()).toMatchObject([
      { playback: { isPlaying: false, pausedByAdmin: true } },
    ]);
  });

  it("refuses to pause a tab that is not watching anything", () => {
    const presence = createPresenceService();

    presence.connect({
      clientId: "tab-1",
      socketId: "socket-1",
      accountId: null,
      profileId: null,
      profileName: null,
      deviceLabel: "Chrome on Mac",
      send: vi.fn(),
    });

    expect(presence.pause("tab-1", "paused")).toBe(false);
  });

  it("refuses to pause a tab that is not connected", () => {
    const presence = createPresenceService();

    expect(presence.pause("ghost", "paused")).toBe(false);
  });

  it("resumes a paused tab", () => {
    const presence = createPresenceService();
    const send = vi.fn();

    presence.connect({
      clientId: "tab-1",
      socketId: "socket-1",
      accountId: null,
      profileId: null,
      profileName: null,
      deviceLabel: "Chrome on Mac",
      send: send,
    });
    presence.startPlayback("tab-1", PLAYBACK);
    presence.pause("tab-1", "paused");

    expect(presence.resume("tab-1")).toBe(true);
    expect(send).toHaveBeenCalledWith({ kind: "resumed" });
    expect(presence.list()).toMatchObject([
      { playback: { isPlaying: true, pausedByAdmin: false } },
    ]);
  });

  it("stops a tab and clears what it was watching", () => {
    const presence = createPresenceService();
    const send = vi.fn();

    presence.connect({
      clientId: "tab-1",
      socketId: "socket-1",
      accountId: null,
      profileId: null,
      profileName: null,
      deviceLabel: "Chrome on Mac",
      send: send,
    });
    presence.startPlayback("tab-1", PLAYBACK);

    expect(presence.stop("tab-1", "This stream was stopped by an admin.")).toBe(true);
    expect(send).toHaveBeenCalledWith({
      kind: "stopped",
      reason: "This stream was stopped by an admin.",
    });
    expect(presence.list()).toEqual([expect.objectContaining({ playback: null })]);
  });

  it("refuses to stop a tab that is not connected", () => {
    const presence = createPresenceService();

    expect(presence.stop("ghost", "stopped")).toBe(false);
  });
});

describe("the things presence is asked about tabs it does not have", () => {
  it("ignores a tab starting playback that never connected", () => {
    const presence = createPresenceService();

    presence.startPlayback("ghost", {
      mediaId: "media-1",
      mediaTitle: "Arrival",
      seriesTitle: null,
      seasonNumber: null,
      episodeNumber: null,
      hasPoster: false,
      hasBackdrop: false,
      mode: "direct",
      reuse: null,
      transcoderSessionId: null,
      plan,
    });

    expect(presence.list()).toEqual([]);
  });

  it("ignores a tab that stops watching without ever having connected", () => {
    const presence = createPresenceService();

    presence.stopPlayback("ghost");

    expect(presence.list()).toEqual([]);
  });

  it("ignores a heartbeat from a tab that is watching nothing", () => {
    const presence = createPresenceService();
    const said = vi.fn();

    presence.connect({
      clientId: "tab-1",
      socketId: "socket-1",
      accountId: null,
      profileId: null,
      profileName: null,
      deviceLabel: "Chrome",
      send: vi.fn(),
    });
    presence.watch(said);
    presence.heartbeatPlayback("tab-1", true);

    expect(said).not.toHaveBeenCalled();
  });

  it("says nothing to a watcher when a heartbeat carries no news", () => {
    const presence = createPresenceService();
    const said = vi.fn();

    presence.connect({
      clientId: "tab-1",
      socketId: "socket-1",
      accountId: null,
      profileId: null,
      profileName: null,
      deviceLabel: "Chrome",
      send: vi.fn(),
    });
    presence.startPlayback("tab-1", {
      mediaId: "media-1",
      mediaTitle: "Arrival",
      seriesTitle: null,
      seasonNumber: null,
      episodeNumber: null,
      hasPoster: false,
      hasBackdrop: false,
      mode: "direct",
      reuse: null,
      transcoderSessionId: null,
      plan,
    });

    presence.watch(said);
    presence.heartbeatPlayback("tab-1", true);

    expect(said).not.toHaveBeenCalled();
  });

  it("tells a watcher when a heartbeat says the position moved", () => {
    const presence = createPresenceService();
    const said = vi.fn();

    presence.connect({
      clientId: "tab-1",
      socketId: "socket-1",
      accountId: null,
      profileId: null,
      profileName: null,
      deviceLabel: "Chrome",
      send: vi.fn(),
    });
    presence.startPlayback("tab-1", {
      mediaId: "media-1",
      mediaTitle: "Arrival",
      seriesTitle: null,
      seasonNumber: null,
      episodeNumber: null,
      hasPoster: false,
      hasBackdrop: false,
      mode: "direct",
      reuse: null,
      transcoderSessionId: null,
      plan,
    });

    presence.watch(said);
    presence.heartbeatPlayback("tab-1", true, {
      positionSeconds: 42,
      durationSeconds: 7200,
      bufferedAheadSeconds: 10,
      presentedWidth: 1920,
      presentedHeight: 1080,
    });

    expect(said).toHaveBeenCalled();
  });
});

describe("createPresenceService, telling somebody about viewings", () => {
  const watching = () => {
    const started = vi.fn();
    const stopped = vi.fn();
    const presence = createPresenceService({
      onPlaybackStarted: started,
      onPlaybackStopped: stopped,
    });

    presence.connect({
      clientId: "tab-1",
      socketId: "socket-1",
      accountId: "account-1",
      profileId: "profile-1",
      profileName: "Dan",
      deviceLabel: "Chrome on Mac",
      send: vi.fn(),
    });

    return { presence, started, stopped };
  };

  it("says who started watching, and on what", () => {
    const { presence, started } = watching();

    presence.startPlayback("tab-1", PLAYBACK);

    expect(started).toHaveBeenCalledWith(
      expect.objectContaining({
        accountId: "account-1",
        profileId: "profile-1",
        profileName: "Dan",
        deviceLabel: "Chrome on Mac",
        mediaId: "media-1",
        mode: "DirectPlay",
      }),
    );
  });

  it("says so when the client stops watching", () => {
    const { presence, stopped } = watching();

    presence.startPlayback("tab-1", PLAYBACK);
    presence.stopPlayback("tab-1");

    expect(stopped).toHaveBeenCalledTimes(1);
  });

  it("says so when an administrator stops it, which is not the client saying so", () => {
    const { presence, stopped } = watching();

    presence.startPlayback("tab-1", PLAYBACK);
    presence.stop("tab-1", "That is enough of that");

    expect(stopped).toHaveBeenCalledTimes(1);
  });

  it("says so when the socket simply closes, which nothing else would report", () => {
    const { presence, stopped } = watching();

    presence.startPlayback("tab-1", PLAYBACK);
    presence.disconnect("tab-1", "socket-1");

    expect(stopped).toHaveBeenCalledTimes(1);
  });

  it("reports how far through it had got, which is cleared the moment it stops", () => {
    const { presence, stopped } = watching();

    presence.startPlayback("tab-1", PLAYBACK);
    presence.heartbeatPlayback("tab-1", true, {
      positionSeconds: 610,
      durationSeconds: 7200,
      bufferedAheadSeconds: 30,
      presentedWidth: 1920,
      presentedHeight: 1080,
    });
    presence.stopPlayback("tab-1");

    expect(stopped).toHaveBeenCalledWith(
      expect.objectContaining({ positionSeconds: 610, durationSeconds: 7200 }),
    );
  });

  it("says nothing about a tab that disconnects without having watched anything", () => {
    const { presence, stopped } = watching();

    presence.disconnect("tab-1", "socket-1");

    expect(stopped).not.toHaveBeenCalled();
  });

  it("does not report a second stop for a viewing already ended", () => {
    const { presence, stopped } = watching();

    presence.startPlayback("tab-1", PLAYBACK);
    presence.stopPlayback("tab-1");
    presence.disconnect("tab-1", "socket-1");

    expect(stopped).toHaveBeenCalledTimes(1);
  });
});

describe("createPresenceService, a client that asks twice", () => {
  const watching = () => {
    const started = vi.fn();
    const stopped = vi.fn();
    const presence = createPresenceService({
      onPlaybackStarted: started,
      onPlaybackStopped: stopped,
    });

    presence.connect({
      clientId: "tab-1",
      socketId: "socket-1",
      accountId: "account-1",
      profileId: "profile-1",
      profileName: "Dan",
      deviceLabel: "Chrome on Mac",
      send: vi.fn(),
    });

    return { presence, started, stopped };
  };

  it("reports one viewing when a player asks for the same thing twice", () => {
    const { presence, started } = watching();

    presence.startPlayback("tab-1", PLAYBACK);
    presence.startPlayback("tab-1", PLAYBACK);

    expect(started).toHaveBeenCalledTimes(1);
  });

  it("keeps the moment it actually began rather than restarting the clock", () => {
    const { presence } = watching();

    presence.startPlayback("tab-1", PLAYBACK);

    const began = presence.list()[0]?.playback?.startedAt;

    presence.startPlayback("tab-1", PLAYBACK);

    expect(presence.list()[0]?.playback?.startedAt).toBe(began);
  });

  it("ends the old viewing before beginning a new one, so neither is left hanging", () => {
    const { presence, started, stopped } = watching();

    presence.startPlayback("tab-1", PLAYBACK);
    presence.startPlayback("tab-1", { ...PLAYBACK, mediaId: "media-2" });

    expect(stopped).toHaveBeenCalledTimes(1);
    expect(started).toHaveBeenCalledTimes(2);
  });

  it("says how it is being played, in the words the sessions page uses", () => {
    const { presence, started } = watching();

    presence.startPlayback("tab-1", PLAYBACK);

    expect(started).toHaveBeenCalledWith(expect.objectContaining({ mode: "DirectPlay" }));
  });
});

describe("createPresenceService, telling somebody who is here", () => {
  const AN_ARRIVAL = {
    clientId: "tab-1",
    socketId: "socket-1",
    accountId: "account-1",
    profileId: "profile-1",
    profileName: "Dan",
    guestOf: null,
    viaShare: null,
    deviceLabel: "Chrome on Mac",
    address: "203.0.113.7",
  };

  const connecting = () => {
    const opened = vi.fn();
    const closed = vi.fn();
    const presence = createPresenceService({ onSessionOpened: opened, onSessionClosed: closed });

    return { presence, opened, closed };
  };

  it("says who arrived and on what, without the parts that are about playing", () => {
    const { presence, opened } = connecting();

    presence.connect({ ...AN_ARRIVAL, send: vi.fn() });

    expect(opened).toHaveBeenCalledWith({
      clientId: "tab-1",
      accountId: "account-1",
      profileId: "profile-1",
      profileName: "Dan",
      guestOf: null,
      viaShare: null,
      fromServer: null,
      deviceLabel: "Chrome on Mac",
      clientLabel: null,
      clientKind: null,
      address: "203.0.113.7",
      sessionId: null,
      deviceId: null,
      identity: null,
      renamed: null,
      userAgent: null,
    });
  });

  it("says what kind of device arrived, where it said so", () => {
    const { presence, opened } = connecting();

    presence.connect({ ...AN_ARRIVAL, clientKind: "tv", send: vi.fn() });

    expect(opened).toHaveBeenCalledWith(expect.objectContaining({ clientKind: "tv" }));
    expect(presence.list()[0]?.clientKind).toBe("tv");
  });

  it("passes a film command to the device it was sent to", () => {
    const { presence } = connecting();
    const send = vi.fn();
    const command = {
      kind: "video" as const,
      command: { kind: "pause" as const },
      fromClientId: "phone",
      fromLabel: "iPhone",
    };

    presence.connect({ ...AN_ARRIVAL, send });

    expect(presence.tell("tab-1", command)).toBe(true);
    expect(send).toHaveBeenCalledWith(command);
  });

  it("says how a guest got in, so whoever shared the link can be named", () => {
    const { presence, opened } = connecting();

    presence.connect({
      ...AN_ARRIVAL,
      accountId: null,
      profileId: null,
      profileName: null,
      guestOf: "Dan",
      viaShare: "share-1",
      send: vi.fn(),
    });

    expect(opened).toHaveBeenCalledWith(
      expect.objectContaining({ guestOf: "Dan", viaShare: "share-1" }),
    );
  });

  it("says nothing about an arrival that was refused because somebody else holds the tab", () => {
    const { presence, opened } = connecting();

    presence.connect({ ...AN_ARRIVAL, send: vi.fn() });
    presence.connect({
      ...AN_ARRIVAL,
      socketId: "socket-2",
      accountId: "account-2",
      send: vi.fn(),
    });

    expect(opened).toHaveBeenCalledTimes(1);
  });

  it("says the tab has gone when the socket holding it closes", () => {
    const { presence, closed } = connecting();

    presence.connect({ ...AN_ARRIVAL, send: vi.fn() });
    presence.disconnect("tab-1", "socket-1");

    expect(closed).toHaveBeenCalledWith("tab-1");
  });

  it("says nothing when a socket that no longer holds the tab closes", () => {
    const { presence, closed } = connecting();

    presence.connect({ ...AN_ARRIVAL, send: vi.fn() });
    presence.connect({ ...AN_ARRIVAL, socketId: "socket-2", send: vi.fn() });
    presence.disconnect("tab-1", "socket-1");

    expect(closed).not.toHaveBeenCalled();
  });

  it("ends the viewing before the session, so nothing is left watching after it has gone", () => {
    const order: string[] = [];
    const presence = createPresenceService({
      onPlaybackStopped: () => order.push("playback"),
      onSessionClosed: () => order.push("session"),
    });

    presence.connect({ ...AN_ARRIVAL, send: vi.fn() });
    presence.startPlayback("tab-1", PLAYBACK);
    presence.disconnect("tab-1", "socket-1");

    expect(order).toEqual(["playback", "session"]);
  });
});

describe("createPresenceService, renaming a device", () => {
  const AN_IPHONE = identifyDevice({
    userAgent: null,
    kind: "phone",
    hints: { system: "ios", model: "iPhone 17 Pro Max" },
  });

  const arriving = (clientId: string, accountId: string, deviceId: string | null) => ({
    clientId,
    socketId: `${clientId}-socket`,
    accountId,
    profileId: null,
    profileName: "Dan",
    deviceLabel: "iPhone 17 Pro Max",
    clientLabel: "Valence for iOS",
    deviceId,
    identity: AN_IPHONE,
    send: vi.fn(),
  });

  const labelOf = (presence: ReturnType<typeof createPresenceService>, clientId: string) =>
    presence.list().find((entry) => entry.clientId === clientId)?.deviceLabel;

  it("calls every connection from the renamed device by its new name", () => {
    const presence = createPresenceService();

    presence.connect(arriving("phone-app", "account-1", "phone-device"));
    presence.connect(arriving("phone-tab", "account-1", "phone-device"));
    presence.renameDevice("account-1", "phone-device", "Kitchen phone");

    expect(labelOf(presence, "phone-app")).toBe("Kitchen phone");
    expect(labelOf(presence, "phone-tab")).toBe("Kitchen phone");
    expect(presence.list()[0]?.renamed).toBe("Kitchen phone");
  });

  it("leaves alone the account’s other devices and anybody else’s device of the same name", () => {
    const presence = createPresenceService();

    presence.connect(arriving("mine", "account-1", "phone-device"));
    presence.connect(arriving("my-other", "account-1", "other-device"));
    presence.connect(arriving("theirs", "account-2", "phone-device"));
    presence.renameDevice("account-1", "phone-device", "Kitchen phone");

    expect(labelOf(presence, "mine")).toBe("Kitchen phone");
    expect(labelOf(presence, "my-other")).toBe("iPhone 17 Pro Max");
    expect(labelOf(presence, "theirs")).toBe("iPhone 17 Pro Max");
  });

  it("gives a device back the name it has of its own when its new name is taken away", () => {
    const presence = createPresenceService();

    presence.connect(arriving("phone-app", "account-1", "phone-device"));
    presence.renameDevice("account-1", "phone-device", "Kitchen phone");
    presence.renameDevice("account-1", "phone-device", null);

    expect(labelOf(presence, "phone-app")).toBe("iPhone 17 Pro Max");
    expect(presence.list()[0]?.renamed).toBeNull();
  });

  it("keeps the name a connection gave where it never said what it is", () => {
    const presence = createPresenceService();

    presence.connect({ ...arriving("old-app", "account-1", "phone-device"), identity: null });
    presence.renameDevice("account-1", "phone-device", "Kitchen phone");

    expect(labelOf(presence, "old-app")).toBe("iPhone 17 Pro Max");
    expect(presence.list()[0]?.renamed).toBe("Kitchen phone");
  });

  it("tells whoever watches the list, and only where something was renamed", () => {
    const presence = createPresenceService();
    const listener = vi.fn();

    presence.connect(arriving("phone-app", "account-1", "phone-device"));
    presence.watch(listener);
    presence.renameDevice("account-1", "another-device", "Kitchen phone");

    expect(listener).not.toHaveBeenCalled();

    presence.renameDevice("account-1", "phone-device", "Kitchen phone");

    expect(listener).toHaveBeenCalledTimes(1);
  });

  it("tells whoever follows the sessions again, under the new name", () => {
    const opened = vi.fn();
    const presence = createPresenceService({ onSessionOpened: opened });

    presence.connect(arriving("phone-app", "account-1", "phone-device"));
    opened.mockClear();
    presence.renameDevice("account-1", "phone-device", "Kitchen phone");

    expect(opened).toHaveBeenCalledTimes(1);
    expect(opened).toHaveBeenCalledWith(
      expect.objectContaining({
        clientId: "phone-app",
        deviceLabel: "Kitchen phone",
        clientLabel: "Valence for iOS",
        renamed: "Kitchen phone",
      }),
    );
    expect(opened.mock.calls[0]?.[0]).not.toHaveProperty("playback");
    expect(opened.mock.calls[0]?.[0]).not.toHaveProperty("connectedAt");
  });
});
