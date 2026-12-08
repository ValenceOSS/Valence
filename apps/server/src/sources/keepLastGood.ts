import { troubleWatch } from '@ValenceServer/sources/troubleWatch';

/**
 * Asks a site, and where it is failing answers with what it last said without trouble, so one site
 * having a bad moment leaves its part of a page as it was rather than empty. A site that has never
 * answered well is said to be failing, as it would be without this.
 *
 * @param held - The last good answers, by what was asked.
 * @param key - What is being asked.
 * @param read - Asks the site.
 * @returns The site's answer, or its last good one where it is failing and has one.
 */
const keepLastGood = async <Answer>(
  held: Map<string, Answer>,
  key: string,
  read: () => Promise<Answer>,
): Promise<Answer> => {
  const { value, trouble } = await troubleWatch.contain(read);

  if (trouble === null) {
    held.set(key, value);

    return value;
  }

  const last = held.get(key);

  if (last !== undefined) {
    return last;
  }

  troubleWatch.report(trouble);

  return value;
};

export { keepLastGood };
