import type { ViewerProfile } from "@ValenceContracts/schemas/ViewerProfile";
import type { ProfileChange } from "@ValenceClient/profiles/ProfileChange";

/**
 * Keeps a change to the profile watching, sending its name and colour beside it as the server asks.
 *
 * @param profile - The profile as it is with the change made.
 * @param change - What changed.
 * @returns Whether the server kept it.
 */
const changeWatchingProfile = async (
  profile: Pick<ViewerProfile, "id" | "name" | "colour">,
  change: ProfileChange,
): Promise<boolean> => {
  const response = await fetch(`/api/profiles/${profile.id}`, {
    method: "PATCH",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ ...change, name: profile.name, colour: profile.colour }),
  }).catch(() => null);

  return response !== null && response.ok;
};

export { changeWatchingProfile };
