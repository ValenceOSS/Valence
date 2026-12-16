import { fireEvent, render, userEvent, waitFor } from '@testing-library/react-native';
import { Platform } from 'react-native';
import { CacheScope } from '@ValenceClient/testing/CacheScope';
import { changeProfiles } from '@ValenceClient/profiles/changeProfiles';
import { fetchProfileList } from '@ValenceClient/profiles/fetchProfileList';
import { fetchProfileScreenTime } from '@ValenceClient/screenTime/fetchProfileScreenTime';
import { hoursInWords } from '@ValenceCore/functions/hoursInWords';
import type { ProfileScreenTime, ScreenTimeRules } from '@ValenceContracts/schemas/ScreenTime';
import { aProfile } from '@ValenceMobile/testing/aProfile';
import { chooseFromTheMenu } from '@ValenceMobile/testing/chooseFromTheMenu';
import { theMenuChoices } from '@ValenceMobile/testing/theMenuChoices';
import { say } from '@ValenceI18n/say';
import { TheScreenTime } from './TheScreenTime';

jest.mock('@ValenceClient/profiles/changeProfiles', () => ({ changeProfiles: jest.fn() }));

jest.mock('@ValenceClient/profiles/fetchProfileList', () => ({ fetchProfileList: jest.fn() }));

jest.mock('@ValenceClient/screenTime/fetchProfileScreenTime', () => ({
  fetchProfileScreenTime: jest.fn(),
}));

const OWNER = aProfile({ hasPin: true });

const KID = aProfile({ id: '00000000-0000-4000-8000-000000000003', name: 'Mia', isOwner: false });

const RULES: ScreenTimeRules = {
  weekdayMinutes: 60,
  weekendMinutes: 120,
  bedtime: null,
  counts: 'everything',
  whenTimeIsUp: 'finish',
};

const SWITCH = say('screens.householdProfiles.limitNamesScreenTime', { name: 'Mia' });

const ALLOWANCE = say('screens.householdProfiles.dailyAllowance');

/**
 * Where a profile stands with its screen time, with whatever a test changes.
 *
 * @param overrides - What the test changes.
 * @returns The standing.
 */
const standing = (overrides: Partial<ProfileScreenTime> = {}): ProfileScreenTime => ({
  rules: RULES,
  today: {
    state: 'counting',
    allowanceSeconds: 3600,
    usedSeconds: 2100,
    leftSeconds: 1500,
    bedtime: null,
    secondsUntilChange: 1500,
    mayAskForMore: true,
  },
  days: [],
  ownerHasPin: true,
  ...overrides,
});

/**
 * The change that keeps these rules for the profile.
 *
 * @param rules - What differs from the rules it has.
 * @returns The change.
 */
const kept = (rules: Partial<ScreenTimeRules>) => ({
  path: `/${KID.id}/screen-time`,
  method: 'PUT',
  body: { ...RULES, ...rules },
});

beforeEach(() => {
  jest.mocked(changeProfiles).mockReset().mockResolvedValue(null);
  jest
    .mocked(fetchProfileList)
    .mockReset()
    .mockResolvedValue({ profiles: [OWNER, KID], chosenProfileId: OWNER.id });
  jest.mocked(fetchProfileScreenTime).mockReset().mockResolvedValue(standing());
});

