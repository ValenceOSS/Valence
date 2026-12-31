import { i18n } from "@ValenceI18n/i18n";
import { isLanguage } from "@ValenceI18n/isLanguage";
import type { Language } from "@ValenceI18n/LANGUAGES";

/**
 * The language being spoken.
 *
 * @returns The language, or English where none of Valence's languages is set.
 */
const currentLanguage = (): Language => (isLanguage(i18n.language) ? i18n.language : "en");

export { currentLanguage };
