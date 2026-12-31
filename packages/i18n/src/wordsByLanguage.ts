import { basename, dirname, join } from "node:path";
import { LANGUAGES } from "@ValenceI18n/LANGUAGES";
import { LOCALES } from "@ValenceI18n/LOCALES";
import { readWords } from "@ValenceI18n/readWords";
import type { Words } from "@ValenceI18n/Words";

const LOADERS_ID = "virtual:valence-words";

const ONE_LANGUAGE = `${LOADERS_ID}/`;

const RESOLVED = "\0valence-words";

const NEW_WORDS_EVENT = "valence:words";

/**
 * Writes the module that loads a language's words on demand, one chunk per language.
 *
 * @returns The module's code.
 */
const loadersModule = (): string =>
  [
    "const LOADERS = {",
    ...LANGUAGES.filter((language) => language !== "en").map(
      (language) => `  '${language}': () => import('${ONE_LANGUAGE}${language}'),`,
    ),
    "};",
    "",
    "export const loadWords = async (language) => {",
    "  const load = LOADERS[language];",
    "",
    "  return load === undefined ? {} : (await load()).default;",
    "};",
    "",
  ].join("\n");

/**
 * Writes the module that holds one language's words.
 *
 * @param language - The language.
 * @returns The module's code.
 */
const wordsModule = (language: string): string =>
  `export default JSON.parse(${JSON.stringify(JSON.stringify(readWords(join(LOCALES, `${language}.json`))))});\n`;

/**
 * A build plugin that lets a web app speak any of Valence's languages: `virtual:valence-words`
 * loads a language's words on demand. While developing, an edit to a strings file is sent to the
 * open page as new words over the dev server's socket, so the page changes its words in place
 * rather than reloading.
 *
 * @returns The Vite plugin.
 */
const wordsByLanguage = () => ({
  name: "valence-words-by-language",
  resolveId: (id: string) =>
    id === LOADERS_ID
      ? RESOLVED
      : id.startsWith(ONE_LANGUAGE)
        ? `${RESOLVED}/${id.slice(ONE_LANGUAGE.length)}`
        : null,
  load: (id: string) =>
    id === RESOLVED
      ? loadersModule()
      : id.startsWith(`${RESOLVED}/`)
        ? wordsModule(id.slice(RESOLVED.length + 1))
        : null,
  hotUpdate<Module>(
    this: {
      environment: {
        name: string;
        moduleGraph: { invalidateModule: (module: Module) => void };
        hot: {
          send: (payload: {
            type: "custom";
            event: string;
            data: { language: string; words: Words };
          }) => void;
        };
      };
    },
    { file, modules }: { file: string; modules: readonly Module[] },
  ): Module[] | undefined {
    const language = basename(file, ".json");

    if (dirname(file) !== LOCALES || !LANGUAGES.some((one) => one === language)) {
      return undefined;
    }

    if (this.environment.name === "client") {
      modules.forEach((module) => {
        this.environment.moduleGraph.invalidateModule(module);
      });
      this.environment.hot.send({
        type: "custom",
        event: NEW_WORDS_EVENT,
        data: { language, words: readWords(file) },
      });
    }

    return [];
  },
});

export { wordsByLanguage };
