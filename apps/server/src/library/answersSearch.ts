import { like, or } from "drizzle-orm";
import type { Column, SQL } from "drizzle-orm";
import { searchFormsOf } from "@ValenceCore/functions/searchFormsOf";
import { copyHoldsEveryWord } from "@ValenceServer/library/copyHoldsEveryWord";
import { containsInsensitively } from "@ValenceDatabase/containsInsensitively";
import { likeLiterally } from "@ValenceDatabase/likeLiterally";

type Searched = {
  copies: readonly (Column | SQL)[];
  shown: readonly (Column | SQL)[];
};

/**
 * The condition that some text holds what was typed, whatever the case, accents or punctuation of
 * either, so "mr example" finds "Mr. Éxample", or holds every word of it in another order. It reads
 * the copies of the text the database keeps
 * for searching. Typing nothing but punctuation looks for exactly that in the text itself.
 *
 * @param search - What was typed.
 * @param searched - The copies kept for searching, and the text they are copies of.
 * @returns The condition.
 */
const answersSearch = (search: string, { copies, shown }: Searched): SQL | undefined => {
  const typed = searchFormsOf(search);

  return typed.joined === ""
    ? or(...shown.map((text) => containsInsensitively(text, `%${likeLiterally(search.trim())}%`)))
    : or(
        ...copies.flatMap((copy) => [
          ...[...new Set([typed.parted, typed.joined])].map((form) =>
            like(copy, `%${likeLiterally(form)}%`),
          ),
          copyHoldsEveryWord(copy, search),
        ]),
      );
};

export { answersSearch };
