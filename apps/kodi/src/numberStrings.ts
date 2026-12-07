import { FIRST_STRING_NUMBER } from '@ValenceKodi/FIRST_STRING_NUMBER';

/**
 * Numbers the strings the add-on uses, since Kodi looks an add-on's strings up by number, from where
 * Kodi starts an add-on's own.
 *
 * @param handlers - The handlers the add-on uses.
 * @returns Each handler with its number, in the order of the handlers.
 */
const numberStrings = (handlers: Iterable<string>): Map<string, number> =>
  new Map(
    [...new Set(handlers)].toSorted().map((handler, at) => [handler, FIRST_STRING_NUMBER + at]),
  );

export { numberStrings };
