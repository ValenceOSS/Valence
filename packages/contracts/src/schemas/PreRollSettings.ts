import { z } from "zod";
import { PreRollRuleSchema } from "@ValenceContracts/schemas/PreRollRule";

const PRE_ROLL_PLAYS_BEFORE = ["films", "episodes", "both"] as const;

const PreRollPlaysBeforeSchema = z.enum(PRE_ROLL_PLAYS_BEFORE);

const PRE_ROLL_ORDERS = ["shuffle", "inOrder"] as const;

const PreRollOrderSchema = z.enum(PRE_ROLL_ORDERS);

const MOST_PRE_ROLL_CLIPS = 10;

const PreRollSettingsSchema = z.object({
  isOn: z.boolean().default(false),
  folder: z.string().default(""),
  playsBefore: PreRollPlaysBeforeSchema.default("films"),
  order: PreRollOrderSchema.default("shuffle"),
  most: z.number().int().min(1).max(MOST_PRE_ROLL_CLIPS).default(1),
  rules: z.record(z.string(), PreRollRuleSchema).default({}),
});

const PRE_ROLL_DEFAULTS = PreRollSettingsSchema.parse({});

type PreRollSettings = z.infer<typeof PreRollSettingsSchema>;

type PreRollPlaysBefore = z.infer<typeof PreRollPlaysBeforeSchema>;

type PreRollOrder = z.infer<typeof PreRollOrderSchema>;

export type { PreRollOrder, PreRollPlaysBefore, PreRollSettings };

export {
  MOST_PRE_ROLL_CLIPS,
  PRE_ROLL_DEFAULTS,
  PRE_ROLL_ORDERS,
  PreRollOrderSchema,
  PRE_ROLL_PLAYS_BEFORE,
  PreRollPlaysBeforeSchema,
  PreRollSettingsSchema,
};
