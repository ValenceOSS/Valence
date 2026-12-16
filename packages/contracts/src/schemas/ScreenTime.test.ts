import { describe, expect, it } from 'vitest';
import {
  MoreTimeSchema,
  MoreTimeWithPinSchema,
  ProfileScreenTimeSchema,
  ScreenTimeDaySchema,
  ScreenTimeRulesSchema,
  ScreenTimeStandingSchema,
} from './ScreenTime';

const rules = {
  weekdayMinutes: 90,
  weekendMinutes: 180,
  bedtime: { from: 19 * 60 + 30, until: 7 * 60 },
  counts: 'everything',
  whenTimeIsUp: 'finish',
} as const;

const standing = {
  state: 'counting',
  allowanceSeconds: 5400,
  usedSeconds: 1200,
  leftSeconds: 4200,
  bedtime: rules.bedtime,
  secondsUntilChange: 3600,
  mayAskForMore: true,
} as const;

describe('ScreenTimeRulesSchema', () => {
  it('reads rules as the owner sets them', () => {
    expect(ScreenTimeRulesSchema.parse(rules)).toEqual(rules);
  });

  it('reads a day with no limit and no bedtime', () => {
    const open = { ...rules, weekdayMinutes: null, weekendMinutes: null, bedtime: null };

    expect(ScreenTimeRulesSchema.parse(open)).toEqual(open);
  });

  it('refuses a bedtime that starts and ends at once, or past the end of the day', () => {
    expect(
      ScreenTimeRulesSchema.safeParse({ ...rules, bedtime: { from: 600, until: 600 } }).success,
    ).toBe(false);
    expect(
      ScreenTimeRulesSchema.safeParse({ ...rules, bedtime: { from: 1440, until: 0 } }).success,
    ).toBe(false);
  });

  it('refuses a daily allowance under five minutes or over a whole day', () => {
    expect(ScreenTimeRulesSchema.safeParse({ ...rules, weekdayMinutes: 4 }).success).toBe(false);
    expect(ScreenTimeRulesSchema.safeParse({ ...rules, weekendMinutes: 1441 }).success).toBe(false);
  });
});

describe('ScreenTimeDaySchema', () => {
  it('reads a day of use by kind', () => {
    const day = {
      day: '2026-12-15',
      videoSeconds: 3000,
      musicSeconds: 600,
      booksSeconds: 0,
      readingSeconds: 120,
      extraSeconds: 900,
    };

    expect(ScreenTimeDaySchema.parse(day)).toEqual(day);
  });

  it('refuses a day not written as a date', () => {
    expect(
      ScreenTimeDaySchema.safeParse({
        day: '15/12/2026',
        videoSeconds: 0,
        musicSeconds: 0,
        booksSeconds: 0,
        readingSeconds: 0,
        extraSeconds: 0,
      }).success,
    ).toBe(false);
  });
});

describe('ProfileScreenTimeSchema', () => {
  it('reads what the owner sees of a profile', () => {
    const seen = { rules, today: standing, days: [], ownerHasPin: true };

    expect(ProfileScreenTimeSchema.parse(seen)).toEqual(seen);
  });

  it('reads a profile with no rules, free all day', () => {
    const free = {
      ...standing,
      state: 'free',
      allowanceSeconds: null,
      leftSeconds: null,
      bedtime: null,
      secondsUntilChange: null,
    } as const;

    expect(ScreenTimeStandingSchema.parse(free)).toEqual(free);
  });
});

describe('MoreTimeSchema', () => {
  it('takes any whole number of minutes from five to twelve hours', () => {
    expect(
      [5, 15, 45, 90, 720].map((minutes) => MoreTimeSchema.safeParse({ minutes }).success),
    ).toEqual([true, true, true, true, true]);
  });

  it('refuses less than five minutes or more than twelve hours', () => {
    expect([0, 4, 721].map((minutes) => MoreTimeSchema.safeParse({ minutes }).success)).toEqual([
      false,
      false,
      false,
    ]);
  });

  it('refuses part of a minute', () => {
    expect(MoreTimeSchema.safeParse({ minutes: 7.5 }).success).toBe(false);
  });

  it('needs a PIN where it is asked for on the profile itself', () => {
    expect(MoreTimeWithPinSchema.safeParse({ minutes: 15 }).success).toBe(false);
    expect(MoreTimeWithPinSchema.safeParse({ minutes: 15, pin: '1234' }).success).toBe(true);
  });
});
