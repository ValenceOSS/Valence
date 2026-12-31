import type {
  ScreenTimeDay,
  ScreenTimeKind,
  ScreenTimeStanding,
} from "@ValenceContracts/schemas/ScreenTime";
import type { PresenceEntry } from "@ValenceServer/presence/PresenceService";
import type { Activity } from "@ValenceServer/screenTime/Activity";
import { bedtimeAt } from "@ValenceServer/screenTime/bedtimeAt";
import { emptyDay } from "@ValenceServer/screenTime/emptyDay";
import { limitsAnything } from "@ValenceServer/screenTime/limitsAnything";
import { SECONDS_COLUMN_OF } from "@ValenceServer/screenTime/SECONDS_COLUMN_OF";
import { standingOf } from "@ValenceServer/screenTime/standingOf";
import type { HeldRules, ScreenTimeStore } from "@ValenceServer/screenTime/ScreenTimeStore";

type LocalClock = { day: string; weekday: number; minuteOfDay: number; secondOfMinute: number };

type ScreenTimeClockNeeds = {
  store: ScreenTimeStore;
  entries: () => PresenceEntry[];
  activityOn: (entry: PresenceEntry) => Activity | null;
  stop: (activity: Activity, why: "up" | "bedtime") => Promise<void>;
  clock: (at: number) => LocalClock;
  ownerHasPin: (profileId: string) => Promise<boolean>;
  isEpisode?: (mediaId: string) => Promise<boolean>;
  tell: (profileId: string, standing: ScreenTimeStanding) => void;
  now?: () => number;
};

type LetFinish = { itemId: string; more: number };

type Refusal = "up" | "bedtime";

const MOST_COUNTED_AT_ONCE_MS = 15_000;
const RULES_KEPT_FOR_MS = 60_000;
const WARN_WITH_SECONDS = 300;

const PRECEDENCE: readonly ScreenTimeKind[] = ["video", "music", "books", "reading"];

/**
 * Counts the screen time of every profile with rules and holds them to it. Each tick adds the time
 * since the last to the day of whichever profile is playing something, once however many devices it
 * plays on, under the kind that counts most: video, then music, then audiobooks, then reading. When
 * a profile's time is up or its bedtime comes, whatever it was playing is stopped, let finish or
 * given one more episode or song, never another film and one for the profile however many devices
 * it plays on, as its owner chose, and anything else it
 * starts is refused, whatever kind counts towards its time. A profile is told whenever what it may
 * do changes, and once each day as its last five minutes begin.
 *
 * @param needs - Where rules and use are kept, what each device is doing, how to stop it, the local
 *   clock, whether a video is an episode, and who to tell.
 * @returns The clock.
 */
