import { t } from '@ValenceI18n/t';

const SHARE_LASTS = [
  { id: '1', label: t('common.aDay') },
  { id: '3', label: t('common.threeDays') },
  { id: '7', label: t('common.aWeek') },
  { id: '30', label: t('common.aMonth') },
  { id: 'forever', label: t('client.sharing.shareLasts.untilIWithdrawIt') },
] as const;

export { SHARE_LASTS };
