import { NO_PROFILE_CONTROLS } from '@ValenceContracts/constants/NO_PROFILE_CONTROLS';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { renderInAnAddress } from '@ValenceScreens/testing/renderInAnAddress';
import { changeProfiles } from '@ValenceClient/profiles/changeProfiles';
import { fetchProfileScreenTime } from '@ValenceClient/screenTime/fetchProfileScreenTime';
import { notify } from '@ValenceUI/notify';
import { say } from '@ValenceI18n/say';
import type { ProfileScreenTime, ScreenTimeRules } from '@ValenceContracts/schemas/ScreenTime';
import type { ViewerProfile } from '@ValenceContracts/schemas/ViewerProfile';
import type * as Notify from '@ValenceUI/notify';
import { DEFAULT_DISCORD_PRESENCE } from '@ValenceContracts/schemas/DiscordPresence';
import { PLUS_JAKARTA_SANS_AS_STORED } from '@ValenceContracts/schemas/LetterFont';
import { ProfileScreenTimeDialog } from './ProfileScreenTimeDialog';

vi.mock('@ValenceClient/profiles/changeProfiles', () => ({ changeProfiles: vi.fn() }));

vi.mock('@ValenceClient/screenTime/fetchProfileScreenTime', () => ({
  fetchProfileScreenTime: vi.fn(),
}));

vi.mock('@ValenceUI/notify', async (importOriginal) => {
  const original = await importOriginal<typeof Notify>();

  return { ...original, notify: { ...original.notify, failed: vi.fn(), worked: vi.fn() } };
});

const changed = vi.mocked(changeProfiles);

const read = vi.mocked(fetchProfileScreenTime);

const KID: ViewerProfile = {
  id: '00000000-0000-4000-8000-000000000003',
  name: 'Kid',
  colour: '#3a8ee8',
  avatar: { kind: 'initial', font: PLUS_JAKARTA_SANS_AS_STORED },
  askStillWatchingAfter: 4,
  showsWhatIamWatching: false,
  discordPresence: DEFAULT_DISCORD_PRESENCE,
  prefersBestCopy: false,
  showsSeasonalRows: true,
  skipsIntros: false,
  showsOnScreen: true,
  language: null,
  isOwner: false,
  hasPin: false,
  ...NO_PROFILE_CONTROLS,
  mayRequest: true,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
};

const RULES: ScreenTimeRules = {
  weekdayMinutes: 60,
  weekendMinutes: 120,
  bedtime: null,
  counts: 'everything',
  whenTimeIsUp: 'finish',
};

const aWeek = () =>
  Array.from({ length: 7 }, (_, at) => ({
    day: `2026-12-${String(10 + at)}`,
    videoSeconds: 1200,
    musicSeconds: 600,
    booksSeconds: 0,
    readingSeconds: 0,
    extraSeconds: 0,
  }));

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
  days: aWeek(),
  ownerHasPin: true,
  ...overrides,
});

const draw = (profile: ViewerProfile | null = KID, accountId?: string) => {
  const onClose = vi.fn();

  renderInAnAddress(
    accountId === undefined ? (
      <ProfileScreenTimeDialog profile={profile} onClose={onClose} />
    ) : (
      <ProfileScreenTimeDialog profile={profile} accountId={accountId} onClose={onClose} />
    ),
  );

  return { onClose, actor: userEvent.setup() };
};

const kept = (rules: Partial<ScreenTimeRules>) => ({
  path: `/${KID.id}/screen-time`,
  method: 'PUT',
  body: { ...RULES, ...rules },
});

beforeEach(() => {
  changed.mockReset().mockResolvedValue(null);
  read.mockReset().mockResolvedValue(standing());
  vi.mocked(notify.failed).mockReset();
  vi.mocked(notify.worked).mockReset();
});

