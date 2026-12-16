import { describe, expect, it } from 'vitest';
import { say } from '@ValenceI18n/say';
import { sayCount } from '@ValenceI18n/sayCount';
import { hoursInWords } from './hoursInWords';

describe('hoursInWords', () => {
  it('says minutes under an hour', () => {
    expect(hoursInWords(0.8)).toBe(sayCount('common.count.minutesShort', 48));
  });

  it('says whole hours alone', () => {
    expect(hoursInWords(12)).toBe(sayCount('common.count.hoursShort', 12));
  });

  it('says hours and the minutes over', () => {
    expect(hoursInWords(1 + 20 / 60)).toBe(
      say('client.books.describeLength.hoursHOverMin', { hours: '1', over: '20' }),
    );
  });

  it('rounds to the nearest minute, so a minute short of an hour is still minutes', () => {
    expect(hoursInWords(59.4 / 60)).toBe(sayCount('common.count.minutesShort', 59));
    expect(hoursInWords(59.6 / 60)).toBe(sayCount('common.count.hoursShort', 1));
  });
});
