import { canOpenPerson } from '@ValenceContracts/schemas/Person';
import type { CastMember } from '@ValenceContracts/schemas/Library';

const ONLY_A_VOICE = /\(voice\)/iu;

const MOST_LOOKED_FOR = 60;

/**
 * The people of a cast whose faces can be looked for: each once, with a photo, and seen in the title
 * rather than only heard, so an animated film is not looked through for actors who are not in it.
 *
 * @param cast - The cast, those credited first at the front.
 * @returns Each person's catalogue id and where their photo is.
 */
const facesWorthLookingFor = (
  cast: readonly CastMember[],
): { personId: number; photoUrl: string }[] => {
  const people = new Map<number, string>();

  for (const { personId, imageUrl, role } of cast) {
    if (
      canOpenPerson(personId) &&
      imageUrl !== null &&
      !ONLY_A_VOICE.test(role) &&
      !people.has(personId)
    ) {
      people.set(personId, imageUrl);
    }
  }

  return [...people]
    .slice(0, MOST_LOOKED_FOR)
    .map(([personId, photoUrl]) => ({ personId, photoUrl }));
};

export { facesWorthLookingFor };
