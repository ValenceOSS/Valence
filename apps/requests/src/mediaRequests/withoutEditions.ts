const TRAILING_EDITION = /\s*[([][^()[\]]*[)\]]\s*$/;

const TRAILING_REMASTER = /\s+-\s+[^-]*\bremaster(?:ed)?\b[^-]*$/iu;

/**
 * A title without the editions, remasters and years on its end, bracketed as in `The Dark Side of
 * the Moon (50th Anniversary Edition)` or after a dash as in `Song - Remastered 2011`.
 *
 * @param title - The title.
 * @returns It without them.
 */
const withoutEditions = (title: string): string => {
  const shorter = title.replace(TRAILING_EDITION, '').replace(TRAILING_REMASTER, '');

  return shorter === title || shorter === '' ? title : withoutEditions(shorter);
};

export { withoutEditions };
