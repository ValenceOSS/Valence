const ANOTHER_VERSION =
  /\b(?:re-?mix(?:es|ed)?|mix(?:es|ed)?|edit(?:s|ed)?|live|acoustic|instrumentals?|karaoke|sped up|slowed|demos?|covers?|versions?)\b/iu;

const THE_SAME_VERSION = /\b(?:(?:\d{4}\s+)?remaster(?:ed)?|album|original)\s+version\b/giu;

/**
 * Whether a note in brackets after a song's title marks another recording of it, such as a remix,
 * a radio edit or a live take, rather than saying something about the same one, such as its year or
 * that it was remastered, as `(2011 Remastered Version)` and `(Album Version)` do.
 *
 * @param note - The note, with or without its brackets.
 * @returns Whether it is another version.
 */
const marksAnotherVersion = (note: string): boolean =>
  ANOTHER_VERSION.test(note.replace(THE_SAME_VERSION, ''));

export { marksAnotherVersion };
