import type { ScheduleTrigger } from '@ValenceClient/admin/fetchAdmin';
import { t } from '@ValenceI18n/t';

const DAY_NAMES = [
  t('client.admin.describeTrigger.sunday'),
  t('client.admin.describeTrigger.monday'),
  t('client.admin.describeTrigger.tuesday'),
  t('client.admin.describeTrigger.wednesday'),
  t('client.admin.describeTrigger.thursday'),
  t('client.admin.describeTrigger.friday'),
  t('client.admin.describeTrigger.saturday'),
] as const;

/**
 * Writes an hour and minute as a clock time, padded, for a schedule an operator reads.
 *
 * @param hour - The hour, from zero.
 * @param minute - The minute, from zero.
 * @returns The time as `HH:MM`.
 */
const toClock = (hour: number, minute: number): string =>
  `${hour.toString().padStart(2, '0')}:${minute.toString().padStart(2, '0')}`;

/**
 * Says what a trigger does in the words an operator set it in — every four hours, daily at 03:00,
 * Sundays at midnight — rather than as the cron expression it becomes.
 *
 * @param trigger - The trigger as configured.
 * @returns The schedule as a sentence.
 */
const describeTrigger = (trigger: ScheduleTrigger): string => {
  switch (trigger.kind) {
    case 'startup':
      return t('common.onApplicationStartup');
    case 'everyMinutes':
      return trigger.minutes === 1
        ? t('client.admin.describeTrigger.everyMinute')
        : t('client.admin.describeTrigger.everyMinutesMinutes', {
            minutes: trigger.minutes.toString(),
          });
    case 'everyHours':
      return trigger.hours === 1
        ? t('client.admin.describeTrigger.everyHour')
        : t('client.admin.describeTrigger.everyHoursHours', { hours: trigger.hours.toString() });
    case 'daily':
      return t('client.admin.describeTrigger.dailyAtHour', {
        hour: toClock(trigger.hour, trigger.minute),
      });
    case 'weekly':
      return t('common.dayAtTime', {
        day: DAY_NAMES[trigger.dayOfWeek] ?? t('common.weekly'),
        time: toClock(trigger.hour, trigger.minute),
      });
  }
};

export { describeTrigger, DAY_NAMES, toClock };
