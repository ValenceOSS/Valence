import { closeTheAudiobook, listenAs } from "@ValenceClient/books/theAudiobookPlayer";
import { forgetTheControlledDevice } from "@ValenceClient/video/controlledDevice";
import { profileLetGo } from "@ValenceClient/profiles/profileLetGo";

const WAITS_AT_MOST_MS = 3000;

/**
 * Lets go of everything this device was doing as the profile watching, while the server still
 * speaks for them: their place in an audiobook is saved as theirs, the party they were in is left,
 * and the television this device was the remote for is forgotten. Done after the server has moved
 * on, each of those would land with whoever is next, so nobody is listening here afterwards until
 * the next profile says so. Places kept while offline are theirs and wait for them to be back. A
 * server slow to answer holds things up for a few seconds at most, since somebody signing out has
 * walked away whether or not their place was kept.
 *
 * Somebody leaving for another server may be signed in there by the time their place is saved, and
 * whoever is listening by then is the new server's, so it is only left as nobody while it is still
 * wanted.
 *
 * @param waitsAtMostMs - How long to wait for their place to be saved.
 * @param isStillWanted - Whether to go on, asked once their place is saved or the wait is over.
 * @returns Once their place is saved, could not be, or took too long.
 */
const letGoOfTheProfile = async (
  waitsAtMostMs = WAITS_AT_MOST_MS,
  isStillWanted: () => boolean = () => true,
): Promise<void> => {
  forgetTheControlledDevice();
  profileLetGo.tell();

  let timer: ReturnType<typeof setTimeout> | undefined;

  await Promise.race([
    closeTheAudiobook(),
    new Promise<void>((resolve) => {
      timer = setTimeout(resolve, waitsAtMostMs);
    }),
  ]);
  clearTimeout(timer);

  if (isStillWanted()) {
    listenAs(null);
  }
};

export { letGoOfTheProfile };
