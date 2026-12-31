import { and, sql } from "drizzle-orm";
import type { Column, SQL } from "drizzle-orm";
import { searchFormsOf } from "@ValenceCore/functions/searchFormsOf";
import { copyHoldsWords } from "@ValenceServer/library/copyHoldsWords";

/**
 * The condition that a name holds every word typed, in any order, as `holdsEveryWord` tells it, read
 * from the copy the database keeps of the name for searching.
 *
 * @param copy - The copy.
 * @param search - What was typed.
 * @returns The condition, which nothing meets where fewer than two words were typed.
 */
const copyHoldsEveryWord = (copy: Column | SQL, search: string): SQL | undefined => {
  const words = searchFormsOf(search).parted.split(" ");

  return words.length < 2
    ? sql`false`
    : and(
        ...words.map((word, at) =>
          copyHoldsWords(copy, word, at === words.length - 1 ? "started" : "whole"),
        ),
      );
};

export { copyHoldsEveryWord };
