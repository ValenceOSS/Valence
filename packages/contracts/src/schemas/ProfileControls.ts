import { z } from "zod";
import { t } from "@ValenceI18n/t";

const ProfileControlsSchema = z.object({
  isKids: z.boolean(),
  mayRequest: z.boolean(),
  hidesExplicitMusic: z.boolean(),
  mayJoinParties: z.boolean(),
  mayChangeSettings: z.boolean(),
});

const ProfileControlsChangeSchema = ProfileControlsSchema.partial().refine(
  (change) => Object.values(change).some((value) => value !== undefined),
  { message: t("contracts.schemas.profileControls.changeAtLeastOneControl") },
);

type ProfileControls = z.infer<typeof ProfileControlsSchema>;

type ProfileControlsChange = z.infer<typeof ProfileControlsChangeSchema>;

export type { ProfileControls, ProfileControlsChange };

export { ProfileControlsChangeSchema, ProfileControlsSchema };
