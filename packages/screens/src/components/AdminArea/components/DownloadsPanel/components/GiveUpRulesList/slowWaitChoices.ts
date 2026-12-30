import { t } from '@ValenceI18n/t';

const slowWaitChoices = [
  { id: '60', label: t('common.anHour') },
  { id: '180', label: t('common.threeHours') },
  { id: '360', label: t('common.sixHours') },
  { id: '720', label: t('screens.giveUpRulesList.stalledWaitChoices.twelveHours') },
  { id: '1440', label: t('common.aDay') },
  { id: '4320', label: t('common.threeDays') },
  { id: '10080', label: t('common.aWeek') },
  { id: '20160', label: t('common.twoWeeks') },
  { id: '43200', label: t('common.aMonth') },
];

export { slowWaitChoices };
