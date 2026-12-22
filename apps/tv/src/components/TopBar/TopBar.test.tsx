import { NO_PROFILE_CONTROLS } from '@ValenceContracts/constants/NO_PROFILE_CONTROLS';
import { fireEvent, render, userEvent, waitFor } from '@testing-library/react-native';
import { useState } from 'react';
import { Pressable, Text } from 'react-native';
import { TopBar } from '@ValenceTv/components/TopBar/TopBar';
import type { ViewerProfile } from '@ValenceContracts/schemas/ViewerProfile';
import type { TopBarProps } from '@ValenceTv/components/TopBar/TopBar.types';
import type { View } from 'react-native';
import { DEFAULT_DISCORD_PRESENCE } from '@ValenceContracts/schemas/DiscordPresence';
import { PLUS_JAKARTA_SANS_AS_STORED } from '@ValenceContracts/schemas/LetterFont';

const ADA: ViewerProfile = {
  id: '00000000-0000-4000-8000-000000000001',
  name: 'Ada',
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
  isOwner: true,
  hasPin: false,
  ...NO_PROFILE_CONTROLS,
  mayRequest: true,
  createdAt: '2026-09-23T00:00:00.000Z',
  updatedAt: '2026-09-23T00:00:00.000Z',
};

const aBar = (overrides: Partial<TopBarProps> = {}): TopBarProps => ({
  current: 'home',
  onChoose: jest.fn(),
  profile: ADA,
  itemRef: jest.fn(),
  onTabFocus: jest.fn(),
  isArriving: false,
  onFaceAt: jest.fn(),
  onMarkAt: jest.fn(),
  hasFilms: true,
  hasShows: true,
  hasMusic: false,
  hasBooks: false,
  hasLive: false,
  rightOfTheBar: null,
  ...overrides,
});

/**
 * The bar above a page whose Play button pressing down from it should go to.
 *
 * @returns The bar and the button.
 */
const BarAbovePlay = () => {
  const [play, setPlay] = useState<View | null>(null);

  return (
    <>
      <TopBar {...aBar({ downFromTheBar: play })} />
      <Pressable ref={setPlay} accessibilityLabel="Play" onPress={jest.fn()}>
        <Text>Play</Text>
      </Pressable>
    </>
  );
};

