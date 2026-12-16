import { render, userEvent, waitFor } from '@testing-library/react-native';
import { CacheScope } from '@ValenceClient/testing/CacheScope';
import { forgetPlatform, installPlatform } from '@ValenceClient/platform/installPlatform';
import { aFakePlatform } from '@ValenceClient/testing/aFakePlatform';
import { askForMoreTime } from '@ValenceClient/screenTime/askForMoreTime';
import { clockTimeOf } from '@ValenceClient/screenTime/clockTimeOf';
import type { ScreenTimeStanding } from '@ValenceContracts/schemas/ScreenTime';
import { hoursInWords } from '@ValenceCore/functions/hoursInWords';
import { aProfile } from '@ValenceMobile/testing/aProfile';
import { theColours } from '@ValenceMobile/theme/theColours';
import { chooseFromTheMenu } from '@ValenceMobile/testing/chooseFromTheMenu';
import { theMenu } from '@ValenceMobile/testing/theMenu';
import { say } from '@ValenceI18n/say';
import { ScreenTimeIsUp } from './ScreenTimeIsUp';

jest.mock('@ValenceClient/screenTime/askForMoreTime', () => ({ askForMoreTime: jest.fn() }));

const asking = jest.mocked(askForMoreTime);

const UP: ScreenTimeStanding = {
  state: 'up',
  allowanceSeconds: 3600,
  usedSeconds: 3600,
  leftSeconds: 0,
  bedtime: null,
  secondsUntilChange: null,
  mayAskForMore: true,
};

const BEDTIME: ScreenTimeStanding = {
  ...UP,
  state: 'bedtime',
  bedtime: { from: 1200, until: 420 },
};

const draw = (standing = UP, onSwitchProfile = jest.fn()) =>
  render(
    <ScreenTimeIsUp
      standing={standing}
      watcher={aProfile({ name: 'Sam' })}
      onSwitchProfile={onSwitchProfile}
    />,
    { wrapper: CacheScope },
  );

type Drawn = Awaited<ReturnType<typeof draw>>;

const ADD = (minutes: number) =>
  say('phone.theScreenTime.addSomeTime', { time: hoursInWords(minutes / 60) });

const toThePin = async (drawn: Drawn) => {
  await userEvent.press(drawn.getByRole('button', { name: 'Add time' }));
  await drawn.findByText('Add time for Sam');
};

beforeEach(() => {
  installPlatform(aFakePlatform({ serverAddress: () => 'http://one.local:8420' }));
  asking.mockReset();
});

afterEach(() => {
  forgetPlatform();
});

describe('ScreenTimeIsUp', () => {
  it('says the screen time is used up for today, and when it comes back', async () => {
    const drawn = await draw();

    expect(drawn.getByText('That’s it for today')).toBeTruthy();
    expect(drawn.getByText('Screen time starts again tomorrow.')).toHaveStyle({
      color: theColours.light.textMuted,
    });
  });

  it('says it is bedtime, and when bedtime ends', async () => {
    const drawn = await draw(BEDTIME);

    expect(drawn.getByText('It’s bedtime')).toBeTruthy();
    expect(drawn.getByText(`Bedtime ends at ${clockTimeOf(420)}.`)).toBeTruthy();
  });

  it('lets somebody else on the account watch instead', async () => {
    const onSwitchProfile = jest.fn();
    const drawn = await draw(UP, onSwitchProfile);

    await userEvent.press(drawn.getByRole('button', { name: 'Switch profile' }));

    expect(onSwitchProfile).toHaveBeenCalled();
  });

  it('offers no more time where the owner has no PIN to give it with', async () => {
    const drawn = await draw({ ...UP, mayAskForMore: false });

    expect(drawn.queryByRole('button', { name: 'Add time' })).toBeNull();
  });

  it('asks how much more, on wheels, and for the owner’s PIN', async () => {
    const drawn = await draw();

    await toThePin(drawn);

    expect(
      drawn.getByText('Whoever owns the account can give more time with their PIN.'),
    ).toBeTruthy();
    expect(theMenu(say('screens.adminArea.addTriggerDialog.hours')).props.selection).toBe('0');
    expect(theMenu(say('screens.adminArea.addTriggerDialog.minutes')).props.selection).toBe('15');
    expect(drawn.getByLabelText('Owner’s PIN')).toBeTruthy();
    expect(drawn.getByRole('button', { name: ADD(15) })).toBeDisabled();
  });

  it('gives the time chosen with the owner’s PIN', async () => {
    asking.mockResolvedValue(null);

    const drawn = await draw();

    await toThePin(drawn);
    await chooseFromTheMenu(say('screens.adminArea.addTriggerDialog.hours'), '1');
    await userEvent.type(drawn.getByLabelText('Owner’s PIN'), '2468');
    await userEvent.press(drawn.getByRole('button', { name: ADD(75) }));

    await waitFor(() => {
      expect(asking).toHaveBeenCalledWith(75, '2468');
    });
  });

  it('says why the time was refused', async () => {
    asking.mockResolvedValue('That PIN isn’t right.');

    const drawn = await draw();

    await toThePin(drawn);
    await userEvent.type(drawn.getByLabelText('Owner’s PIN'), '1111');
    await userEvent.press(drawn.getByRole('button', { name: ADD(15) }));

    expect(await drawn.findByText('That PIN isn’t right.')).toBeTruthy();
  });

  it('puts the sheet away when the owner is not asked after all', async () => {
    const drawn = await draw();

    await toThePin(drawn);
    const [closing] = drawn.getAllByRole('button', { name: 'Close' });

    if (closing !== undefined) {
      await userEvent.press(closing);
    }

    await waitFor(() => {
      expect(drawn.queryByLabelText('Owner’s PIN')).toBeNull();
    });
    expect(drawn.getByRole('button', { name: 'Switch profile' })).toBeTruthy();
  });
});
