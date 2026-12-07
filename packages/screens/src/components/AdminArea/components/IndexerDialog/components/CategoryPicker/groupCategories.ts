import type { IndexerCategory } from '@ValenceContracts/schemas/Indexer';

/**
 * Groups an indexer's categories by what their names say they are part of — "Movies/DVD" and
 * "Movies/HD" under Movies, beside Movies itself — in the order the indexer lists them, so a long
 * list of a site's own categories reads as a handful of groups. Each category keeps its full name,
 * and is shown inside its group by the part after the group's.
 *
 * @param categories - The indexer's categories.
 * @returns The groups, each named, with its categories and what to show each as inside it.
 */
const groupCategories = (
  categories: readonly IndexerCategory[],
): { name: string; categories: { category: IndexerCategory; shown: string }[] }[] => {
  const groups = new Map<string, { category: IndexerCategory; shown: string }[]>();

  for (const category of categories) {
    const at = category.name.indexOf('/');
    const name = (at === -1 ? category.name : category.name.slice(0, at)).trim();
    const shown = at === -1 ? category.name : category.name.slice(at + 1).trim();
    const group = groups.get(name) ?? [];

    group.push({ category, shown: shown === '' ? category.name : shown });
    groups.set(name, group);
  }

  return [...groups].map(([name, members]) => ({ name, categories: members }));
};

export { groupCategories };
