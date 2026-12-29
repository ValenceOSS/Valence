import { t } from '@ValenceI18n/t';
import type { AVATAR_STYLES } from '@ValenceContracts/schemas/ViewerProfile';

const AVATAR_STYLE_NAMES: Record<(typeof AVATAR_STYLES)[number], string> = {
  adventurer: t('screens.faceEditor.drawnStudio.adventurer'),
  lorelei: t('screens.faceEditor.drawnStudio.lorelei'),
  notionists: t('screens.faceEditor.drawnStudio.notionists'),
  bottts: t('screens.faceEditor.drawnStudio.bottts'),
  funEmoji: t('screens.faceEditor.drawnStudio.funEmoji'),
  thumbs: t('screens.faceEditor.drawnStudio.thumbs'),
};

export { AVATAR_STYLE_NAMES };
