import { t } from "@ValenceI18n/t";
import { translateMessage } from "@ValenceI18n/translateMessage";
import { toListMessage } from "@ValenceI18n/toListMessage";
import type { Narration } from "@ValenceContracts/schemas/MediaRequest";

/**
 * One narration of an audiobook as a person reads it: who reads it, and how long it lasts where
 * that is known.
 *
 * @param narration - The narration.
 * @returns The words.
 */
const describeNarration = (narration: Pick<Narration, "narrators" | "runtimeMinutes">): string => {
  const [first, ...rest] = narration.narrators;
  const narrators = first === undefined ? "" : translateMessage(toListMessage([first, ...rest]));

  return narration.runtimeMinutes === null
    ? t("client.requests.describeNarration.readByNarrators", { narrators })
    : t("client.requests.describeNarration.readByNarratorsLength", {
        narrators,
        hours: Math.floor(narration.runtimeMinutes / 60).toString(),
        minutes: (narration.runtimeMinutes % 60).toString(),
      });
};

export { describeNarration };
