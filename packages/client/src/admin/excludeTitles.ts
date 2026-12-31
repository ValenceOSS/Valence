import { changeOnServer } from "@ValenceClient/query/changeOnServer";
import { TitleExclusionOutcomeSchema } from "@ValenceContracts/schemas/TitleList";
import type { TitleExclusionOutcome } from "@ValenceContracts/schemas/TitleList";
import { t } from "@ValenceI18n/t";

/**
 * Excludes files, so no job reads them, nothing plays them and only the admin's Media shows them.
 *
 * @param mediaIds - The files.
 * @returns How many changed.
 * @throws With the server's words where it would not make the change.
 */
const excludeTitles = async (mediaIds: readonly string[]): Promise<TitleExclusionOutcome> =>
  TitleExclusionOutcomeSchema.parse(
    await changeOnServer(
      "/api/admin/titles/exclude",
      { method: "POST", json: { mediaIds: [...mediaIds] } },
      t("common.thatCouldNotBeSaved"),
    ),
  );

export { excludeTitles };
