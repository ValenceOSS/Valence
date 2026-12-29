import { i18n } from './i18n';
import { isLanguage } from './isLanguage';
import type { Language } from './LANGUAGES';

/**
 * The language being spoken.
 *
 * @returns The language, or English where none of Valence's languages is set.
 */
const currentLanguage = (): Language => (isLanguage(i18n.language) ? i18n.language : 'en');

export { currentLanguage };
