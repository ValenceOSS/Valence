import type {
  ScreenTimeDay,
  ScreenTimeRules,
  ScreenTimeStanding,
} from "@ValenceContracts/schemas/ScreenTime";
import { bedtimeAt } from "@ValenceServer/screenTime/bedtimeAt";

type StandingInput = {
  rules: ScreenTimeRules | null;
  used: ScreenTimeDay | null;
  weekday: number;
  minuteOfDay: number;
  secondOfMinute: number;
  isFinishing: boolean;
  lateForSeconds: number;
  ownerHasPin: boolean;
};

const DAY_SECONDS = 86_400;
const SATURDAY = 5;
const SOONEST_CHANGE_SECONDS = 5;

/**
 * What a profile may do with its screen time at a moment, worked out from its rules and what it
 * has used today: nothing to stop it, time running down to the end of its allowance or to bedtime,
 * something being let finish, time up, or bedtime, and how long until that next changes, so a
 * screen showing it knows when to look again. Saturdays and Sundays take the weekend allowance.
 * Time given on top of the day's allowance adds to it, and time given at bedtime puts bedtime off
 * for as long. Only video counts where the rules say so.
 *
 * @param input - The rules, today's use, where the clock stands, whether something is being let
 *   finish, how long bedtime is put off for, and whether the owner has a PIN to give more time with.
 * @returns The standing.
 */
const standingOf = ({
  rules,
  used,
  weekday,
  minuteOfDay,
  secondOfMinute,
  isFinishing,
  lateForSeconds,
  ownerHasPin,
}: StandingInput): ScreenTimeStanding => {
  const counted =
    used === null
      ? 0
      : rules?.counts === "video"
        ? used.videoSeconds
        : used.videoSeconds + used.musicSeconds + used.booksSeconds + used.readingSeconds;

  if (rules === null) {
    return {
      state: "free",
      allowanceSeconds: null,
      usedSeconds: counted,
      leftSeconds: null,
      bedtime: null,
      secondsUntilChange: null,
      mayAskForMore: false,
    };
  }

  const minutes = weekday >= SATURDAY ? rules.weekendMinutes : rules.weekdayMinutes;
  const allowanceSeconds = minutes === null ? null : minutes * 60 + (used?.extraSeconds ?? 0);
  const { bedtime } = rules;
  const bedtimeNow = bedtimeAt(bedtime, minuteOfDay, secondOfMinute, lateForSeconds);
  const stopsInSeconds = bedtimeNow?.holdsInSeconds ?? null;
  const isBedtime = stopsInSeconds === 0;
  const allowanceLeft = allowanceSeconds === null ? null : Math.max(0, allowanceSeconds - counted);
  const leftSeconds =
    allowanceLeft === null
      ? stopsInSeconds
      : stopsInSeconds === null
        ? allowanceLeft
        : Math.min(allowanceLeft, stopsInSeconds);
  const changes =
    bedtimeNow !== null && isBedtime
      ? [bedtimeNow.endsInSeconds]
      : [
          DAY_SECONDS - minuteOfDay * 60 - secondOfMinute,
          ...(stopsInSeconds !== null && stopsInSeconds > 0 ? [stopsInSeconds] : []),
          ...(lateForSeconds > 0 ? [lateForSeconds] : []),
          ...(leftSeconds !== null && leftSeconds > 0 ? [leftSeconds] : []),
        ];

  return {
    state:
      leftSeconds === 0
        ? isFinishing
          ? "finishing"
          : isBedtime
            ? "bedtime"
            : "up"
        : leftSeconds === null
          ? "free"
          : "counting",
    allowanceSeconds,
    usedSeconds: counted,
    leftSeconds,
    bedtime,
    secondsUntilChange: Math.max(SOONEST_CHANGE_SECONDS, Math.min(...changes)),
    mayAskForMore: ownerHasPin,
  };
};

export type { StandingInput };

export { standingOf };
