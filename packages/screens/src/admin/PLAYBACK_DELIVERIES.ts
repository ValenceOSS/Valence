import type { PlaybackMode } from '@ValenceContracts/functions/describePlaybackMode';
import { t } from '@ValenceI18n/t';

type SessionDelivery = {
  label: string;
  detail: string;
};

const PLAYBACK_DELIVERIES = {
  DirectPlay: {
    label: t('server.webhooks.discordEmbedFor.directPlay'),
    detail: t('screens.admin.describeSessionDelivery.directPlayTheOriginalFileHanded'),
  },
  Remux: {
    label: t('common.remux'),
    detail: t('screens.admin.describeSessionDelivery.remuxTheOriginalPictureAndSound'),
  },
  DirectStream: {
    label: t('server.webhooks.discordEmbedFor.directStream'),
    detail: t('screens.admin.describeSessionDelivery.directStreamTheOriginalPictureWith'),
  },
  Transcode: {
    label: t('screens.admin.describeSessionDelivery.transcoding'),
    detail: t('screens.admin.describeSessionDelivery.transcodingTheServerIsConvertingThe'),
  },
} as const satisfies Record<PlaybackMode, SessionDelivery>;

export type { SessionDelivery };

export { PLAYBACK_DELIVERIES };
