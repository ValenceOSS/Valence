const ANOTHER_VERSION =
  /\b(?:remix|mix|edit|live|acoustic|instrumental|karaoke|sped up|slowed|demo|cover|version)\b/iu;

/**
 * Whether a note in brackets after a song's title marks another recording of it, such as a remix,
 * a radio edit or a live take, rather than saying something about the same one, such as its year or
 * that it was remastered.
 *
 * @param note - The note, with or without its brackets.
 * @returns Whether it is another version.
 */
const marksAnotherVersion = (note: string): boolean => ANOTHER_VERSION.test(note);

export { marksAnotherVersion };
