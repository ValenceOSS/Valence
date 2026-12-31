import { existsSync, readFileSync } from "node:fs";
import type { Words } from "@ValenceI18n/Words";
import { WordsSchema } from "@ValenceI18n/WordsSchema";

/**
 * Reads one file of words, or nothing for a language that has none yet.
 *
 * @param path - Where the file is.
 * @returns The words by key.
 */
const readWords = (path: string): Words =>
  existsSync(path) ? WordsSchema.parse(JSON.parse(readFileSync(path, "utf8"))) : {};

export { readWords };
