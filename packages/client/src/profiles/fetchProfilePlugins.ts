import { readFromServer } from "@ValenceClient/query/readFromServer";
import { ProfilePluginsSchema } from "@ValenceContracts/schemas/ProfilePlugins";
import { profilesAddress } from "@ValenceClient/profiles/profilesAddress";

/**
 * The plugins that say they are suitable for children, and which of them a child may use.
 *
 * @param profileId - The child's profile.
 * @param accountId - Whose account, where an administrator is looking at somebody else's.
 * @returns Each plugin, with whether the child may use it.
 */
const fetchProfilePlugins = async (profileId: string, accountId?: string) =>
  (
    await readFromServer(
      `${profilesAddress(accountId)}/${encodeURIComponent(profileId)}/plugins`,
      ProfilePluginsSchema,
    )
  ).plugins;

export { fetchProfilePlugins };
