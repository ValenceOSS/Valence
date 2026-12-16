/**
 * What an account is called: its owner profile's name, or, before it has any profile, the name it
 * chose for itself, or its own.
 *
 * @param account - The account's own name, what it chose to be called, and its profiles.
 * @param account.name - The account's name, for an account with no profile yet.
 * @param account.household - The name the account chose for itself, if any.
 * @param account.profiles - Its profiles' names, and which is the owner.
 * @returns The name to show.
 */
const householdNameOf = (account: {
  name: string;
  household: string | null;
  profiles: readonly { name: string; isOwner: boolean }[];
}): string => {
  const owner = account.profiles.find((profile) => profile.isOwner) ?? account.profiles[0];

  if (owner !== undefined) {
    return owner.name;
  }

  const chosen = account.household?.trim() ?? '';

  return chosen === '' ? account.name : chosen;
};

export { householdNameOf };
