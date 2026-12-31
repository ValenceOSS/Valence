import { readFromServer } from "@ValenceClient/query/readFromServer";
import { AgeExceptionListSchema } from "@ValenceContracts/schemas/LibraryAccess";
import { profilesAddress } from "@ValenceClient/profiles/profilesAddress";

/**
 * The single titles a profile is blocked from or allowed past its age limits, whatever those say.
 *
 * @param profileId - The profile.
 * @param accountId - Whose account, where an administrator is looking at somebody else's.
 * @returns Each film, episode or series, with whether it is blocked or allowed.
 */
const fetchProfileTitles = async (profileId: string, accountId?: string) =>
  (
    await readFromServer(
      `${profilesAddress(accountId)}/${encodeURIComponent(profileId)}/titles`,
      AgeExceptionListSchema,
    )
  ).exceptions;

export { fetchProfileTitles };
