import { changeOnServer } from "@ValenceClient/query/changeOnServer";
import { TitleExclusionOutcomeSchema } from "@ValenceContracts/schemas/TitleList";
import type { TitleExclusionOutcome } from "@ValenceContracts/schemas/TitleList";
import { t } from "@ValenceI18n/t";

/**
 * Includes excluded files again, for viewers and jobs alike.
 *
 * @param mediaIds - The files.
 * @returns How many changed.
 * @throws With the server's words where it would not make the change.
 */
const includeTitles = async (mediaIds: readonly string[]): Promise<TitleExclusionOutcome> =>
  TitleExclusionOutcomeSchema.parse(
    await changeOnServer(
      "/api/admin/titles/include",
      { method: "POST", json: { mediaIds: [...mediaIds] } },
      t("common.thatCouldNotBeSaved"),
    ),
  );

export { includeTitles };
