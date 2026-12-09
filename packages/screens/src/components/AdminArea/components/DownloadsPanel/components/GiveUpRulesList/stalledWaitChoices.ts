import { say } from '@ValenceI18n/say';

const stalledWaitChoices = [
  { id: '60', label: say('common.anHour') },
  { id: '180', label: say('common.threeHours') },
  { id: '360', label: say('common.sixHours') },
  { id: '720', label: say('screens.giveUpRulesList.stalledWaitChoices.twelveHours') },
  { id: '1440', label: say('common.aDay') },
  { id: '4320', label: say('common.threeDays') },
];

export { stalledWaitChoices };
