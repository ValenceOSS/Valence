import { PreRollSetupSchema } from "@ValenceContracts/schemas/PreRoll";
import type { PreRollSetup } from "@ValenceContracts/schemas/PreRoll";
import type { PreRollRule } from "@ValenceContracts/schemas/PreRollRule";

/**
 * Changes when one clip plays, before which titles and for whom.
 *
 * @param clipId - The clip.
 * @param rule - Its rule, whole.
 * @returns The setup as saved, or nothing where the server would not take it.
 */
const savePreRollRule = async (clipId: string, rule: PreRollRule): Promise<PreRollSetup | null> => {
  const response = await fetch(`/api/admin/pre-roll/clips/${clipId}`, {
    method: "PUT",
    credentials: "same-origin",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(rule),
  }).catch(() => null);

  if (response === null || !response.ok) {
    return null;
  }

  return PreRollSetupSchema.parse(await response.json());
};

export { savePreRollRule };
