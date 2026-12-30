import { z } from "zod";
import { t } from "@ValenceI18n/t";

const NameEntryFormSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, { error: t("common.enterAName") }),
});

export { NameEntryFormSchema };
