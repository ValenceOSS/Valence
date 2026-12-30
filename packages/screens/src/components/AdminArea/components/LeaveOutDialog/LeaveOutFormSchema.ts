import { z } from "zod";
import { MOST_NOTE_CHARACTERS } from "@ValenceContracts/schemas/LeftOut";
import { t } from "@ValenceI18n/t";

const LeaveOutFormSchema = z.object({
  note: z
    .string()
    .trim()
    .max(MOST_NOTE_CHARACTERS, { error: t("screens.banDialog.keepItShorter") })
    .transform((note) => (note === "" ? null : note)),
});

export { LeaveOutFormSchema };
