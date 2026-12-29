import type { ReleaseType } from '@ValenceContracts/schemas/MediaRequest';
import { t } from '@ValenceI18n/t';

const RELEASE_TYPE_NAMES: Readonly<Record<ReleaseType, { label: string; one: string }>> = {
  album: { label: t('common.albums'), one: t('common.album') },
  mixtape: {
    label: t('client.requests.releaseTypeNames.mixtapes'),
    one: t('client.requests.releaseTypeNames.mixtape'),
  },
  ep: { label: t('client.requests.releaseTypeNames.ePs'), one: 'EP' },
  single: {
    label: t('client.requests.releaseTypeNames.singles'),
    one: t('client.requests.releaseTypeNames.single'),
  },
  live: { label: t('common.live'), one: t('common.live') },
  compilation: {
    label: t('client.requests.releaseTypeNames.compilations'),
    one: t('common.compilation'),
  },
};

export { RELEASE_TYPE_NAMES };
