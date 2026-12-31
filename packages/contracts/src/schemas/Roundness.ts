import { BrandSchema, NO_BRAND } from "@ValenceContracts/schemas/Brand";
import { z } from "zod";
import { t } from "@ValenceI18n/t";

const ROUNDNESS_LEVELS = ["sharp", "soft", "default", "round"] as const;

const RoundnessSchema = z.enum(ROUNDNESS_LEVELS);

type Roundness = z.infer<typeof RoundnessSchema>;

const ROUNDNESS_SCALES: Readonly<Record<Roundness, number>> = {
  sharp: 0,
  soft: 1,
  default: 1.6,
  round: 2.2,
};

const ROUNDNESS_LABELS: Readonly<Record<Roundness, string>> = {
  sharp: t("contracts.schemas.roundness.sharp"),
  soft: t("contracts.schemas.roundness.soft"),
  default: t("common.default"),
  round: t("contracts.schemas.roundness.round"),
};

const AppearanceSchema = z.object({
  roundness: RoundnessSchema.default("default"),
  brand: BrandSchema.default(NO_BRAND),
});

type Appearance = z.infer<typeof AppearanceSchema>;

export type { Appearance, Roundness };

export { AppearanceSchema, ROUNDNESS_LABELS, ROUNDNESS_LEVELS, ROUNDNESS_SCALES, RoundnessSchema };
