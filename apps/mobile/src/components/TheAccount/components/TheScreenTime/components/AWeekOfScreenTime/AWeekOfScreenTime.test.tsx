import { render } from '@testing-library/react-native';
import { hoursInWords } from '@ValenceCore/functions/hoursInWords';
import type { ScreenTimeDay } from '@ValenceContracts/schemas/ScreenTime';
import { theColours } from '@ValenceMobile/theme/theColours';
import { say } from '@ValenceI18n/say';
import { AWeekOfScreenTime } from './AWeekOfScreenTime';

/**
 * One day's screen time, with whatever a test changes.
 *
 * @param day - The day, such as `2026-12-14`.
 * @param overrides - What the test changes.
 * @returns The day.
 */
const aDay = (day: string, overrides: Partial<ScreenTimeDay> = {}): ScreenTimeDay => ({
  day,
  videoSeconds: 0,
  musicSeconds: 0,
  booksSeconds: 0,
  readingSeconds: 0,
  extraSeconds: 0,
  ...overrides,
});

/**
 * A day's short name, as the phone says it wherever it is.
 *
 * @param day - The day, such as `2026-12-14`.
 * @returns Its short name.
 */
const theShortNameOf = (day: string) =>
  new Intl.DateTimeFormat(undefined, { weekday: 'short', timeZone: 'UTC' }).format(
    Date.parse(`${day}T12:00:00Z`),
  );

const THREE_DAYS = [
  aDay('2026-12-14', { videoSeconds: 2400, musicSeconds: 1200 }),
  aDay('2026-12-15', { videoSeconds: 1800 }),
  aDay('2026-12-16'),
];

describe('AWeekOfScreenTime', () => {
  it('says the daily average', async () => {
    const drawn = await render(<AWeekOfScreenTime days={THREE_DAYS} />);

    expect(drawn.getByText(say('phone.theScreenTime.dailyAverage'))).toBeTruthy();
    expect(drawn.getByText(hoursInWords(1800 / 3600))).toBeTruthy();
  });

  it('reads the bars out as how long each day came to', async () => {
    const drawn = await render(<AWeekOfScreenTime days={THREE_DAYS} />);

    expect(
      drawn.getByLabelText(
        [
          say('screens.householdProfiles.screenTimeEachDay'),
          `${theShortNameOf('2026-12-14')} ${hoursInWords(1)}`,
          `${theShortNameOf('2026-12-15')} ${hoursInWords(0.5)}`,
          `${theShortNameOf('2026-12-16')} ${hoursInWords(0)}`,
        ].join(', '),
      ),
    ).toBeTruthy();
  });

  it('names each day beneath its bar, today’s in full ink', async () => {
    const drawn = await render(<AWeekOfScreenTime days={THREE_DAYS} />);

    expect(drawn.getByText(theShortNameOf('2026-12-14'))).toHaveStyle({
      color: theColours.light.textMuted,
    });
    expect(drawn.getByText(theShortNameOf('2026-12-16'))).toHaveStyle({
      color: theColours.light.text,
    });
  });

  it('keys only the kinds of time that were used', async () => {
    const drawn = await render(<AWeekOfScreenTime days={THREE_DAYS} />);

    expect(drawn.getByText(say('common.video'))).toBeTruthy();
    expect(drawn.getByText(say('common.music'))).toBeTruthy();
    expect(drawn.queryByText(say('common.books'))).toBeNull();
    expect(drawn.queryByText(say('common.reading'))).toBeNull();
  });

  it('keys nothing where nothing was used', async () => {
    const drawn = await render(
      <AWeekOfScreenTime days={[aDay('2026-12-15'), aDay('2026-12-16')]} />,
    );

    expect(drawn.getByText(hoursInWords(0))).toBeTruthy();
    expect(drawn.queryByText(say('common.video'))).toBeNull();
    expect(drawn.queryByText(say('common.music'))).toBeNull();
  });

  it('says an average of nothing where there are no days at all', async () => {
    const drawn = await render(<AWeekOfScreenTime days={[]} />);

    expect(drawn.getByText(hoursInWords(0))).toBeTruthy();
    expect(drawn.getByLabelText(say('screens.householdProfiles.screenTimeEachDay'))).toBeTruthy();
  });

  it('sets a display name so devtools can identify it', () => {
    expect(AWeekOfScreenTime.displayName).toBe('AWeekOfScreenTime');
  });
});
