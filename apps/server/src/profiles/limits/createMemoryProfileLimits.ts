import type { AgeExceptionEntry, AgeSubject } from "@ValenceServer/library/LibraryService";
import type { ProfileCeiling, ProfileLimits } from "@ValenceServer/profiles/limits/ProfileLimits";

type KnownTitle = { id: string; title: string };

type KnownTitles = { items?: KnownTitle[]; series?: KnownTitle[] };

type HeldException = AgeSubject & { effect: "allow" | "deny" };

/**
 * What an account's owner has narrowed each profile to, held in memory for tests and for a server
 * running without a database.
 *
 * @param titles - The films, episodes and series a single title may be allowed or denied of.
 * @returns The limits.
 */
const createMemoryProfileLimits = (titles: KnownTitles = {}): ProfileLimits => {
  const refused = new Map<string, Set<string>>();
  const ceilings = new Map<string, Map<string, ProfileCeiling>>();
  const exceptions = new Map<string, Map<string, HeldException>>();

  const refusedOf = (profileId: string): Set<string> => {
    const held = refused.get(profileId) ?? new Set<string>();

    refused.set(profileId, held);

    return held;
  };

  const ceilingsOf = (profileId: string): Map<string, ProfileCeiling> => {
    const held = ceilings.get(profileId) ?? new Map<string, ProfileCeiling>();

    ceilings.set(profileId, held);

    return held;
  };

  const exceptionsOf = (profileId: string): Map<string, HeldException> => {
    const held = exceptions.get(profileId) ?? new Map<string, HeldException>();

    exceptions.set(profileId, held);

    return held;
  };

  const titleOf = (subject: AgeSubject): string | undefined =>
    ((subject.kind === "item" ? titles.items : titles.series) ?? []).find(
      (one) => one.id === subject.subjectId,
    )?.title;

  const keyOf = (subject: AgeSubject): string => `${subject.kind}:${subject.subjectId}`;

  return {
    refusedLibraries: (profileId) => Promise.resolve([...refusedOf(profileId)]),
    ceilingsFor: (profileId) => Promise.resolve([...ceilingsOf(profileId).values()]),
    refuseLibrary: (profileId, libraryId) => {
      refusedOf(profileId).add(libraryId);

      return Promise.resolve();
    },
    allowLibrary: (profileId, libraryId) => {
      refusedOf(profileId).delete(libraryId);

      return Promise.resolve();
    },
    setCeiling: (profileId, ceiling) => {
      ceilingsOf(profileId).set(ceiling.libraryId, ceiling);

      return Promise.resolve();
    },
    clearCeiling: (profileId, libraryId) => {
      ceilingsOf(profileId).delete(libraryId);

      return Promise.resolve();
    },
    titleExceptionsFor: (profileId) =>
      Promise.resolve(
        [...exceptionsOf(profileId).values()].reverse().flatMap((one): AgeExceptionEntry[] => {
          const title = titleOf(one);

          return title === undefined
            ? []
            : [
                {
                  kind: one.kind,
                  subjectId: one.subjectId,
                  title,
                  effect: one.effect,
                  artworkMediaId: one.kind === "item" ? one.subjectId : null,
                },
              ];
        }),
      ),
    setTitleException: (profileId, subject, effect) => {
      if (titleOf(subject) === undefined) {
        return Promise.resolve(false);
      }

      const held = exceptionsOf(profileId);

      held.delete(keyOf(subject));
      held.set(keyOf(subject), { kind: subject.kind, subjectId: subject.subjectId, effect });

      return Promise.resolve(true);
    },
    clearTitleException: (profileId, subject) =>
      Promise.resolve(exceptionsOf(profileId).delete(keyOf(subject))),
  };
};

export { createMemoryProfileLimits };
