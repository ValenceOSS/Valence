import { z } from 'zod';

const SCREEN_TIME_COUNTS = ['everything', 'video'] as const;

const SCREEN_TIME_ENDINGS = ['stop', 'finish', 'oneMore'] as const;

const MinuteOfDaySchema = z.number().int().min(0).max(1439);

const DailyMinutesSchema = z.number().int().min(5).max(1440).nullable();

const BedtimeSchema = z
  .object({ from: MinuteOfDaySchema, until: MinuteOfDaySchema })
  .refine((bedtime) => bedtime.from !== bedtime.until);

const ScreenTimeRulesSchema = z.object({
  weekdayMinutes: DailyMinutesSchema,
  weekendMinutes: DailyMinutesSchema,
  bedtime: BedtimeSchema.nullable(),
  counts: z.enum(SCREEN_TIME_COUNTS),
  whenTimeIsUp: z.enum(SCREEN_TIME_ENDINGS),
});

const ScreenTimeKindSchema = z.enum(['video', 'music', 'books', 'reading']);

const ScreenTimeDaySchema = z.object({
  day: z.string().regex(/^\d{4}-\d{2}-\d{2}$/u),
  videoSeconds: z.number().int().min(0),
  musicSeconds: z.number().int().min(0),
  booksSeconds: z.number().int().min(0),
  readingSeconds: z.number().int().min(0),
  extraSeconds: z.number().int().min(0),
});

const ScreenTimeStateSchema = z.enum(['free', 'counting', 'finishing', 'up', 'bedtime']);

const ScreenTimeStandingSchema = z.object({
  state: ScreenTimeStateSchema,
  allowanceSeconds: z.number().int().min(0).nullable(),
  usedSeconds: z.number().int().min(0),
  leftSeconds: z.number().int().min(0).nullable(),
  bedtime: BedtimeSchema.nullable(),
  secondsUntilChange: z.number().int().min(0).nullable(),
  mayAskForMore: z.boolean(),
});

const ProfileScreenTimeSchema = z.object({
  rules: ScreenTimeRulesSchema.nullable(),
  today: ScreenTimeStandingSchema,
  days: z.array(ScreenTimeDaySchema),
  ownerHasPin: z.boolean(),
});

const MoreTimeSchema = z.object({
  minutes: z.number().int().min(5).max(720),
});

const MoreTimeWithPinSchema = MoreTimeSchema.extend({ pin: z.string().min(1).max(64) });

type ScreenTimeRules = z.infer<typeof ScreenTimeRulesSchema>;
type ScreenTimeKind = z.infer<typeof ScreenTimeKindSchema>;
type ScreenTimeDay = z.infer<typeof ScreenTimeDaySchema>;
type ScreenTimeState = z.infer<typeof ScreenTimeStateSchema>;
type ScreenTimeStanding = z.infer<typeof ScreenTimeStandingSchema>;
type ProfileScreenTime = z.infer<typeof ProfileScreenTimeSchema>;
type MoreTime = z.infer<typeof MoreTimeSchema>;

export type {
  MoreTime,
  ProfileScreenTime,
  ScreenTimeDay,
  ScreenTimeKind,
  ScreenTimeRules,
  ScreenTimeStanding,
  ScreenTimeState,
};

export {
  MoreTimeSchema,
  SCREEN_TIME_COUNTS,
  SCREEN_TIME_ENDINGS,
  MoreTimeWithPinSchema,
  ProfileScreenTimeSchema,
  ScreenTimeDaySchema,
  ScreenTimeKindSchema,
  ScreenTimeRulesSchema,
  ScreenTimeStandingSchema,
  ScreenTimeStateSchema,
};
