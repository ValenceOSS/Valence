import { chooseProfile } from '@ValenceClient/profiles/chooseProfile';

/**
 * Checks the account's password before somebody who forgot a profile's PIN chooses a new one, so a
 * wrong password is said at once rather than after the new PIN has been typed twice. A server too
 * old to check the password on its own cannot say, and the password is checked again with the new
 * PIN either way.
 *
 * @param profileId - Whose PIN was forgotten.
 * @param password - The account's password.
 * @returns Nothing where it is right or cannot be told yet, or why it was refused.
 */
const checkThePassword = async (profileId: string, password: string): Promise<string | null> => {
  const answer = await chooseProfile(profileId, { password }, true);

  return answer.kind === 'chosen' || answer.kind === 'needsNewPin' ? null : answer.reason;
};

export { checkThePassword };
