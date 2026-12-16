import { NO_PROFILE_CONTROLS } from '@ValenceContracts/constants/NO_PROFILE_CONTROLS';
import { render, userEvent } from '@testing-library/react-native';
import { CacheScope } from '@ValenceClient/testing/CacheScope';
import { clockTimeOf } from '@ValenceClient/screenTime/clockTimeOf';
import type { ScreenTimeStanding } from '@ValenceContracts/schemas/ScreenTime';
import type { ViewerProfile } from '@ValenceContracts/schemas/ViewerProfile';
import { DEFAULT_DISCORD_PRESENCE } from '@ValenceContracts/schemas/DiscordPresence';
import { PLUS_JAKARTA_SANS_AS_STORED } from '@ValenceContracts/schemas/LetterFont';
import { ScreenTimeIsUp } from '@ValenceTv/screens/SignedIn/components/ScreenTimeIsUp/ScreenTimeIsUp';
import { tokens } from '@ValenceTv/theme/tokens';

jest.mock('@ValenceClient/screenTime/askForMoreTime', () => ({ askForMoreTime: jest.fn() }));

const SAM: ViewerProfile = {
  id: '00000000-0000-4000-8000-000000000002',
  name: 'Sam',
  colour: '#3a8ee8',
  avatar: { kind: 'initial', font: PLUS_JAKARTA_SANS_AS_STORED },
  askStillWatchingAfter: 4,
  showsWhatIamWatching: false,
  discordPresence: DEFAULT_DISCORD_PRESENCE,
  prefersBestCopy: false,
  showsSeasonalRows: true,
  skipsIntros: false,
  language: null,
  isOwner: false,
  hasPin: false,
  ...NO_PROFILE_CONTROLS,
  mayRequest: true,
  createdAt: '2026-09-19T00:00:00.000Z',
  updatedAt: '2026-09-19T00:00:00.000Z',
};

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
  render(<ScreenTimeIsUp standing={standing} watcher={SAM} onSwitchProfile={onSwitchProfile} />, {
    wrapper: CacheScope,
  });

describe('ScreenTimeIsUp', () => {
  it('says the screen time is used up for today, and when it comes back', async () => {
    const drawn = await draw();

    expect(drawn.getByText('That’s it for today')).toBeTruthy();
    expect(drawn.getByText('Screen time starts again tomorrow.')).toHaveStyle({
      color: tokens.colours.muted,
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

  it('opens the way to give more time, and closes it again', async () => {
    const drawn = await draw();

    await userEvent.press(drawn.getByRole('button', { name: 'Add time' }));

    expect(drawn.getByRole('button', { name: 'Add 15 min' })).toBeTruthy();
    expect(drawn.queryByRole('button', { name: 'Switch profile' })).toBeNull();

    await userEvent.press(drawn.getByRole('button', { name: 'Cancel' }));

    expect(drawn.getByRole('button', { name: 'Switch profile' })).toBeTruthy();
    expect(drawn.queryByRole('button', { name: 'Add 15 min' })).toBeNull();
  });
});
