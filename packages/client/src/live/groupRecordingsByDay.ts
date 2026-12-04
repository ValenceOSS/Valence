import { say } from '@ValenceI18n/say';
import type { LiveRecording } from '@ValenceContracts/schemas/LiveTv';

const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * Midnight of the day a moment falls on, where it is being watched.
 *
 * @param at - The moment, in milliseconds.
 * @returns Midnight of its day, in milliseconds.
 */
const midnightOf = (at: number): number => {
  const day = new Date(at);

  day.setHours(0, 0, 0, 0);

  return day.getTime();
};

/**
 * A channel's earlier programmes grouped by the day they began on, where they are being watched,
 * each group named as somebody says it — today, yesterday, or the weekday and date — in the order
 * given, which is newest first.
 *
 * @param recordings - The programmes, newest first.
 * @param now - When it is, in milliseconds.
 * @returns The days, each with its programmes.
 */
const groupRecordingsByDay = (
  recordings: readonly LiveRecording[],
  now: number,
): { day: string; recordings: LiveRecording[] }[] => {
  const today = midnightOf(now);
  const days = new Map<number, LiveRecording[]>();

  for (const recording of recordings) {
    const day = midnightOf(Date.parse(recording.startsAt));

    days.set(day, [...(days.get(day) ?? []), recording]);
  }

  return [...days].map(([day, held]) => ({
    day:
      day === today
        ? say('common.today')
        : Math.round((today - day) / DAY_MS) === 1
          ? say('client.history.describeWhen.yesterday')
          : new Date(day).toLocaleDateString(undefined, {
              weekday: 'long',
              day: 'numeric',
              month: 'long',
            }),
    recordings: held,
  }));
};

export { groupRecordingsByDay };
