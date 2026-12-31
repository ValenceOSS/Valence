import { describe, expect, it, vi } from "vitest";
import type { ScreenTimeRules, ScreenTimeStanding } from "@ValenceContracts/schemas/ScreenTime";
import type { PresenceEntry } from "@ValenceServer/presence/PresenceService";
import type { Activity } from "@ValenceServer/screenTime/Activity";
import { createMemoryScreenTimeStore } from "@ValenceServer/screenTime/createMemoryScreenTimeStore";
import { createScreenTimeClock } from "@ValenceServer/screenTime/createScreenTimeClock";

const RULES: ScreenTimeRules = {
  weekdayMinutes: 10,
  weekendMinutes: 10,
  bedtime: null,
  counts: "everything",
  whenTimeIsUp: "stop",
};

const DAY = "2026-12-15";

/**
 * A device as presence holds it, belonging to a profile.
 *
 * @param clientId - Which device.
 * @param profileId - Whose.
 * @returns The device.
 */
const device = (clientId: string, profileId: string): PresenceEntry => ({
  clientId,
  accountId: "account",
  profileId,
  profileName: profileId,
  guestOf: null,
  fromServer: null,
  viaShare: null,
  address: null,
  deviceLabel: clientId,
  clientLabel: null,
  sessionId: null,
  deviceId: null,
  identity: null,
  renamed: null,
  userAgent: null,
  clientKind: null,
  connectedAt: 0,
  playback: null,
});

/**
 * A clock over a memory store, its devices and the time both wound by hand.
 *
 * @param rules - The kid's rules.
 * @returns The clock, and ways to change what each device does and move time on.
 */
const aClock = async (rules: ScreenTimeRules = RULES) => {
  const store = createMemoryScreenTimeStore();
  let nowMs = 0;
  let minuteOfDay = 16 * 60;
  let day = DAY;
  const doing = new Map<string, Activity | null>();
  const stop = vi.fn((activity: Activity) => {
    doing.set(activity.clientId, null);

    return Promise.resolve();
  });
  const tell = vi.fn<(profileId: string, standing: ScreenTimeStanding) => void>();

  await store.setRules("kid", rules);

  const clock = createScreenTimeClock({
    store,
    entries: () => [device("tv", "kid"), device("phone", "kid"), device("laptop", "parent")],
    activityOn: (entry) => doing.get(entry.clientId) ?? null,
    stop,
    clock: () => ({ day, weekday: 1, minuteOfDay, secondOfMinute: 0 }),
    ownerHasPin: () => Promise.resolve(true),
    isEpisode: (mediaId) => Promise.resolve(mediaId.startsWith("episode")),
    tell,
    now: () => nowMs,
  });

  const play = (clientId: string, kind: Activity["kind"], itemId: string, isPlaying = true) => {
    doing.set(clientId, { clientId, kind, itemId, isPlaying, transcoderSessionId: null });
  };

  const run = async (seconds: number, step = 5) => {
    for (let gone = 0; gone < seconds; gone += step) {
      nowMs += step * 1000;
      await clock.tick();
    }
  };

  await clock.tick();

  return {
    clock,
    store,
    stop,
    tell,
    play,
    run,
    doing,
    at: (minute: number) => {
      minuteOfDay = minute;
    },
    on: (next: string) => {
      day = next;
    },
  };
};

