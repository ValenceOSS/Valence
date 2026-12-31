import { join } from "node:path";
import { keysNamedIn } from "@ValenceI18n/keysNamedIn";
import { LOCALES } from "@ValenceI18n/LOCALES";
import { readWords } from "@ValenceI18n/readWords";

const PLACEHOLDER = "__VALENCE_STRINGS_USED__";

const LEFT_IN = new RegExp(`(["'\`])${PLACEHOLDER}\\1`, "gu");

const ENGLISH_FILE = "/packages/i18n/src/locales/en.json";

/**
 * Makes a Vite build carry only the English strings its code names, rather than every string in
 * the product, for a site such as the docs or the landing that draws a handful of them. A key it
 * leaves out is answered by i18next with the key itself.
 *
 * @returns The Vite plugin.
 */
const onlyUsedStrings = () => {
  const english = readWords(join(LOCALES, "en.json"));
  const keys = Object.keys(english);
  const used = new Set<string>();
  let isTrimming = false;
  let filled = 0;

  return {
    name: "valence-only-used-strings",
    apply: "build" as const,
    enforce: "pre" as const,
    transform: (code: string, id: string): { code: string; map: null } | null => {
      if (id.split("?")[0]?.endsWith(ENGLISH_FILE) === true) {
        isTrimming = true;

        return { code: JSON.stringify(PLACEHOLDER), map: null };
      }

      if (!id.includes("/node_modules/")) {
        for (const key of keysNamedIn(code, keys)) {
          used.add(key);
        }
      }

      return null;
    },
    renderChunk: (code: string): { code: string; map: null } | null => {
      if (!LEFT_IN.test(code)) {
        return null;
      }

      const kept = JSON.stringify(
        JSON.stringify(
          Object.fromEntries(Object.entries(english).filter(([key]) => used.has(key))),
        ),
      );

      filled += 1;
      LEFT_IN.lastIndex = 0;

      return { code: code.replace(LEFT_IN, () => `JSON.parse(${kept})`), map: null };
    },
    generateBundle: (): void => {
      if (isTrimming && filled === 0) {
        throw new Error(
          "The English strings were trimmed, but the bundle holds no placeholder to fill.",
        );
      }
    },
  };
};

export { onlyUsedStrings };