const createScreenTimeClock = (needs: ScreenTimeClockNeeds) => {
  const now = needs.now ?? Date.now;
  let ruled = new Map<string, HeldRules>();
  let pins = new Map<string, boolean>();
  let ruledAt = Number.NEGATIVE_INFINITY;
  let lastTick: number | null = null;
  let currentDay: string | null = null;
  const today = new Map<string, ScreenTimeDay>();
  const carried = new Map<string, number>();
  const finishing = new Map<string, Map<string, LetFinish>>();
  const ranOut = new Set<string>();
  const told = new Map<string, string>();

  /**
   * Whether something may be the one more a profile is given once its time is up: an episode, a
   * song or a chapter may, a film or any other video may not.
   *
   * @param kind - What kind of thing it is.
   * @param itemId - Which.
   * @returns Whether it may.
   */
  const mayBeOneMore = async (kind: ScreenTimeKind, itemId: string): Promise<boolean> =>
    kind !== "video" || needs.isEpisode === undefined || (await needs.isEpisode(itemId));

  const refresh = async (force = false) => {
    if (!force && now() - ruledAt < RULES_KEPT_FOR_MS) {
      return;
    }

    ruled = await needs.store.ruled();
    pins = new Map(
      await Promise.all(
        [...ruled.keys()].map(async (id) => [id, await needs.ownerHasPin(id)] as const),
      ),
    );
    ruledAt = now();
  };

  const dayOf = async (profileId: string, day: string): Promise<ScreenTimeDay> => {
    const held = today.get(profileId);

    if (held !== undefined && held.day === day) {
      return held;
    }

    const [read] = await needs.store.daysOf(profileId, [day]);
    const fresh = read ?? emptyDay(day);

    today.set(profileId, fresh);

    return fresh;
  };

  const lateForSeconds = (held: HeldRules | null): number =>
    held === null || held.lateUntil === null
      ? 0
      : Math.max(0, Math.ceil((held.lateUntil.getTime() - now()) / 1000));

  /**
   * Why a profile held to its rules is kept from what it plays: bedtime where bedtime holds it now,
   * whatever else its standing says, and its time being up otherwise.
   *
   * @param held - Its rules.
   * @param local - Where the household's clock stands.
   * @returns Why.
   */
  const refusalOf = (held: HeldRules, local: LocalClock): Refusal =>
    bedtimeAt(held.rules.bedtime, local.minuteOfDay, local.secondOfMinute, lateForSeconds(held))
      ?.holdsInSeconds === 0
      ? "bedtime"
      : "up";

  const standingFor = async (
    profileId: string,
    held: HeldRules,
    local: LocalClock,
  ): Promise<ScreenTimeStanding> =>
    standingOf({
      rules: held.rules,
      used: await dayOf(profileId, local.day),
      weekday: local.weekday,
      minuteOfDay: local.minuteOfDay,
      secondOfMinute: local.secondOfMinute,
      isFinishing: (finishing.get(profileId)?.size ?? 0) > 0,
      lateForSeconds: lateForSeconds(held),
      ownerHasPin: pins.get(profileId) ?? false,
    });

  const tellIfChanged = (profileId: string, standing: ScreenTimeStanding) => {
    const isWarned =
      standing.leftSeconds !== null &&
      standing.leftSeconds > 0 &&
      standing.leftSeconds <= WARN_WITH_SECONDS;
    const said = `${standing.state} ${String(isWarned)}`;

    if (told.get(profileId) !== said) {
      told.set(profileId, said);
      needs.tell(profileId, standing);
    }
  };

  const holdTo = async (
    profileId: string,
    held: HeldRules,
    standing: ScreenTimeStanding,
    why: Refusal,
    activities: readonly Activity[],
  ) => {
    const letFinish = finishing.get(profileId) ?? new Map<string, LetFinish>();

    if (standing.state === "free" || standing.state === "counting") {
      ranOut.delete(profileId);
      finishing.delete(profileId);

      return;
    }

    const isFirst = !ranOut.has(profileId);

    ranOut.add(profileId);

    for (const [clientId] of letFinish) {
      if (!activities.some((activity) => activity.clientId === clientId)) {
        letFinish.delete(clientId);
      }
    }

    for (const activity of activities) {
      const allowed = letFinish.get(activity.clientId);

      if (
        isFirst &&
        activity.isPlaying &&
        activity.kind !== "reading" &&
        held.rules.whenTimeIsUp !== "stop"
      ) {
        letFinish.set(activity.clientId, {
          itemId: activity.itemId,
          more: held.rules.whenTimeIsUp === "oneMore" ? 1 : 0,
        });
      } else if (allowed !== undefined && allowed.itemId !== activity.itemId) {
        if (allowed.more > 0 && (await mayBeOneMore(activity.kind, activity.itemId))) {
          for (const [clientId, other] of letFinish) {
            letFinish.set(clientId, { ...other, more: 0 });
          }

          letFinish.set(activity.clientId, { itemId: activity.itemId, more: allowed.more - 1 });
        } else {
          letFinish.delete(activity.clientId);
          await needs.stop(activity, why);
        }
      } else if (allowed === undefined) {
        await needs.stop(activity, why);
      }
    }

    if (letFinish.size === 0) {
      finishing.delete(profileId);
    } else {
      finishing.set(profileId, letFinish);
    }
  };

  /**
   * Adds the time since the last tick to each playing profile's day, and holds each to its rules.
   */
  const tick = async (): Promise<void> => {
    const at = now();
    const elapsed =
      lastTick === null ? 0 : Math.min(Math.max(at - lastTick, 0), MOST_COUNTED_AT_ONCE_MS);

    lastTick = at;
    await refresh();

    const local = needs.clock(at);

    if (local.day !== currentDay) {
      currentDay = local.day;
      today.clear();

      for (const profileId of new Set([...finishing.keys(), ...ranOut])) {
        const held = ruled.get(profileId);

        if (held === undefined || refusalOf(held, local) !== "bedtime") {
          finishing.delete(profileId);
          ranOut.delete(profileId);
        }
      }
    }

    const byProfile = new Map<string, Activity[]>();

    for (const entry of needs.entries()) {
      const { profileId } = entry;
      const activity = profileId === null || !ruled.has(profileId) ? null : needs.activityOn(entry);

      if (profileId !== null && activity !== null) {
        byProfile.set(profileId, [...(byProfile.get(profileId) ?? []), activity]);
      }
    }

    for (const [profileId, held] of ruled) {
      const activities = byProfile.get(profileId) ?? [];
      const playing = activities.filter((activity) => activity.isPlaying);
      const kind = PRECEDENCE.find((one) => playing.some((activity) => activity.kind === one));

      if (kind !== undefined) {
        const counted = (carried.get(profileId) ?? 0) + elapsed / 1000;
        const whole = Math.floor(counted);

        carried.set(profileId, counted - whole);

        if (whole > 0) {
          const day = await dayOf(profileId, local.day);

          day[SECONDS_COLUMN_OF[kind]] += whole;
          await needs.store.addUse(profileId, local.day, kind, whole);
        }
      }

      const standing = await standingFor(profileId, held, local);

      await holdTo(profileId, held, standing, refusalOf(held, local), activities);
      tellIfChanged(profileId, await standingFor(profileId, held, local));
    }
  };

  /**
   * Whether a profile may start playing something now, and why not where it may not.
   *
   * @param profileId - Who is asking.
   * @param clientId - The device it would play on, or nothing where the request does not say,
   *   as a stream of a song or a chapter does not; then only what is being let finish may go on.
   * @param kind - What kind of thing it is.
   * @param itemId - Which video, song, chapter or book.
   * @returns Nothing where it may, or why it may not: time is up, or it is bedtime.
   */
  const mayStart = async (
    profileId: string,
    clientId: string | null,
    kind: ScreenTimeKind,
    itemId: string,
  ): Promise<Refusal | null> => {
    await refresh();

    const held = ruled.get(profileId);

    if (held === undefined) {
      return null;
    }

    const local = needs.clock(now());
    const standing = await standingFor(profileId, held, local);

    if (standing.state === "free" || standing.state === "counting") {
      return null;
    }

    const letFinish = finishing.get(profileId);
    const allowed =
      clientId === null
        ? [...(letFinish?.values() ?? [])].find((one) => one.itemId === itemId)
        : letFinish?.get(clientId);

    return allowed !== undefined &&
      (allowed.itemId === itemId || (allowed.more > 0 && (await mayBeOneMore(kind, itemId))))
      ? null
      : refusalOf(held, local);
  };

  /**
   * What a profile may do with its screen time now, read afresh from where it is kept.
   *
   * @param profileId - Whose.
   * @returns The standing.
   */
  const standingNow = async (profileId: string): Promise<ScreenTimeStanding> => {
    const held = await needs.store.rulesOf(profileId);
    const local = needs.clock(now());
    const [used] = await needs.store.daysOf(profileId, [local.day]);

    return standingOf({
      rules: held?.rules ?? null,
      used: used ?? null,
      weekday: local.weekday,
      minuteOfDay: local.minuteOfDay,
      secondOfMinute: local.secondOfMinute,
      isFinishing: (finishing.get(profileId)?.size ?? 0) > 0,
      lateForSeconds: lateForSeconds(held),
      ownerHasPin: held === null ? false : await needs.ownerHasPin(profileId),
    });
  };

  /**
   * Which day it is on the household's clock.
   *
   * @returns The day, written as a date.
   */
  const dayNow = (): string => needs.clock(now()).day;

  /**
   * Forgets what is held of a profile, after its rules or its time change, and tells it where it
   * now stands.
   *
   * @param profileId - Whose rules or time changed.
   */
  const changed = async (profileId: string): Promise<void> => {
    today.delete(profileId);
    finishing.delete(profileId);
    ranOut.delete(profileId);
    told.delete(profileId);
    await refresh(true);

    const held = ruled.get(profileId);
    const local = needs.clock(now());
    const standing =
      held === undefined
        ? standingOf({
            rules: null,
            used: null,
            weekday: local.weekday,
            minuteOfDay: local.minuteOfDay,
            secondOfMinute: local.secondOfMinute,
            isFinishing: false,
            lateForSeconds: 0,
            ownerHasPin: false,
          })
        : await standingFor(profileId, held, local);

    told.set(profileId, "");
    needs.tell(profileId, standing);
  };

  /**
   * Gives a profile more time from now, and tells it where it then stands. Within bedtime's hours,
   * bedtime is put off for as long again, and the allowance topped up to last as long where it
   * would not; outside them, the time is added to the day's allowance, or, with no allowance, the
   * coming bedtime is put off by it.
   *
   * @param profileId - Whose time.
   * @param seconds - How much more.
   * @returns Where it then stands, or nothing where it has no rules to give time against.
   */
  const giveTime = async (
    profileId: string,
    seconds: number,
  ): Promise<ScreenTimeStanding | null> => {
    const held = await needs.store.rulesOf(profileId);

    if (held === null || !limitsAnything(held.rules)) {
      return null;
    }

    const at = now();
    const local = needs.clock(at);
    const [used] = await needs.store.daysOf(profileId, [local.day]);
    const late = lateForSeconds(held);
    const { allowanceSeconds, usedSeconds } = standingOf({
      rules: held.rules,
      used: used ?? null,
      weekday: local.weekday,
      minuteOfDay: local.minuteOfDay,
      secondOfMinute: local.secondOfMinute,
      isFinishing: false,
      lateForSeconds: late,
      ownerHasPin: false,
    });
    const bedtime = bedtimeAt(held.rules.bedtime, local.minuteOfDay, local.secondOfMinute, late);
    const lateFor =
      bedtime === null || bedtime.holdsInSeconds === null ? null : bedtime.holdsInSeconds + seconds;

    if (lateFor !== null && (bedtime?.isInWindow === true || allowanceSeconds === null)) {
      await needs.store.putOffBedtime(profileId, new Date(at + lateFor * 1000));

      const short = allowanceSeconds === null ? 0 : usedSeconds + lateFor - allowanceSeconds;

      if (short > 0) {
        await needs.store.addExtra(profileId, local.day, short);
      }
    } else if (allowanceSeconds !== null) {
      await needs.store.addExtra(profileId, local.day, seconds);
    }

    await changed(profileId);

    return standingNow(profileId);
  };

  return { tick, mayStart, standingNow, today: dayNow, changed, giveTime };
};

type ScreenTimeClock = ReturnType<typeof createScreenTimeClock>;

export type { LocalClock, ScreenTimeClock, ScreenTimeClockNeeds };

export { createScreenTimeClock };
