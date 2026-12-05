const ADULT_AGE = 18;

/**
 * Whether somebody is kept from channels a provider marks as for adults: anybody with an age limit
 * below adulthood on any library, set for their account or their profile. Live TV has no library
 * of its own to set a limit on, so a limit anywhere is read as one here too.
 *
 * @param ceilings - Every age limit set for the account and the profile.
 * @returns Whether they are kept from adult channels.
 */
const isKeptFromAdultChannels = (ceilings: readonly { maximumAge: number }[]): boolean =>
  ceilings.some((ceiling) => ceiling.maximumAge < ADULT_AGE);

export { isKeptFromAdultChannels };
