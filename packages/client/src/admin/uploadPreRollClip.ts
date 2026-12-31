import { PreRollSetupSchema } from "@ValenceContracts/schemas/PreRoll";
import { readJson } from "@ValenceCore/functions/readJson";
import { saidInRefusal } from "@ValenceClient/query/saidInRefusal";
import type { PreRollSetup } from "@ValenceContracts/schemas/PreRoll";

/**
 * Sends a clip from this device into the pre-roll folder.
 *
 * @param file - The clip.
 * @returns The setup with the clip in it, or what the server said against it.
 */
const uploadPreRollClip = async (
  file: File,
): Promise<{ setup: PreRollSetup } | { problem: string | null }> => {
  const response = await fetch(`/api/admin/pre-roll/clips?name=${encodeURIComponent(file.name)}`, {
    method: "POST",
    credentials: "same-origin",
    headers: { "content-type": "application/octet-stream" },
    body: file,
  }).catch(() => null);

  if (response === null || !response.ok) {
    return {
      problem:
        response === null ? null : saidInRefusal(readJson(await response.text()) ?? undefined),
    };
  }

  return { setup: PreRollSetupSchema.parse(await response.json()) };
};

export { uploadPreRollClip };
