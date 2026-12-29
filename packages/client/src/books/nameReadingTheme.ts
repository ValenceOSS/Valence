import type { READING_THEME_IDS } from '@ValenceCore/tokens/READING_THEME_IDS';
import { t } from '@ValenceI18n/t';

/**
 * What a reading theme is called where somebody chooses it.
 *
 * @param theme - The theme.
 * @returns Its name.
 */
const nameReadingTheme = (theme: (typeof READING_THEME_IDS)[number]): string =>
  ({
    original: t('common.original'),
    quiet: t('phone.aReader.aReadingLook.quiet'),
    paper: t('phone.aReader.aReadingLook.paper'),
    bold: t('client.playback.nameCaptionWeight.bold'),
    calm: t('phone.aReader.aReadingLook.calm'),
    focus: t('phone.aReader.aReadingLook.focus'),
  })[theme];

export { nameReadingTheme };
