import type { StringKey } from '@ValenceI18n/StringKey';
import type { Happening } from '@ValenceLabs/screens/admin/Happening.types';

const DOINGS = {
  watching: 'common.watching',
  watched: 'common.watched',
  requested: 'common.requested',
  listenedTo: 'labsScreens.admin.listenedTo',
  signedIn: 'common.signedIn',
} as const satisfies Record<Happening['doing'], StringKey>;

export { DOINGS };
