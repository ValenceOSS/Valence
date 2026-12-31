import { z } from "zod";
import { LibraryKindSchema } from "@ValenceContracts/schemas/Library";
import { CUSTOM_PRESET } from "@ValenceScreens/components/AddLibraryDialog/CUSTOM_PRESET";
import { t } from "@ValenceI18n/t";

const AddLibraryFormSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(1, {
        error: t("screens.addLibraryDialog.validateAddLibraryForm.enterANameForThisLibrary"),
      }),
    preset: z.string(),
    customKind: LibraryKindSchema,
    flavour: z.string().trim(),
    path: z
      .string()
      .trim()
      .min(1, {
        error: t("screens.addLibraryDialog.validateAddLibraryForm.enterThePathToThisLibrary"),
      }),
  })
  .refine((form) => form.preset !== CUSTOM_PRESET || form.flavour !== "", {
    error: t("screens.addLibraryDialog.validateAddLibraryForm.sayWhatKindOfLibraryThis"),
    path: ["flavour"],
  });

export { AddLibraryFormSchema };