describe('TopBar', () => {
  it('tells everything on the bar where pressing down goes, where it is told', async () => {
    const drawn = await render(<BarAbovePlay />);

    await waitFor(() => {
      expect(drawn.getByLabelText('Search').props).toHaveProperty('nextFocusDown');
    });

    for (const name of ['Home', 'Films', 'Ada’s profile']) {
      expect(drawn.getByLabelText(name).props).toHaveProperty('nextFocusDown');
    }
  });

  it('leaves pressing down to the television where it is told nothing', async () => {
    const drawn = await render(<TopBar {...aBar()} />);

    expect(drawn.getByLabelText('Search').props).not.toHaveProperty('nextFocusDown');
  });

  it('offers films and programmes only where the server has some', async () => {
    const drawn = await render(<TopBar {...aBar({ hasFilms: false, hasShows: false })} />);

    expect(drawn.getByRole('button', { name: 'Home' })).toBeOnTheScreen();
    expect(drawn.queryByRole('button', { name: 'Films' })).toBeNull();
    expect(drawn.queryByRole('button', { name: 'Shows' })).toBeNull();
  });

  it('holds search, the parts there are and the face of whoever is watching', async () => {
    const drawn = await render(<TopBar {...aBar()} />);

    expect(drawn.getByRole('button', { name: 'Search' })).toBeOnTheScreen();
    expect(drawn.getByRole('button', { name: 'Home' })).toBeOnTheScreen();
    expect(drawn.getByRole('button', { name: 'Films' })).toBeOnTheScreen();
    expect(drawn.getByRole('button', { name: 'Shows' })).toBeOnTheScreen();
    expect(drawn.getByRole('button', { name: 'Ada’s profile' })).toBeOnTheScreen();
    expect(drawn.getByText('A')).toBeOnTheScreen();
  });

  it('adds music only where there is music to listen to', async () => {
    const without = await render(<TopBar {...aBar()} />);

    expect(without.queryByRole('button', { name: 'Audio' })).toBeNull();

    const withMusic = await render(<TopBar {...aBar({ hasMusic: true })} />);

    expect(withMusic.getByRole('button', { name: 'Audio' })).toBeOnTheScreen();
  });

  it('adds books only where there are audiobooks to listen to', async () => {
    const without = await render(<TopBar {...aBar()} />);

    expect(without.queryByRole('button', { name: 'Books' })).toBeNull();

    const withBooks = await render(<TopBar {...aBar({ hasBooks: true })} />);

    expect(withBooks.getByRole('button', { name: 'Books' })).toBeOnTheScreen();
    expect(withBooks.queryByRole('button', { name: 'Audio' })).toBeNull();
  });

  it('adds live TV only where the server has channels to watch', async () => {
    const without = await render(<TopBar {...aBar()} />);

    expect(without.queryByRole('button', { name: 'Live TV' })).toBeNull();

    const withLive = await render(<TopBar {...aBar({ hasLive: true })} />);

    expect(withLive.getByRole('button', { name: 'Live TV' })).toBeOnTheScreen();
  });

  it('ends the parts with the last part there is, the watch history living in the account', async () => {
    const drawn = await render(<TopBar {...aBar({ hasLive: true })} />);
    const buttons = drawn.getAllByRole('button');

    expect(drawn.queryByRole('button', { name: 'History' })).toBeNull();
    expect(buttons.indexOf(drawn.getByRole('button', { name: 'Ada’s profile' }))).toBe(
      buttons.indexOf(drawn.getByRole('button', { name: 'Live TV' })) + 1,
    );
  });

  it('says the remote is in the bar while it is on the face', async () => {
    const onTabFocus = jest.fn();
    const drawn = await render(<TopBar {...aBar({ onTabFocus })} />);

    await fireEvent(drawn.getByRole('button', { name: 'Ada’s profile' }), 'focus');

    expect(onTabFocus).toHaveBeenLastCalledWith(true);

    await fireEvent(drawn.getByRole('button', { name: 'Ada’s profile' }), 'blur');

    expect(onTabFocus).toHaveBeenLastCalledWith(false);
  });

  it('has no face where nobody is watching', async () => {
    const drawn = await render(<TopBar {...aBar({ profile: null })} />);

    expect(drawn.queryByRole('button', { name: 'Ada’s profile' })).toBeNull();
  });

  it('opens search as the remote lands on it, and when it is pressed', async () => {
    const onChoose = jest.fn();
    const drawn = await render(<TopBar {...aBar({ onChoose })} />);

    await fireEvent(drawn.getByRole('button', { name: 'Search' }), 'focus');

    expect(onChoose).toHaveBeenLastCalledWith('search');

    onChoose.mockClear();
    await userEvent.press(drawn.getByRole('button', { name: 'Search' }));

    expect(onChoose).toHaveBeenLastCalledWith('search');
  });

  it('opens the profile as the remote lands on the face, and when it is pressed', async () => {
    const onChoose = jest.fn();
    const drawn = await render(<TopBar {...aBar({ onChoose })} />);

    await fireEvent(drawn.getByRole('button', { name: 'Ada’s profile' }), 'focus');

    expect(onChoose).toHaveBeenLastCalledWith('account');

    onChoose.mockClear();
    await userEvent.press(drawn.getByRole('button', { name: 'Ada’s profile' }));

    expect(onChoose).toHaveBeenLastCalledWith('account');
  });

  it('opens a part as the remote lands on its tab, and says the remote is in the tabs', async () => {
    const onChoose = jest.fn();
    const onTabFocus = jest.fn();
    const drawn = await render(<TopBar {...aBar({ onChoose, onTabFocus })} />);

    await fireEvent(drawn.getByRole('button', { name: 'Films' }), 'focus');

    expect(onChoose).toHaveBeenCalledWith('films');
    expect(onTabFocus).toHaveBeenLastCalledWith(true);

    await fireEvent(drawn.getByRole('button', { name: 'Films' }), 'blur');

    expect(onTabFocus).toHaveBeenLastCalledWith(false);
  });

  it('hands over each of its items by name', async () => {
    const itemRef = jest.fn();

    await render(<TopBar {...aBar({ itemRef })} />);

    for (const name of ['search', 'home', 'films', 'shows', 'account']) {
      expect(itemRef).toHaveBeenCalledWith(name, expect.anything());
    }
  });

  it('keeps the face and the mark hidden while they fly into place', async () => {
    const drawn = await render(<TopBar {...aBar({ isArriving: true })} />);

    expect(drawn.getByTestId('face-ring').parent).toHaveStyle({ opacity: 0 });

    await drawn.rerender(<TopBar {...aBar({ isArriving: false })} />);

    expect(drawn.getByTestId('face-ring').parent).not.toHaveStyle({ opacity: 0 });
  });
});
