import { say } from '@ValenceI18n/say';

const slowWaitChoices = [
  { id: '1', label: say('common.anHour') },
  { id: '3', label: say('common.threeHours') },
  { id: '6', label: say('common.sixHours') },
  { id: '12', label: say('screens.giveUpRulesList.stalledWaitChoices.twelveHours') },
  { id: '24', label: say('common.aDay') },
  { id: '72', label: say('common.threeDays') },
  { id: '168', label: say('common.aWeek') },
  { id: '336', label: say('common.twoWeeks') },
  { id: '720', label: say('common.aMonth') },
];

export { slowWaitChoices };
