import { t } from '@ValenceI18n/t';

const SHARE_CAPS = [
  { id: 'any', label: t('client.sharing.shareCaps.anybodyWithTheLink') },
  { id: '1', label: t('client.sharing.shareCaps.onePerson') },
  { id: '2', label: t('client.sharing.shareCaps.twoPeople') },
  { id: '5', label: t('client.sharing.shareCaps.fivePeople') },
] as const;

export { SHARE_CAPS };
