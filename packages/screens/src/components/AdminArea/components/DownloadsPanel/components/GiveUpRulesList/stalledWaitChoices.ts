import { t } from '@ValenceI18n/t';

const stalledWaitChoices = [
  { id: '60', label: t('common.anHour') },
  { id: '180', label: t('common.threeHours') },
  { id: '360', label: t('common.sixHours') },
  { id: '720', label: t('screens.giveUpRulesList.stalledWaitChoices.twelveHours') },
  { id: '1440', label: t('common.aDay') },
  { id: '4320', label: t('common.threeDays') },
];

export { stalledWaitChoices };
