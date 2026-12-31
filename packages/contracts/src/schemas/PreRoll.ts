import { z } from "zod";
import {
  MOST_PRE_ROLL_CLIPS,
  PreRollOrderSchema,
  PreRollPlaysBeforeSchema,
} from "@ValenceContracts/schemas/PreRollSettings";
import { PreRollRuleSchema } from "@ValenceContracts/schemas/PreRollRule";

const PRE_ROLL_EXTENSIONS = [".mp4", ".m4v", ".mov"] as const;

const PRE_ROLL_MOMENTS = ["start", "between", "after"] as const;

const PreRollMomentSchema = z.enum(PRE_ROLL_MOMENTS);

const PreRollMost = z.number().int().min(1).max(MOST_PRE_ROLL_CLIPS);

const PreRollChangeSchema = z.object({
  isOn: z.boolean(),
  folder: z.string(),
  playsBefore: PreRollPlaysBeforeSchema,
  order: PreRollOrderSchema.optional(),
  most: PreRollMost.optional(),
});

const PreRollClipSchema = z.object({
  id: z.string().regex(/^[0-9a-f]{16}$/u),
  name: z.string().min(1),
  rule: PreRollRuleSchema.nullable().default(null),
});

const PreRollSetupSchema = z.object({
  isOn: z.boolean(),
  folder: z.string(),
  playsBefore: PreRollPlaysBeforeSchema,
  order: PreRollOrderSchema.default("shuffle"),
  most: PreRollMost.default(1),
  clips: z
    .array(PreRollClipSchema)
    .describe("The clips found in the folder, each with its own rule where it has one."),
  isFolderReadable: z
    .boolean()
    .describe("Whether the server could read the folder at all, where one is named."),
});

const PreRollChosenSchema = z.object({
  id: z.string().regex(/^[0-9a-f]{16}$/u),
  address: z.string().min(1),
  isSkippable: z.boolean().default(true),
});

const PreRollChoiceSchema = z.object({
  clip: PreRollChosenSchema.nullable().describe(
    "The first clip to play, or nothing where none should play.",
  ),
  clips: z
    .array(PreRollChosenSchema)
    .optional()
    .describe("Every clip to play, in the order they play."),
});

type PreRollChange = z.infer<typeof PreRollChangeSchema>;

type PreRollMoment = z.infer<typeof PreRollMomentSchema>;

type PreRollChosen = z.infer<typeof PreRollChosenSchema>;

type PreRollClip = z.infer<typeof PreRollClipSchema>;

type PreRollSetup = z.infer<typeof PreRollSetupSchema>;

type PreRollChoice = z.infer<typeof PreRollChoiceSchema>;

export type {
  PreRollChange,
  PreRollChoice,
  PreRollChosen,
  PreRollClip,
  PreRollMoment,
  PreRollSetup,
};

export {
  PRE_ROLL_EXTENSIONS,
  PRE_ROLL_MOMENTS,
  PreRollChangeSchema,
  PreRollChoiceSchema,
  PreRollClipSchema,
  PreRollMomentSchema,
  PreRollSetupSchema,
};
