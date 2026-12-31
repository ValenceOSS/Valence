import { z } from "zod";

const PRE_ROLL_POINTS = [
  "beforeFilms",
  "beforeFirstEpisode",
  "betweenEpisodes",
  "afterCredits",
] as const;

const PRE_ROLL_KIDS = ["any", "never", "only"] as const;

const PreRollPointSchema = z.enum(PRE_ROLL_POINTS);

const PreRollKidsSchema = z.enum(PRE_ROLL_KIDS);

const Chosen = z.array(z.string().min(1).max(200)).max(2000).default([]);

const PreRollRuleSchema = z.object({
  name: z.string().trim().max(120).default(""),
  isOn: z.boolean().default(true),
  points: z.array(PreRollPointSchema).default([]),
  position: z.number().int().min(0).max(999).default(0),
  libraryIds: Chosen,
  genres: Chosen,
  collectionIds: Chosen,
  mediaItemIds: Chosen,
  seriesIds: Chosen,
  months: z.array(z.number().int().min(1).max(12)).default([]),
  accountIds: Chosen,
  profileIds: Chosen,
  kids: PreRollKidsSchema.default("any"),
  unskippableAccountIds: Chosen,
  unskippableProfileIds: Chosen,
});

type PreRollPoint = z.infer<typeof PreRollPointSchema>;

type PreRollKids = z.infer<typeof PreRollKidsSchema>;

type PreRollRule = z.infer<typeof PreRollRuleSchema>;

export type { PreRollKids, PreRollPoint, PreRollRule };

export { PRE_ROLL_KIDS, PRE_ROLL_POINTS, PreRollKidsSchema, PreRollPointSchema, PreRollRuleSchema };
