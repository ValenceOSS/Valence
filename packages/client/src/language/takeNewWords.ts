import { addWords } from "@ValenceI18n/addWords";
import { NewWordsSchema } from "@ValenceClient/language/NewWordsSchema";
import { tellOfNewWords } from "@ValenceClient/language/tellOfNewWords";

/**
 * Takes a strings file edited while developing, so the open page changes its words without
 * reloading. Anything that is not a language's words is ignored.
 *
 * @param sent - What the dev server sent.
 */
const takeNewWords = (sent: Parameters<typeof NewWordsSchema.safeParse>[0]): void => {
  const update = NewWordsSchema.safeParse(sent);

  if (!update.success) {
    return;
  }

  addWords(update.data.language, update.data.words);
  tellOfNewWords();
};

export { takeNewWords };
