import type { MusicItem } from '@ValenceTv/music/MusicItem';
import { t } from '@ValenceI18n/t';

const LIKED_SONGS: MusicItem = {
  kind: 'liked',
  id: 'liked',
  title: t('common.likedSongs2'),
  detail: t('common.everySongYouHaveLiked'),
  art: null,
  view: { kind: 'liked' },
};

export { LIKED_SONGS };
