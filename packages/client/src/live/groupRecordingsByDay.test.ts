import { describe, expect, it } from 'vitest';
import { groupRecordingsByDay } from '@ValenceClient/live/groupRecordingsByDay';

const at = (day: number, hour: number) => new Date(2026, 11, day, hour).toISOString();

const recording = (day: number, hour: number) => ({
  startsAt: at(day, hour),
  endsAt: at(day, hour + 1),
  title: `${day.toString()} at ${hour.toString()}`,
  description: null,
});

describe('groupRecordingsByDay', () => {
  it('groups programmes under today, yesterday and earlier days, newest first', () => {
    const now = new Date(2026, 11, 4, 15).getTime();
    const groups = groupRecordingsByDay(
      [recording(4, 13), recording(4, 9), recording(3, 22), recording(1, 8)],
      now,
    );

    expect(groups.map((group) => group.day)).toStrictEqual([
      'Today',
      'Yesterday',
      new Date(2026, 11, 1).toLocaleDateString(undefined, {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
      }),
    ]);
    expect(groups[0]?.recordings.map((held) => held.title)).toStrictEqual(['4 at 13', '4 at 9']);
  });

  it('has no days where there are no programmes', () => {
    expect(groupRecordingsByDay([], Date.now())).toStrictEqual([]);
  });
});
