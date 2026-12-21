import type { StringKey } from '@ValenceI18n/StringKey';
import type { BadgeTone } from '@ValenceLabs/core/components/Badge/Badge.types';
import type { Happening } from '@ValenceLabs/screens/admin/Happening.types';

const STATES = {
  directPlay: { words: 'server.webhooks.discordEmbedFor.directPlay', tone: 'success' },
  transcoding: { words: 'screens.admin.describeSessionDelivery.transcoding', tone: 'working' },
  waiting: { words: 'common.waiting', tone: 'pending' },
  finished: { words: 'common.finished', tone: 'ended' },
  checkIt: { words: 'labsScreens.admin.checkIt', tone: 'warning' },
} as const satisfies Record<Happening['state'], { words: StringKey; tone: BadgeTone }>;

export { STATES };
