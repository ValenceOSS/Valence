/**
 * Lays an account's profiles out around its owner: the owner in the middle, then each of the rest
 * in turn on alternate sides, the first to the right, the next to the left, and so on outwards.
 *
 * @param profiles - The profiles on the account, in the order the server gives them.
 * @returns The profiles in the order they sit along the row, and where the owner is among them.
 */
const arrangeAroundTheOwner = <Profile extends { isOwner: boolean }>(
  profiles: readonly Profile[],
): { arranged: Profile[]; ownerAt: number } => {
  const owner = profiles.find((profile) => profile.isOwner);

  if (owner === undefined) {
    return { arranged: [...profiles], ownerAt: 0 };
  }

  const rest = profiles.filter((profile) => profile !== owner);
  const right = rest.filter((_, at) => at % 2 === 0);
  const left = rest.filter((_, at) => at % 2 === 1).reverse();

  return { arranged: [...left, owner, ...right], ownerAt: left.length };
};

export { arrangeAroundTheOwner };
