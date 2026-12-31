import { readRefusal } from "@ValenceClient/admin/readRefusal";
import { ViewerProfileSchema } from "@ValenceContracts/schemas/ViewerProfile";
import type { ProfileColour, ViewerProfile } from "@ValenceContracts/schemas/ViewerProfile";
import { t } from "@ValenceI18n/t";
import { profilesAddress } from "@ValenceClient/profiles/profilesAddress";

/**
 * Adds a profile to an account and answers with the profile the server made, so a caller can go on
 * to change it.
 *
 * @param newcomer - The profile's name and colour, and whose account it goes on.
 * @param newcomer.name - What to call it.
 * @param newcomer.colour - Its colour.
 * @param newcomer.accountId - Whose account, where an administrator is adding to somebody else's.
 * @returns The profile added, or why it was refused in the server's words.
 */
const addProfile = async (newcomer: {
  name: string;
  colour: ProfileColour;
  accountId?: string;
}): Promise<{ added: ViewerProfile } | { refused: string }> => {
  const response = await fetch(profilesAddress(newcomer.accountId), {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ name: newcomer.name, colour: newcomer.colour }),
  }).catch(() => null);

  if (response === null) {
    return { refused: t("common.valenceCouldNotBeReached") };
  }

  const refusal = await readRefusal(response);

  if (refusal !== null) {
    return { refused: refusal.message };
  }

  const added = ViewerProfileSchema.safeParse(await response.json().catch(() => null));

  return added.success
    ? { added: added.data }
    : { refused: t("client.admin.readRefusal.thatCouldNotBeDoneTry") };
};

export { addProfile };
