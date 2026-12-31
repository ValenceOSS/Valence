import { readFromServer } from "@ValenceClient/query/readFromServer";
import { PreRollChoiceSchema } from "@ValenceContracts/schemas/PreRoll";
import type { PreRollChosen, PreRollMoment } from "@ValenceContracts/schemas/PreRoll";

/**
 * Asks which clips, if any, play around a film or episode. A server that cannot say, such as one
 * older than pre-roll, is taken as having none, so the title is never held up waiting.
 *
 * @param mediaId - The film or episode.
 * @param moment - Whether it is being started, followed on to, or has just finished.
 * @returns The clips to play, in order.
 */
const fetchPreRoll = async (mediaId: string, moment: PreRollMoment): Promise<PreRollChosen[]> => {
  const choice = await readFromServer(
    `/api/media/${mediaId}/pre-roll?at=${moment}`,
    PreRollChoiceSchema,
  ).catch(() => ({ clip: null, clips: [] }));

  return choice.clips ?? (choice.clip === null || moment !== "start" ? [] : [choice.clip]);
};

export { fetchPreRoll };
