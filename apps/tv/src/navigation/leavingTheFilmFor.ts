import type { Place } from "@ValenceTv/navigation/Place";

/**
 * Opens a page from the film playing, over it, so going back returns to the film where it was left
 * rather than where it was started from. Coming back does not join the party it was watched in
 * again, which was left on the way out.
 *
 * @param opened - What is open, the film last.
 * @param place - The page to open.
 * @param atSeconds - Where the film had got to.
 * @returns What is open now.
 */
const leavingTheFilmFor = (
  opened: readonly Place[],
  place: Place,
  atSeconds: number,
): readonly Place[] => {
  const film = opened.at(-1);

  if (film?.kind !== "play") {
    return [...opened, place];
  }

  const { invitedTo: _party, startedFrom: _device, ...rest } = film;

  return [...opened.slice(0, -1), { ...rest, startSeconds: Math.floor(atSeconds) }, place];
};

export { leavingTheFilmFor };
