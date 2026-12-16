/**
 * Which page of the account card a page goes back to: a profile's screen time and its blocked or
 * allowed titles go back to its parental controls, its other pages go back to the profile, a profile goes back to the list of them, and every other page goes
 * back to the account.
 *
 * @param panel - The page showing.
 * @returns The page to go back to, or null for the account itself.
 */
const parentPanelOf = (panel: string): string | null => {
  const [kind, profileId, part] = panel.split(':');

  if (kind !== 'profile' || profileId === undefined) {
    return null;
  }

  return part === undefined
    ? 'profiles'
    : part === 'blocked' || part === 'allowed' || part === 'screenTime'
      ? `profile:${profileId}:controls`
      : `profile:${profileId}`;
};

export { parentPanelOf };