describe("createScreenTimeClock", () => {
  it("counts a profile’s playing once however many devices it plays on, under video first", async () => {
    const { store, play, run } = await aClock();

    play("tv", "video", "film");
    play("phone", "music", "song");
    await run(60);

    expect((await store.daysOf("kid", [DAY]))[0]).toMatchObject({
      videoSeconds: 60,
      musicSeconds: 0,
    });
  });

  it("does not count what is paused, or a profile with no rules", async () => {
    const { store, play, run, doing } = await aClock();

    play("tv", "video", "film", false);
    doing.set("laptop", {
      clientId: "laptop",
      kind: "video",
      itemId: "film",
      isPlaying: true,
      transcoderSessionId: null,
    });
    await run(60);

    expect((await store.daysOf("kid", [DAY]))[0]?.videoSeconds).toBe(0);
    expect((await store.daysOf("parent", [DAY]))[0]?.videoSeconds).toBe(0);
  });

  it("counts a long gap between ticks as no more than fifteen seconds", async () => {
    const { store, play, run } = await aClock();

    play("tv", "video", "film");
    await run(60, 60);

    expect((await store.daysOf("kid", [DAY]))[0]?.videoSeconds).toBe(15);
  });

  it("stops what is playing the moment time is up where the owner said so", async () => {
    const { clock, play, run, stop } = await aClock();

    play("tv", "video", "film");
    await run(600);

    expect(stop).toHaveBeenCalledWith(expect.objectContaining({ clientId: "tv" }), "up");
    await expect(clock.mayStart("kid", "tv", "video", "film")).resolves.toBe("up");
  });

  it("lets what is playing finish, then stops whatever comes next", async () => {
    const { clock, play, run, stop } = await aClock({ ...RULES, whenTimeIsUp: "finish" });

    play("tv", "video", "episode-1");
    await run(620);

    expect(stop).not.toHaveBeenCalled();
    await expect(clock.mayStart("kid", "tv", "video", "episode-1")).resolves.toBeNull();
    await expect(clock.mayStart("kid", "tv", "video", "episode-2")).resolves.toBe("up");
    await expect(clock.mayStart("kid", "phone", "music", "song")).resolves.toBe("up");

    play("tv", "video", "episode-2");
    await run(5);

    expect(stop).toHaveBeenCalledWith(expect.objectContaining({ itemId: "episode-2" }), "up");
  });

  it("gives one more where the owner said so, then stops the one after", async () => {
    const { clock, play, run, stop } = await aClock({ ...RULES, whenTimeIsUp: "oneMore" });

    play("tv", "video", "episode-1");
    await run(620);
    await expect(clock.mayStart("kid", "tv", "video", "episode-2")).resolves.toBeNull();

    play("tv", "video", "episode-2");
    await run(5);

    expect(stop).not.toHaveBeenCalled();

    play("tv", "video", "episode-3");
    await run(5);

    expect(stop).toHaveBeenCalledWith(expect.objectContaining({ itemId: "episode-3" }), "up");
  });

  it("gives one more for the profile, not one on each device it plays on", async () => {
    const { clock, play, run, stop } = await aClock({ ...RULES, whenTimeIsUp: "oneMore" });

    play("tv", "video", "episode-1");
    play("phone", "video", "episode-5");
    await run(620);

    play("tv", "video", "episode-2");
    await run(5);

    expect(stop).not.toHaveBeenCalled();
    await expect(clock.mayStart("kid", "phone", "video", "episode-6")).resolves.toBe("up");

    play("phone", "video", "episode-6");
    await run(5);

    expect(stop).toHaveBeenCalledWith(expect.objectContaining({ itemId: "episode-6" }), "up");
  });

  it("gives no film as the one more, only an episode or a song", async () => {
    const { clock, play, run, stop } = await aClock({ ...RULES, whenTimeIsUp: "oneMore" });

    play("tv", "video", "episode-1");
    await run(620);

    await expect(clock.mayStart("kid", "tv", "video", "film-1")).resolves.toBe("up");
    await expect(clock.mayStart("kid", "tv", "video", "episode-2")).resolves.toBeNull();

    play("tv", "video", "film-1");
    await run(5);

    expect(stop).toHaveBeenCalledWith(expect.objectContaining({ itemId: "film-1" }), "up");
  });

  it("says it is finishing while something is let finish, and up once it is done", async () => {
    const { clock, play, run, doing } = await aClock({ ...RULES, whenTimeIsUp: "finish" });

    play("tv", "video", "episode-1");
    await run(620);

    expect((await clock.standingNow("kid")).state).toBe("finishing");

    doing.set("tv", null);
    await run(5);

    expect((await clock.standingNow("kid")).state).toBe("up");
  });

  it("stops a book being read straight away, there being nothing to finish", async () => {
    const { play, run, stop } = await aClock({ ...RULES, whenTimeIsUp: "finish" });

    play("phone", "reading", "book");
    await run(620);

    expect(stop).toHaveBeenCalledWith(expect.objectContaining({ kind: "reading" }), "up");
  });

  it("stops everything playing at bedtime, and starts nothing, even where only video counts", async () => {
    const { clock, play, run, stop, at } = await aClock({
      ...RULES,
      weekdayMinutes: null,
      bedtime: { from: 19 * 60, until: 7 * 60 },
      counts: "video",
    });

    play("tv", "video", "film");
    play("phone", "music", "song");
    at(19 * 60);
    await run(5);

    expect(stop).toHaveBeenCalledTimes(2);
    expect(stop).toHaveBeenCalledWith(expect.objectContaining({ kind: "video" }), "bedtime");
    expect(stop).toHaveBeenCalledWith(expect.objectContaining({ kind: "music" }), "bedtime");
    await expect(clock.mayStart("kid", "phone", "music", "another-song")).resolves.toBe("bedtime");
    await expect(clock.mayStart("kid", "tv", "video", "film")).resolves.toBe("bedtime");
  });

  it("lets what is playing finish at bedtime, saying so rather than shutting it out", async () => {
    const { clock, play, run, at, doing } = await aClock({
      ...RULES,
      weekdayMinutes: null,
      bedtime: { from: 19 * 60, until: 7 * 60 },
      whenTimeIsUp: "finish",
    });

    play("tv", "video", "film");
    at(19 * 60);
    await run(5);

    expect((await clock.standingNow("kid")).state).toBe("finishing");
    await expect(clock.mayStart("kid", "tv", "video", "film")).resolves.toBeNull();
    await expect(clock.mayStart("kid", "tv", "video", "another-film")).resolves.toBe("bedtime");

    doing.set("tv", null);
    await run(5);

    expect((await clock.standingNow("kid")).state).toBe("bedtime");
  });

  it("carries what is being let finish through midnight while it is still bedtime", async () => {
    const { play, run, at, on, stop } = await aClock({
      ...RULES,
      weekdayMinutes: null,
      bedtime: { from: 19 * 60, until: 7 * 60 },
      whenTimeIsUp: "oneMore",
    });

    play("tv", "video", "episode-1");
    at(23 * 60 + 59);
    await run(5);
    play("tv", "video", "episode-2");
    await run(5);

    on("2026-12-16");
    at(0);
    await run(5);

    expect(stop).not.toHaveBeenCalled();

    play("tv", "video", "episode-3");
    await run(5);

    expect(stop).toHaveBeenCalledWith(expect.objectContaining({ itemId: "episode-3" }), "bedtime");
  });

  it("puts bedtime off and tops up a spent allowance when time is given at bedtime", async () => {
    const { clock, store, play, run, at } = await aClock({
      ...RULES,
      bedtime: { from: 19 * 60, until: 7 * 60 },
    });

    play("tv", "video", "film");
    await run(600);
    at(20 * 60);
    await run(5);

    expect((await clock.standingNow("kid")).state).toBe("bedtime");

    const given = await clock.giveTime("kid", 900);

    expect(given).toMatchObject({ state: "counting", leftSeconds: 900 });
    expect((await store.daysOf("kid", [DAY]))[0]?.extraSeconds).toBe(900);
    await expect(clock.mayStart("kid", "tv", "video", "film")).resolves.toBeNull();
  });

  it("puts bedtime off again from where time given before ends, under bedtime alone", async () => {
    const { clock, run, at } = await aClock({
      ...RULES,
      weekdayMinutes: null,
      bedtime: { from: 19 * 60, until: 7 * 60 },
    });

    at(20 * 60);
    await run(5);

    expect(await clock.giveTime("kid", 900)).toMatchObject({
      state: "counting",
      leftSeconds: 900,
    });

    await run(300);

    expect(await clock.giveTime("kid", 900)).toMatchObject({
      state: "counting",
      leftSeconds: 1500,
    });
  });

  it("puts the coming bedtime off by time given before it, where the day has no allowance", async () => {
    const { clock, run, at } = await aClock({
      ...RULES,
      weekdayMinutes: null,
      bedtime: { from: 19 * 60, until: 7 * 60 },
    });

    at(18 * 60 + 55);
    await run(5);

    expect(await clock.giveTime("kid", 900)).toMatchObject({
      state: "counting",
      leftSeconds: 1200,
    });
  });

  it("adds time given outside bedtime to the day’s allowance", async () => {
    const { clock, store, play, run } = await aClock();

    play("tv", "video", "film");
    await run(600);

    expect(await clock.giveTime("kid", 900)).toMatchObject({
      state: "counting",
      leftSeconds: 900,
    });
    expect((await store.daysOf("kid", [DAY]))[0]?.extraSeconds).toBe(900);
  });

  it("gives no time to a profile with no rules, or with rules that limit nothing", async () => {
    const { clock, store } = await aClock();

    await expect(clock.giveTime("parent", 900)).resolves.toBeNull();

    await store.setRules("kid", {
      ...RULES,
      weekdayMinutes: null,
      weekendMinutes: null,
      bedtime: null,
    });

    await expect(clock.giveTime("kid", 900)).resolves.toBeNull();
  });

  it("lets a profile start again once it is given more time", async () => {
    const { clock, store, play, run } = await aClock();

    play("tv", "video", "film");
    await run(600);
    await expect(clock.mayStart("kid", "tv", "video", "film")).resolves.toBe("up");

    await store.addExtra("kid", DAY, 900);
    await clock.changed("kid");

    await expect(clock.mayStart("kid", "tv", "video", "film")).resolves.toBeNull();
  });

  it("tells a profile as its last five minutes begin and as its time runs out, once each", async () => {
    const { play, run, tell } = await aClock();

    tell.mockClear();
    play("tv", "video", "film");
    await run(610);

    expect(tell.mock.calls.map(([, standing]) => [standing.state, standing.leftSeconds])).toEqual([
      ["counting", 300],
      ["up", 0],
    ]);
  });

  it("reads a new day’s use from the moment it begins, before the clock next counts", async () => {
    const { clock, store, on } = await aClock();

    await expect(clock.mayStart("kid", "tv", "video", "film")).resolves.toBeNull();
    await store.addUse("kid", "2026-12-16", "video", 3600);
    on("2026-12-16");

    await expect(clock.mayStart("kid", "tv", "video", "film")).resolves.toBe("up");
  });

  it("lets anything start for a profile with no rules", async () => {
    const { clock } = await aClock();

    await expect(clock.mayStart("parent", "laptop", "video", "film")).resolves.toBeNull();
  });
});
