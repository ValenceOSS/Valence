import { STARTER_PROFILES } from '@ValenceRequests/profiles/STARTER_PROFILES';
import type { ProfileService } from '@ValenceRequests/profiles/createProfileService';

type SeedStarterProfilesOptions = {
  profiles: Pick<ProfileService, 'list' | 'add'>;
  seeded: () => Promise<string[]>;
  remember: (names: readonly string[]) => Promise<void>;
};

/**
 * Gives a server the quality profiles it should have had to begin with.
 *
 * Requesting is unusable without one: a search has nothing to judge what it finds against, so the
 * first thing every operator had to do was write out the same handful by hand.
 *
 * Which have been seeded is recorded by name rather than as one flag for the lot, so a starter
 * profile added to a later version reaches servers that were set up before it existed — which is
 * the only reason the music ones reach anybody who installed Valence before they were written. A
 * name is recorded whether or not it was added, so a profile an operator deletes stays deleted and
 * one whose name they had already taken is left alone.
 *
 * A starter marked as the fallback for its kind takes the mark only where no profile of that kind
 * holds it yet, so a starter reaching a server later never moves the operator's choice. Music has
 * one profile, so a music starter is left out where the server already has a music profile.
 *
 * @param profiles - The profiles, to read and to add to.
 * @param seeded - The names seeded on this server before now.
 * @param remember - Records the names that have now been seen.
 * @returns The names of the profiles added.
 */
const seedStarterProfiles = async ({
  profiles,
  seeded,
  remember,
}: SeedStarterProfilesOptions): Promise<string[]> => {
  const already = new Set(await seeded());
  const wanted = STARTER_PROFILES.filter((draft) => !already.has(draft.name));

  if (wanted.length === 0) {
    return [];
  }

  const existing = await profiles.list();
  const taken = new Set(existing.map((profile) => profile.name));
  const marked = new Set(
    existing.filter((profile) => profile.isFallback).map((profile) => profile.kind),
  );
  const added: string[] = [];
  let hasMusic = existing.some((profile) => profile.kind === 'music');

  for (const draft of wanted) {
    if (!taken.has(draft.name) && (draft.kind !== 'music' || !hasMusic)) {
      const isFallback = draft.isFallback === true && !marked.has(draft.kind);

      await profiles.add({ ...draft, isFallback });
      added.push(draft.name);
      hasMusic ||= draft.kind === 'music';

      if (isFallback) {
        marked.add(draft.kind);
      }
    }
  }

  await remember([...already, ...wanted.map((draft) => draft.name)]);

  return added;
};

export { seedStarterProfiles };
