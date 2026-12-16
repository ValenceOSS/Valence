import type { ScreenTimeRules } from '@ValenceContracts/schemas/ScreenTime';

/**
 * Whether screen-time rules hold a profile to anything: an allowance on weekdays or at weekends, or
 * a bedtime. Rules with none of them are kept as no rules at all.
 *
 * @param rules - The rules.
 * @returns Whether they limit anything.
 */
const limitsAnything = (rules: ScreenTimeRules): boolean =>
  rules.weekdayMinutes !== null || rules.weekendMinutes !== null || rules.bedtime !== null;

export { limitsAnything };
