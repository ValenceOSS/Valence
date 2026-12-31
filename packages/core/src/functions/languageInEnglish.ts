/**
 * What a language is called in English, for reading titles that name it that way.
 *
 * @param code - The language, by its code.
 * @returns Its name, or null where the platform does not know it or the code is not one.
 */
const languageInEnglish = (code: string): string | null => {
  try {
    return new Intl.DisplayNames(["en"], { type: "language", fallback: "none" }).of(code) ?? null;
  } catch {
    return null;
  }
};

export { languageInEnglish };
