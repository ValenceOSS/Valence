import type { CAPTION_FONTS } from '@ValenceClient/playback/CAPTION_FONTS';
import { t } from '@ValenceI18n/t';

/**
 * Names a caption font the way the settings offer it.
 *
 * @param font - The font.
 * @returns Its name.
 */
const nameCaptionFont = (font: (typeof CAPTION_FONTS)[number]): string => {
  switch (font) {
    case 'sans':
      return t('common.sans');
    case 'serif':
      return t('common.serif');
    case 'mono':
      return t('common.mono');
    case 'typewriter':
      return t('client.playback.nameCaptionFont.typewriter');
    case 'casual':
      return t('common.casual');
    case 'script':
      return t('client.playback.nameCaptionFont.script');
    case 'smallCapitals':
      return t('client.playback.nameCaptionFont.smallCapitals');
    case 'condensed':
      return t('client.playback.nameCaptionFont.condensed');
  }
};

export { nameCaptionFont };