describe('ProfileScreenTimeDialog', () => {
  it('says whose screen time this is', async () => {
    draw();

    const dialog = await screen.findByRole('dialog', { name: 'Screen time for Kid' });

    expect(within(dialog).getByRole('heading', { name: 'Screen time' })).toBeInTheDocument();
    expect(
      within(dialog).getByText(
        say('screens.householdProfiles.dailyLimitsAndBedtimeForName', { name: 'Kid' }),
      ),
    ).toBeInTheDocument();
    expect(read).toHaveBeenCalledWith(KID.id, undefined);
  });

  it('turns screen time on with an hour on weekdays and two at weekends', async () => {
    read.mockResolvedValue(standing({ rules: null }));

    const { actor } = draw();

    const toggle = await screen.findByRole('switch', { name: 'Limit Kid’s screen time' });

    expect(toggle).not.toBeChecked();
    expect(screen.queryByRole('button', { name: 'Weekdays' })).not.toBeInTheDocument();

    await actor.click(toggle);

    await waitFor(() => {
      expect(changed).toHaveBeenCalledWith(kept({}));
    });
  });

  it('sets the allowance, bedtime and today apart in cards of their own', async () => {
    draw();

    expect(await screen.findByRole('heading', { name: 'Daily allowance' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Bedtime' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Today' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Last 7 days' })).toBeInTheDocument();
  });

  it('turns screen time off', async () => {
    const { actor } = draw();

    await actor.click(await screen.findByRole('switch', { name: 'Limit Kid’s screen time' }));

    await waitFor(() => {
      expect(changed).toHaveBeenCalledWith({ path: `/${KID.id}/screen-time`, method: 'DELETE' });
    });
  });

  it('shows the daily limits and changes the weekday one', async () => {
    const { actor } = draw();

    const weekdays = await screen.findByRole('button', { name: 'Weekdays' });

    expect(weekdays).toHaveTextContent('1 h');
    expect(screen.getByRole('button', { name: 'Weekends' })).toHaveTextContent('2 h');

    await actor.click(weekdays);
    await actor.click(await screen.findByRole('menuitemradio', { name: '1 h 30 min' }));

    await waitFor(() => {
      expect(changed).toHaveBeenCalledWith(kept({ weekdayMinutes: 90 }));
    });
  });

  it('lets go of the weekend limit', async () => {
    const { actor } = draw();

    await actor.click(await screen.findByRole('button', { name: 'Weekends' }));
    await actor.click(await screen.findByRole('menuitemradio', { name: 'No limit' }));

    await waitFor(() => {
      expect(changed).toHaveBeenCalledWith(kept({ weekendMinutes: null }));
    });
  });

  it('shows a limit none of the usual ones names in hours and minutes of its own', async () => {
    read.mockResolvedValue(standing({ rules: { ...RULES, weekdayMinutes: 45 } }));

    draw();

    expect(await screen.findByRole('textbox', { name: 'Weekdays, hours' })).toHaveValue('0');
    expect(screen.getByRole('textbox', { name: 'Weekdays, minutes' })).toHaveValue('45');
  });

  it('sets a bedtime from eight in the evening until seven in the morning', async () => {
    const { actor } = draw();

    await actor.click(await screen.findByRole('switch', { name: 'Set a bedtime for Kid' }));

    await waitFor(() => {
      expect(changed).toHaveBeenCalledWith(kept({ bedtime: { from: 1200, until: 420 } }));
    });
  });

  it('moves a bedtime', async () => {
    read.mockResolvedValue(standing({ rules: { ...RULES, bedtime: { from: 1200, until: 420 } } }));

    const { actor } = draw();

    expect(await screen.findByRole('group', { name: 'Bedtime starts' })).toBeInTheDocument();
    expect(screen.getByRole('group', { name: 'Bedtime ends' })).toBeInTheDocument();

    await actor.click(screen.getByRole('button', { name: 'Bedtime starts' }));
    await actor.click(await screen.findByRole('menuitemradio', { name: /^(21:30|9:30\sPM)$/u }));

    await waitFor(() => {
      expect(changed).toHaveBeenCalledWith(kept({ bedtime: { from: 1290, until: 420 } }));
    });
  });

  it('keeps no bedtime that starts and ends together, and says why', async () => {
    read.mockResolvedValue(standing({ rules: { ...RULES, bedtime: { from: 1200, until: 420 } } }));

    const { actor } = draw();

    await actor.click(await screen.findByRole('button', { name: 'Bedtime ends' }));
    await actor.click(await screen.findByRole('menuitemradio', { name: /^(20:00|8:00\sPM)$/u }));

    expect(
      await screen.findByText('Bedtime can’t start and end at the same time.'),
    ).toBeInTheDocument();
    expect(changed).not.toHaveBeenCalled();
  });

  it('turns a bedtime off', async () => {
    read.mockResolvedValue(standing({ rules: { ...RULES, bedtime: { from: 1200, until: 420 } } }));

    const { actor } = draw();

    await actor.click(await screen.findByRole('switch', { name: 'Set a bedtime for Kid' }));

    await waitFor(() => {
      expect(changed).toHaveBeenCalledWith(kept({ bedtime: null }));
    });
  });

  it('counts only video', async () => {
    const { actor } = draw();

    await actor.click(await screen.findByRole('button', { name: 'Only video' }));

    await waitFor(() => {
      expect(changed).toHaveBeenCalledWith(kept({ counts: 'video' }));
    });
  });

  it('offers one more episode, not a song, while only video counts', async () => {
    read.mockResolvedValue(standing({ rules: { ...RULES, counts: 'video' } }));

    const { actor } = draw();

    await actor.click(await screen.findByRole('button', { name: 'When time is up' }));

    expect(
      await screen.findByRole('menuitemradio', { name: 'One more episode' }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('menuitemradio', { name: 'One more episode or song' }),
    ).not.toBeInTheDocument();
  });

  it('stops straight away when time is up', async () => {
    const { actor } = draw();

    const ending = await screen.findByRole('button', { name: 'When time is up' });

    expect(ending).toHaveTextContent('Finish what’s playing');

    await actor.click(ending);
    await actor.click(await screen.findByRole('menuitemradio', { name: 'Stop straight away' }));

    await waitFor(() => {
      expect(changed).toHaveBeenCalledWith(kept({ whenTimeIsUp: 'stop' }));
    });
  });

  it('says when bedtime ends while it is bedtime, rather than time left', async () => {
    read.mockResolvedValue(
      standing({
        today: {
          state: 'bedtime',
          allowanceSeconds: 3600,
          usedSeconds: 1200,
          leftSeconds: 2400,
          bedtime: { from: 20 * 60, until: 7 * 60 },
          secondsUntilChange: 3600,
          mayAskForMore: true,
        },
      }),
    );
    draw();

    expect(await screen.findByText(/^20 min used · bedtime until /u)).toBeInTheDocument();
    expect(screen.queryByText(/min left/u)).not.toBeInTheDocument();
  });

  it('says how much of today is used and left, and draws the last week', async () => {
    draw();

    expect(await screen.findByText('35 min used · 25 min left')).toBeInTheDocument();
    expect(
      screen.getByRole('img', { name: 'Screen time on each of the last seven days' }),
    ).toBeInTheDocument();
    expect(document.querySelector('[data-slot="every-tick"]')?.children).toHaveLength(7);
  });

  it('says how much is used on a day with no limit', async () => {
    read.mockResolvedValue(
      standing({
        today: {
          state: 'free',
          allowanceSeconds: null,
          usedSeconds: 600,
          leftSeconds: null,
          bedtime: null,
          secondsUntilChange: null,
          mayAskForMore: false,
        },
      }),
    );

    draw();

    expect(await screen.findByText('10 min used, no limit today')).toBeInTheDocument();
  });

  it('gives more time for today, each button named as it is written', async () => {
    const { actor } = draw();

    const fifteen = await screen.findByRole('button', { name: 'Give 15 min more' });

    expect(fifteen).toHaveTextContent('15 min');
    expect(screen.getByRole('button', { name: 'Give 1 h more' })).toHaveTextContent('1 h');

    await actor.click(fifteen);

    await waitFor(() => {
      expect(changed).toHaveBeenCalledWith({
        path: `/${KID.id}/screen-time/more`,
        method: 'POST',
        body: { minutes: 15 },
      });
    });
    expect(notify.worked).toHaveBeenCalledWith('Gave Kid 15 min more');
  });

  it('offers nothing to set until the owner’s profile has a PIN', async () => {
    read.mockResolvedValue(standing({ rules: null, ownerHasPin: false }));

    draw();

    expect(
      await screen.findByText(
        'Set a PIN on the owner’s profile first, so nobody can get round screen time by switching to it.',
      ),
    ).toBeInTheDocument();
    expect(screen.queryByRole('switch')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /^Give .* more$/u })).not.toBeInTheDocument();
  });

  it('says why a change was refused', async () => {
    changed.mockResolvedValue('Set a PIN first.');

    const { actor } = draw();

    await actor.click(await screen.findByRole('button', { name: 'Only video' }));

    await waitFor(() => {
      expect(notify.failed).toHaveBeenCalledWith('Set a PIN first.');
    });
  });

  it('says so where the screen time could not be read', async () => {
    read.mockRejectedValue(new Error('down'));

    draw();

    expect(await screen.findByText(/Kid’s screen time couldn’t be read\./)).toBeInTheDocument();
  });

  it('changes another account’s profile for an administrator', async () => {
    const { actor } = draw(KID, 'account-7');

    await actor.click(await screen.findByRole('button', { name: 'Only video' }));

    await waitFor(() => {
      expect(changed).toHaveBeenCalledWith({
        ...kept({ counts: 'video' }),
        accountId: 'account-7',
      });
    });
    expect(read).toHaveBeenCalledWith(KID.id, 'account-7');
  });

  it('reads nothing and draws nothing while it is shut', () => {
    draw(null);

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(read).not.toHaveBeenCalled();
  });

  it('closes on Done', async () => {
    const { onClose, actor } = draw();

    const dialog = await screen.findByRole('dialog', { name: 'Screen time for Kid' });

    await actor.click(within(dialog).getByRole('button', { name: 'Done' }));

    expect(onClose).toHaveBeenCalled();
  });

  it('sets a display name so devtools can identify it', () => {
    expect(ProfileScreenTimeDialog.displayName).toBe('ProfileScreenTimeDialog');
  });
});
