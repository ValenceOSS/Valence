/**
 * The part of a title to search the library for: before any bracket or dash that tags a version, so
 * a library copy titled more or less fully is still found.
 *
 * @param title - The title.
 * @returns The part to search for.
 */
const titleCore = (title: string): string => {
  const core = title.split(/\s+[-–]\s+|\s*[([]/u)[0]?.trim() ?? '';

  return core === '' ? title.trim() : core;
};

export { titleCore };
