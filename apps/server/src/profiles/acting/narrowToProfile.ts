import { EVERY_PROFILE_MAY } from "@ValenceContracts/constants/EVERY_PROFILE_MAY";
import { REQUESTING_PERMISSIONS } from "@ValenceContracts/constants/REQUESTING_PERMISSIONS";
import type { GrantedPermission } from "@ValenceContracts/schemas/Permission";
import type { Acting } from "@ValenceServer/profiles/acting/Acting";

/**
 * Works out what the acting profile may do with what its account holds: everything, for the
 * account's owner; for any other profile, only the everyday things every profile may do, not
 * requesting where the owner switched that off, not watch parties where the owner switched those
 * off, not saving copies to watch offline where it has screen-time rules, since nothing could
 * count or stop what plays offline, and neither saving copies nor handing out share links from a
 * child profile; and nothing for a session that has not chosen.
 *
 * @param held - What the account may do.
 * @param acting - Who is acting.
 * @returns What the profile may do.
 */
const narrowToProfile = (
  held: ReadonlySet<GrantedPermission>,
  acting: Pick<Acting, "profile" | "mustChoose">,
): ReadonlySet<GrantedPermission> => {
  if (acting.mustChoose) {
    return new Set();
  }

  if (acting.profile === null || acting.profile.isOwner) {
    return held;
  }

  const {
    mayRequest,
    isScreenTimed = false,
    isKids = false,
    mayJoinParties = true,
  } = acting.profile;

  return new Set(
    [...held].filter(
      (permission) =>
        EVERY_PROFILE_MAY.has(permission) &&
        (mayRequest || !REQUESTING_PERMISSIONS.has(permission)) &&
        !((isScreenTimed || isKids) && permission === "download.media") &&
        (mayJoinParties || permission !== "sharing.party") &&
        !(isKids && permission === "sharing.link"),
    ),
  );
};

export { narrowToProfile };
