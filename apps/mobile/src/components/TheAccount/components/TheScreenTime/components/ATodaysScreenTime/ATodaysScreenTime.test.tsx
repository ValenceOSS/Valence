import { render, userEvent, waitFor } from '@testing-library/react-native';
import { hoursInWords } from '@ValenceCore/functions/hoursInWords';
import { clockTimeOf } from '@ValenceClient/screenTime/clockTimeOf';
import type { ScreenTimeStanding } from '@ValenceContracts/schemas/ScreenTime';
import { chooseFromTheMenu } from '@ValenceMobile/testing/chooseFromTheMenu';
import { theMenu } from '@ValenceMobile/testing/theMenu';
import { theColours } from '@ValenceMobile/theme/theColours';
import { say } from '@ValenceI18n/say';
import { ATodaysScreenTime } from './ATodaysScreenTime';

const ADD_TIME = say('phone.theScreenTime.addTime');

const ASKING = say('phone.theScreenTime.addTimeForName', { name: 'Mia' });

/**
 * Where a profile stands today, with whatever a test changes.
 *
 * @param overrides - What the test changes.
 * @returns The standing.
 */
const today = (overrides: Partial<ScreenTimeStanding> = {}): ScreenTimeStanding => ({
  state: 'counting',
  allowanceSeconds: 3600,
  usedSeconds: 2100,
  leftSeconds: 1500,
  bedtime: null,
  secondsUntilChange: 1500,
  mayAskForMore: true,
  ...overrides,
});

describe('ATodaysScreenTime', () => {
  it('says how long has been watched against the allowance, and what is left', async () => {
    const drawn = await render(
      <ATodaysScreenTime name="Mia" today={today()} giving={null} onGiveMore={jest.fn()} />,
    );

    expect(drawn.getByText(hoursInWords(2100 / 3600))).toBeTruthy();
    expect(
      drawn.getByText(say('phone.theScreenTime.ofAllowance', { allowance: hoursInWords(1) })),
    ).toBeTruthy();
    expect(
      drawn.getByText(say('common.durationLeft', { timeLeft: hoursInWords(1500 / 3600) })),
    ).toHaveStyle({ color: theColours.light.textMuted });
  });

  it('says time is up, in red, once the allowance is used', async () => {
    const drawn = await render(
      <ATodaysScreenTime
        name="Mia"
        today={today({ state: 'up', usedSeconds: 3600, leftSeconds: 0 })}
        giving={null}
        onGiveMore={jest.fn()}
      />,
    );

    expect(drawn.getByText(say('phone.theScreenTime.timeIsUpForToday'))).toHaveStyle({
      color: theColours.light.danger,
    });
  });

  it('says time is up where nothing is left, whatever state it is in', async () => {
    const drawn = await render(
      <ATodaysScreenTime
        name="Mia"
        today={today({ state: 'finishing', usedSeconds: 3600, leftSeconds: 0 })}
        giving={null}
        onGiveMore={jest.fn()}
      />,
    );

    expect(drawn.getByText(say('phone.theScreenTime.timeIsUpForToday'))).toBeTruthy();
  });

  it('says it is bedtime and until when, quietly', async () => {
    const drawn = await render(
      <ATodaysScreenTime
        name="Mia"
        today={today({ state: 'bedtime', bedtime: { from: 20 * 60, until: 7 * 60 } })}
        giving={null}
        onGiveMore={jest.fn()}
      />,
    );

    expect(
      drawn.getByText(say('phone.theScreenTime.bedtimeUntil', { until: clockTimeOf(7 * 60) })),
    ).toHaveStyle({ color: theColours.light.textMuted });
  });

  it('says how long has been watched and that today has no limit, where it has none', async () => {
    const drawn = await render(
      <ATodaysScreenTime
        name="Mia"
        today={today({ state: 'free', allowanceSeconds: null, leftSeconds: null })}
        giving={null}
        onGiveMore={jest.fn()}
      />,
    );

    expect(drawn.getByText(say('phone.theScreenTime.usedToday'))).toBeTruthy();
    expect(drawn.getByText(say('phone.theScreenTime.noLimitToday'))).toBeTruthy();
  });

  it('asks how much more time to give, starting from a quarter of an hour', async () => {
    const drawn = await render(
      <ATodaysScreenTime name="Mia" today={today()} giving={null} onGiveMore={jest.fn()} />,
    );

    expect(drawn.queryByText(ASKING)).toBeNull();

    await userEvent.press(drawn.getByRole('button', { name: ADD_TIME }));

    expect(await drawn.findByText(ASKING)).toBeTruthy();
    expect(theMenu(say('screens.adminArea.addTriggerDialog.hours')).props.selection).toBe('0');
    expect(theMenu(say('screens.adminArea.addTriggerDialog.minutes')).props.selection).toBe('15');
  });

  it('gives the time chosen and puts the sheet away', async () => {
    const onGiveMore = jest.fn();
    const drawn = await render(
      <ATodaysScreenTime name="Mia" today={today()} giving={null} onGiveMore={onGiveMore} />,
    );

    await userEvent.press(drawn.getByRole('button', { name: ADD_TIME }));
    await userEvent.press(
      await drawn.findByRole('button', {
        name: say('phone.theScreenTime.addSomeTime', { time: hoursInWords(0.25) }),
      }),
    );

    expect(onGiveMore).toHaveBeenCalledWith(15);
    await waitFor(() => {
      expect(drawn.queryByText(ASKING)).toBeNull();
    });
  });

  it('says how much it will give as the wheels turn', async () => {
    const onGiveMore = jest.fn();
    const drawn = await render(
      <ATodaysScreenTime name="Mia" today={today()} giving={null} onGiveMore={onGiveMore} />,
    );

    await userEvent.press(drawn.getByRole('button', { name: ADD_TIME }));
    await drawn.findByText(ASKING);
    await chooseFromTheMenu(say('screens.adminArea.addTriggerDialog.hours'), '1');
    await userEvent.press(
      drawn.getByRole('button', {
        name: say('phone.theScreenTime.addSomeTime', { time: hoursInWords(1.25) }),
      }),
    );

    expect(onGiveMore).toHaveBeenCalledWith(75);
  });

  it('asks nothing while time is still being given', async () => {
    const drawn = await render(
      <ATodaysScreenTime name="Mia" today={today()} giving={15} onGiveMore={jest.fn()} />,
    );

    await userEvent.press(drawn.getByRole('button', { name: ADD_TIME }));

    expect(drawn.queryByText(ASKING)).toBeNull();
  });

  it('sets a display name so devtools can identify it', () => {
    expect(ATodaysScreenTime.displayName).toBe('ATodaysScreenTime');
  });
});
