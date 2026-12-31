import { z } from "zod";
import { LANGUAGES } from "@ValenceI18n/LANGUAGES";
import { WordsSchema } from "@ValenceI18n/WordsSchema";

const NewWordsSchema = z.object({ language: z.enum(LANGUAGES), words: WordsSchema });

export { NewWordsSchema };