describe('TheScreenTime', () => {
  it('says the screen time could not be read', async () => {
    jest.mocked(fetchProfileScreenTime).mockRejectedValue(new Error('No.'));

    const drawn = await render(<TheScreenTime profileId={KID.id} />, { wrapper: CacheScope });

    expect(
      await drawn.findByText(
        say('screens.householdProfiles.namesScreenTimeCouldNotBeRead', { name: 'Mia' }),
      ),
    ).toBeTruthy();
  });

  it('shows only the switch while screen time is off', async () => {
    jest.mocked(fetchProfileScreenTime).mockResolvedValue(standing({ rules: null }));

    const drawn = await render(<TheScreenTime profileId={KID.id} />, { wrapper: CacheScope });

    expect(await drawn.findByRole('switch', { name: SWITCH, checked: false })).toBeTruthy();
    expect(drawn.queryByText(say('common.today'))).toBeNull();
    expect(drawn.queryByText(ALLOWANCE)).toBeNull();
    expect(drawn.queryByText(say('screens.householdProfiles.bedtime'))).toBeNull();
  });

  it('turns screen time on with an hour on weekdays and two at weekends', async () => {
    jest
      .mocked(fetchProfileScreenTime)
      .mockResolvedValueOnce(standing({ rules: null }))
      .mockResolvedValue(standing());

    const drawn = await render(<TheScreenTime profileId={KID.id} />, { wrapper: CacheScope });

    await fireEvent(await drawn.findByRole('switch', { name: SWITCH }), 'valueChange', true);

    await waitFor(() => {
      expect(changeProfiles).toHaveBeenCalledWith(kept({}));
    });
    expect(await drawn.findByText(ALLOWANCE)).toBeTruthy();
    expect(drawn.getByText(say('common.today'))).toBeTruthy();
    expect(drawn.getByText(say('client.admin.logRanges.last7Days'))).toBeTruthy();
  });

  it('turns screen time off', async () => {
    const drawn = await render(<TheScreenTime profileId={KID.id} />, { wrapper: CacheScope });

    await fireEvent(
      await drawn.findByRole('switch', { name: SWITCH, checked: true }),
      'valueChange',
      false,
    );

    await waitFor(() => {
      expect(changeProfiles).toHaveBeenCalledWith({
        path: `/${KID.id}/screen-time`,
        method: 'DELETE',
      });
    });
  });

  it('keeps a new weekday allowance chosen on the wheels', async () => {
    const drawn = await render(<TheScreenTime profileId={KID.id} />, { wrapper: CacheScope });

    await userEvent.press(
      await drawn.findByRole('button', {
        name: `${say('screens.householdProfiles.weekdays')}, ${hoursInWords(1)}`,
      }),
    );
    await drawn.findByRole('button', { name: say('common.done') });
    await chooseFromTheMenu(say('screens.adminArea.addTriggerDialog.hours'), '2');
    await userEvent.press(drawn.getByRole('button', { name: say('common.done') }));

    await waitFor(() => {
      expect(changeProfiles).toHaveBeenCalledWith(kept({ weekdayMinutes: 120 }));
    });
  });

  it('takes the limit off weekends', async () => {
    const drawn = await render(<TheScreenTime profileId={KID.id} />, { wrapper: CacheScope });

    await userEvent.press(
      await drawn.findByRole('button', {
        name: `${say('screens.householdProfiles.weekends')}, ${hoursInWords(2)}`,
      }),
    );
    await userEvent.press(await drawn.findByRole('button', { name: say('common.noLimit') }));

    await waitFor(() => {
      expect(changeProfiles).toHaveBeenCalledWith(kept({ weekendMinutes: null }));
    });
  });

  it('keeps what counts towards the allowance', async () => {
    const drawn = await render(<TheScreenTime profileId={KID.id} />, { wrapper: CacheScope });

    await drawn.findByText(ALLOWANCE);
    await chooseFromTheMenu(say('screens.householdProfiles.whatCounts'), 'video');

    await waitFor(() => {
      expect(changeProfiles).toHaveBeenCalledWith(kept({ counts: 'video' }));
    });
  });

  it('offers one more episode or song where everything counts, and keeps the choice', async () => {
    const drawn = await render(<TheScreenTime profileId={KID.id} />, { wrapper: CacheScope });

    await drawn.findByText(ALLOWANCE);

    expect(theMenuChoices(say('screens.householdProfiles.whenTimeIsUp'))).toEqual([
      say('screens.householdProfiles.stopStraightAway'),
      say('screens.householdProfiles.finishWhatIsPlaying'),
      say('screens.householdProfiles.oneMoreEpisodeOrSong'),
    ]);

    await chooseFromTheMenu(say('screens.householdProfiles.whenTimeIsUp'), 'stop');

    await waitFor(() => {
      expect(changeProfiles).toHaveBeenCalledWith(kept({ whenTimeIsUp: 'stop' }));
    });
  });

  it('offers one more episode where only video counts', async () => {
    jest
      .mocked(fetchProfileScreenTime)
      .mockResolvedValue(standing({ rules: { ...RULES, counts: 'video' } }));

    const drawn = await render(<TheScreenTime profileId={KID.id} />, { wrapper: CacheScope });

    await drawn.findByText(ALLOWANCE);

    expect(theMenuChoices(say('screens.householdProfiles.whenTimeIsUp'))).toContain(
      say('screens.householdProfiles.oneMoreEpisode'),
    );
  });

  it('gives more time for today', async () => {
    const drawn = await render(<TheScreenTime profileId={KID.id} />, { wrapper: CacheScope });

    await userEvent.press(
      await drawn.findByRole('button', { name: say('phone.theScreenTime.addTime') }),
    );
    await userEvent.press(
      await drawn.findByRole('button', {
        name: say('phone.theScreenTime.addSomeTime', { time: hoursInWords(0.25) }),
      }),
    );

    await waitFor(() => {
      expect(changeProfiles).toHaveBeenCalledWith({
        path: `/${KID.id}/screen-time/more`,
        method: 'POST',
        body: { minutes: 15 },
      });
    });
  });

  it('says why a change was refused', async () => {
    jest.mocked(changeProfiles).mockResolvedValue('That allowance is too long.');

    const drawn = await render(<TheScreenTime profileId={KID.id} />, { wrapper: CacheScope });

    await fireEvent(await drawn.findByRole('switch', { name: SWITCH }), 'valueChange', false);

    expect(await drawn.findByText('That allowance is too long.')).toBeTruthy();
  });

  it('asks for the owner’s PIN before changing anything, where the owner has none', async () => {
    jest.mocked(fetchProfileList).mockResolvedValue({
      profiles: [aProfile({ hasPin: false }), KID],
      chosenProfileId: OWNER.id,
    });

    const drawn = await render(<TheScreenTime profileId={KID.id} />, { wrapper: CacheScope });

    await fireEvent(await drawn.findByRole('switch', { name: SWITCH }), 'valueChange', false);

    expect(
      await drawn.findByText(say('screens.householdProfiles.chooseYourPinFirst')),
    ).toBeTruthy();
    expect(changeProfiles).not.toHaveBeenCalled();
  });

  it('sets a bedtime from eight in the evening until seven in the morning', async () => {
    const drawn = await render(<TheScreenTime profileId={KID.id} />, { wrapper: CacheScope });

    await fireEvent(
      await drawn.findByRole('switch', {
        name: say('screens.householdProfiles.setABedtimeForName', { name: 'Mia' }),
      }),
      'valueChange',
      true,
    );

    await waitFor(() => {
      expect(changeProfiles).toHaveBeenCalledWith(
        kept({ bedtime: { from: 20 * 60, until: 7 * 60 } }),
      );
    });
  });

  describe('where the phone steps through times', () => {
    const was = Platform.OS;
    const bedtime = { from: 7 * 60 + 15, until: 7 * 60 };
    const earlier = say('phone.theScreenTime.fieldEarlier', {
      field: say('screens.householdProfiles.bedtimeStarts'),
    });
    const later = say('phone.theScreenTime.fieldLater', {
      field: say('screens.householdProfiles.bedtimeStarts'),
    });

    beforeEach(() => {
      Platform.OS = 'android';
      jest
        .mocked(fetchProfileScreenTime)
        .mockResolvedValue(standing({ rules: { ...RULES, bedtime } }));
    });

    afterEach(() => {
      Platform.OS = was;
    });

    it('moves the start of bedtime', async () => {
      const drawn = await render(<TheScreenTime profileId={KID.id} />, { wrapper: CacheScope });

      await userEvent.press(await drawn.findByRole('button', { name: later }));

      await waitFor(() => {
        expect(changeProfiles).toHaveBeenCalledWith(
          kept({ bedtime: { from: 7 * 60 + 30, until: 7 * 60 } }),
        );
      });
    });

    it('says bedtime cannot start as it ends, and keeps nothing', async () => {
      const drawn = await render(<TheScreenTime profileId={KID.id} />, { wrapper: CacheScope });

      await userEvent.press(await drawn.findByRole('button', { name: earlier }));

      expect(
        drawn.getByText(say('screens.householdProfiles.bedtimeCannotStartAndEndTogether')),
      ).toBeTruthy();
      expect(changeProfiles).not.toHaveBeenCalled();
    });
  });

  it('sets a display name so devtools can identify it', () => {
    expect(TheScreenTime.displayName).toBe('TheScreenTime');
  });
});
