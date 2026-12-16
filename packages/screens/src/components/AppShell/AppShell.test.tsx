import { createMemoryHistory } from '@tanstack/react-router';
import { act, render, screen, waitFor, within } from '@testing-library/react';
import { CacheScope } from '@ValenceClient/testing/CacheScope';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { chosenTheme } from '@ValenceClient/shell/theme';
import { chosenMotion } from '@ValenceClient/shell/motion';
import { MoodBackground } from '@ValenceUI/MoodBackground';
import type { MoodBackgroundProps } from '@ValenceUI/MoodBackground.types';
import { AppShell } from './AppShell';

import { installPlatform } from '@ValenceClient/platform/installPlatform';
import { aFakePlatform } from '@ValenceClient/testing/aFakePlatform';
import type { AppShellProps } from './AppShell.types';

vi.mock('@ValenceUI/MoodBackground', () => ({
  MoodBackground: ({ lights = [] }: MoodBackgroundProps) => (
    <div data-testid="mood" data-first-light={lights[0]?.color ?? ''} />
  ),
}));

/**
 * Draws the shell, and lets the bar finish opening its places before handing it over.
 *
 * @returns The props it was drawn with, and what was drawn.
 */
const draw = async (overrides: Partial<AppShellProps> = {}) => {
  const props: AppShellProps = {
    section: 'home',
    onSectionChange: vi.fn(),
    isAccountOpen: false,
    onOpenAccount: vi.fn(),
    onOpenAdmin: vi.fn(),
    isDownloadsOpen: false,
    onOpenDownloads: vi.fn(),
    isSearchOpen: false,
    onOpenSearch: vi.fn(),
    children: <p>The library</p>,
    ...overrides,
  };

  const view = render(<AppShell {...props} />, { wrapper: CacheScope });

  await act(async () => {});

  return { props, view };
};

/**
 * Has the server say it shows the calendar.
 */
const showsTheCalendar = () => {
  vi.stubGlobal(
    'fetch',
    vi.fn(() => Promise.resolve(Response.json({ showsCalendar: true }))),
  );
};

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('AppShell', () => {
  it('puts back and forward beside Valence’s name where it is given a history, and not where not', async () => {
    const { view } = await draw({ history: createMemoryHistory({ initialEntries: ['/'] }) });

    expect(screen.getByRole('button', { name: 'Go back' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Go forward' })).toBeInTheDocument();

    view.unmount();
    await draw();

    expect(screen.queryByRole('button', { name: 'Go back' })).not.toBeInTheDocument();
  });

  it('draws what it was given', async () => {
    await draw();

    expect(screen.getByText('The library')).toBeInTheDocument();
  });

  it('offers a choice of library beside films when there are several of them', async () => {
    const onSelect = vi.fn();
    const user = userEvent.setup();

    await draw({
      libraryChoices: {
        films: {
          label: 'Film library',
          options: [
            { id: 'all', label: 'All film libraries' },
            { id: 'lib-4k', label: '4K' },
          ],
          selectedId: 'all',
          onSelect,
        },
      },
    });

    await user.click(screen.getByRole('button', { name: 'Film library' }));
    await user.click(await screen.findByRole('menuitemradio', { name: /4K/ }));

    expect(onSelect).toHaveBeenCalledWith('lib-4k');
    expect(screen.queryByRole('button', { name: 'Programme library' })).not.toBeInTheDocument();
  });

  it('leaves nothing to scroll around a section that fills the window', async () => {
    const { view } = await draw({ isFitted: true, dock: <p>Now playing</p> });

    expect(view.container.querySelector('main')).toHaveClass('overflow-clip');
    expect(view.container.querySelector('.valence-shell')).toHaveClass('overflow-clip');
    expect(screen.getByText('Now playing').parentElement).toHaveClass('h-0');
  });

  it('stays in a section when Escape is pressed, which only closes what is open', async () => {
    const { props } = await draw({ section: 'music' });

    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', cancelable: true }));

    expect(props.onSectionChange).not.toHaveBeenCalled();
  });

  it('keeps what is docked along the foot the same thing from one section to the next', async () => {
    const { props, view } = await draw({ dock: <p>Now playing</p> });
    const docked = screen.getByText('Now playing');

    view.rerender(
      <AppShell {...props} section="films">
        <p>The films</p>
      </AppShell>,
    );

    expect(screen.getByText('Now playing')).toBe(docked);
  });

  it('offers the few places worth going', async () => {
    await draw();

    for (const section of ['Home', 'Search', 'Account']) {
      expect(screen.getByRole('button', { name: section })).toBeInTheDocument();
    }
  });

  it('hides administration from everyone who does not administer', async () => {
    const user = userEvent.setup();

    await draw();

    await user.click(screen.getByRole('button', { name: 'Account' }));

    expect(await screen.findByRole('menuitem', { name: 'My account' })).toBeInTheDocument();
    expect(screen.queryByRole('menuitem', { name: 'Admin' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Admin' })).not.toBeInTheDocument();
  });

  it('offers administration to someone who does, in the menu on their face', async () => {
    const user = userEvent.setup();
    const { props } = await draw({ isAdministrator: true });

    await user.click(screen.getByRole('button', { name: 'Account' }));
    await user.click(await screen.findByRole('menuitem', { name: 'Admin' }));

    expect(props.onOpenAdmin).toHaveBeenCalledOnce();
  });

  it('offers the other accounts signed in on this browser, and adding another', async () => {
    const user = userEvent.setup();
    const onSwitchAccount = vi.fn();
    const onAddAccount = vi.fn();

    await draw({ otherAccounts: [{ token: 't2', name: 'Bo' }], onSwitchAccount, onAddAccount });

    await user.click(screen.getByRole('button', { name: 'Account' }));
    await user.click(await screen.findByRole('menuitem', { name: 'Switch to Bo' }));

    expect(onSwitchAccount).toHaveBeenCalledWith('t2');

    await user.click(screen.getByRole('button', { name: 'Account' }));
    await user.click(await screen.findByRole('menuitem', { name: 'Sign in to another account' }));

    expect(onAddAccount).toHaveBeenCalledOnce();
  });

  it('offers the owner the account’s profiles, to add or change them', async () => {
    const user = userEvent.setup();
    const onManageProfiles = vi.fn();

    await draw({ onManageProfiles });

    await user.click(screen.getByRole('button', { name: 'Account' }));
    await user.click(await screen.findByRole('menuitem', { name: 'Manage profiles' }));

    expect(onManageProfiles).toHaveBeenCalledOnce();
  });

  it('offers nobody but the owner the account’s profiles', async () => {
    const user = userEvent.setup();

    await draw();

    await user.click(screen.getByRole('button', { name: 'Account' }));

    expect(await screen.findAllByRole('menuitem')).not.toHaveLength(0);
    expect(screen.queryByRole('menuitem', { name: 'Manage profiles' })).not.toBeInTheDocument();
  });

  it('lists the account’s profiles to move between, marking whoever is watching', async () => {
    const user = userEvent.setup();
    const onChooseProfile = vi.fn();

    await draw({
      profiles: [
        { id: 'p-1', name: 'Sam', face: null, isCurrent: true },
        { id: 'p-2', name: 'Alex', face: null, isCurrent: false },
      ],
      onChooseProfile,
    });

    await user.click(screen.getByRole('button', { name: 'Account' }));

    expect(await screen.findByRole('menuitem', { name: 'Sam' })).toHaveAttribute(
      'aria-current',
      'true',
    );

    await user.click(screen.getByRole('menuitem', { name: 'Alex' }));

    expect(onChooseProfile).toHaveBeenCalledWith('p-2');
  });

  it('lists no profiles where there is nobody else', async () => {
    const user = userEvent.setup();

    await draw({ profiles: [{ id: 'p-1', name: 'Sam', face: null, isCurrent: true }] });

    await user.click(screen.getByRole('button', { name: 'Account' }));
    await screen.findByRole('menuitem', { name: 'My account' });

    expect(screen.queryByRole('menuitem', { name: 'Sam' })).not.toBeInTheDocument();
  });

  it('keeps My Account and Admin together, apart from the rest of the menu', async () => {
    const user = userEvent.setup();

    await draw({ isAdministrator: true });

    await user.click(screen.getByRole('button', { name: 'Account' }));

    const mine = (await screen.findByRole('menuitem', { name: 'My account' })).closest(
      '[role="group"]',
    );

    expect(mine).not.toBeNull();
    expect(mine?.textContent).toContain('Admin');
    expect(mine?.textContent).not.toContain('Favourites');
  });

  it('keeps administration off the bar itself, since it lives behind the face', async () => {
    await draw({ isAdministrator: true });

    expect(screen.queryByRole('button', { name: 'Admin' })).not.toBeInTheDocument();
  });

  it('says which section the viewer is in', async () => {
    await draw({ isSearchOpen: true });

    expect(screen.getByRole('button', { name: 'Search' })).toHaveAttribute('aria-current', 'page');
  });

  it('offers downloads on a client that can keep a file', async () => {
    await draw();

    expect(screen.getByRole('button', { name: 'Downloads' })).toBeInTheDocument();
  });

  it('offers downloads in a browser too, to see how far along each has got', async () => {
    installPlatform(aFakePlatform({ canKeepFiles: () => false }));

    await draw();

    expect(screen.getByRole('button', { name: 'Downloads' })).toBeInTheDocument();
  });

  it('raises the account rather than going to it, since it is a dialog and not a section', async () => {
    const user = userEvent.setup();
    const { props } = await draw();

    await user.click(screen.getByRole('button', { name: 'Account' }));
    await user.click(await screen.findByRole('menuitem', { name: 'My account' }));

    expect(props.onOpenAccount).toHaveBeenCalledOnce();
    expect(props.onSectionChange).not.toHaveBeenCalled();
  });

  it('lights the face while the account is open, since no section is current then', async () => {
    await draw({ isAccountOpen: true });

    expect(
      screen.getByRole('button', { name: 'Account' }).closest('[data-highlight="account"]'),
    ).toHaveClass('text-text');
  });

  it('leaves the face unlit while neither dialog is open', async () => {
    await draw();

    expect(
      screen
        .getByRole('button', { name: 'Account' })
        .closest('[data-highlight="account"]')
        ?.querySelector('[data-mark]'),
    ).toBeNull();
  });

  it('changes the theme from a row of tabs in the menu on the face, marking the one in force', async () => {
    const user = userEvent.setup();

    await draw();

    await user.click(screen.getByRole('button', { name: 'Account' }));

    const theme = await screen.findByRole('group', { name: 'Theme' });

    expect(within(theme).getByRole('button', { name: 'System' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );

    await user.click(within(theme).getByRole('button', { name: 'Dark' }));

    expect(chosenTheme()).toBe('dark');
  });

  it('changes how much moves from the same menu', async () => {
    const user = userEvent.setup();

    await draw();

    await user.click(screen.getByRole('button', { name: 'Account' }));

    const movement = await screen.findByRole('group', { name: 'Movement' });

    await user.click(within(movement).getByRole('button', { name: 'Reduced' }));

    expect(chosenMotion()).toBe('reduced');
  });

  it('offers a way back to the machine for the theme and for movement alike', async () => {
    const user = userEvent.setup();

    await draw();

    await user.click(screen.getByRole('button', { name: 'Account' }));

    expect(await screen.findAllByRole('button', { name: 'System' })).toHaveLength(2);
  });

  it('opens the questions people ask most from the menu on the face', async () => {
    const open = vi.fn();

    const user = userEvent.setup();

    vi.stubGlobal('open', open);
    await draw();

    await user.click(screen.getByRole('button', { name: 'Account' }));
    await user.click(await screen.findByRole('menuitem', { name: 'Help' }));

    expect(open).toHaveBeenCalledWith(
      'https://docs.getvalence.app/start/faq',
      '_blank',
      'noopener,noreferrer',
    );
  });

  it("offers the desktop app from the menu on a computer's browser", async () => {
    const open = vi.fn();
    const user = userEvent.setup();

    vi.stubGlobal('open', open);
    vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue(
      'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36',
    );
    await draw();

    await user.click(screen.getByRole('button', { name: 'Account' }));
    await user.click(await screen.findByRole('menuitem', { name: 'Get Valence for Linux' }));

    expect(open).toHaveBeenCalledWith(
      'https://getvalence.app/downloads',
      '_blank',
      'noopener,noreferrer',
    );
  });

  it('offers no desktop app from the menu inside a browser that is not on a computer', async () => {
    const user = userEvent.setup();

    await draw();

    await user.click(screen.getByRole('button', { name: 'Account' }));
    await screen.findByRole('menuitem', { name: 'Help' });

    expect(screen.queryByRole('menuitem', { name: /Get Valence/u })).not.toBeInTheDocument();
  });

  it('signs out from the menu on the face', async () => {
    const user = userEvent.setup();
    const onSignOut = vi.fn();

    await draw({ onSignOut });

    await user.click(screen.getByRole('button', { name: 'Account' }));
    await user.click(await screen.findByRole('menuitem', { name: 'Sign out' }));

    expect(onSignOut).toHaveBeenCalledOnce();
  });

  it('offers no way to sign out where the page was given none', async () => {
    const user = userEvent.setup();

    await draw();

    await user.click(screen.getByRole('button', { name: 'Account' }));
    await screen.findByRole('menuitem', { name: 'My account' });

    expect(screen.queryByRole('menuitem', { name: 'Sign out' })).not.toBeInTheDocument();
  });

  it('draws the account as a pill with the name of whoever is watching beside their face', async () => {
    await draw({ avatar: <span>face</span>, accountName: 'Marques' });

    const account = screen.getByRole('button', { name: 'Account' });

    expect(account).toHaveClass('rounded-full');
    expect(account).toHaveTextContent('Marques');
  });

  it('draws the face alone where no name was given', async () => {
    await draw({ avatar: <span>face</span> });

    expect(screen.getByRole('button', { name: 'Account' })).not.toHaveTextContent('Marques');
  });

  it('lights the page from behind with whatever it is given', async () => {
    await draw({
      background: <MoodBackground lights={[{ color: '#5a3c8c', at: '20% 30%' }]} />,
    });

    expect(screen.getByTestId('mood')).toHaveAttribute('data-first-light', '#5a3c8c');
  });

  it('leaves room above every page for the bar laid over its top', async () => {
    const { view } = await draw();

    expect(view.container.querySelector('main')).toHaveClass('pt-[var(--nav-clearance)]');
  });

  it('ends the page with the content rather than with a second navigation', async () => {
    const { view } = await draw();

    expect(view.container.querySelector('footer')).toBeNull();
  });

  it('has no rail down the side to collapse', async () => {
    await draw();

    expect(screen.queryByRole('button', { name: /sidebar/i })).not.toBeInTheDocument();
  });

  it('keeps the dice a plain press where there is only one kind to choose from', async () => {
    const user = userEvent.setup();
    const onSurprise = vi.fn();

    await draw({ onSurprise, libraryKinds: ['movies'] });

    await user.click(screen.getByRole('button', { name: 'Randomiser' }));

    expect(onSurprise).toHaveBeenCalledWith();
  });

  it('offers a choice of kind once the server holds more than one', async () => {
    const user = userEvent.setup();
    const onSurprise = vi.fn();

    await draw({ onSurprise, libraryKinds: ['movies', 'shows'] });

    await user.click(screen.getByRole('button', { name: 'Choose something at random' }));

    expect(await screen.findByRole('menuitem', { name: 'Anything' })).toBeInTheDocument();
    expect(await screen.findByRole('menuitem', { name: 'A series' })).toBeInTheDocument();

    await user.click(await screen.findByRole('menuitem', { name: 'A film' }));

    expect(onSurprise).toHaveBeenCalledWith('movies');
  });

  it('names only the kinds the server actually holds', async () => {
    const user = userEvent.setup();

    await draw({ onSurprise: vi.fn(), libraryKinds: ['movies', 'shows'] });

    await user.click(screen.getByRole('button', { name: 'Choose something at random' }));

    await screen.findByRole('menuitem', { name: 'Anything' });

    expect(
      screen.queryByRole('menuitem', { name: 'Something to listen to' }),
    ).not.toBeInTheDocument();
  });

  it('sets a display name so devtools can identify it', () => {
    expect(AppShell.displayName).toBe('AppShell');
  });
});

describe('the places the bar offers', () => {
  const offered = (): string[] =>
    ['Home', 'Shows', 'Films', 'Books', 'New & Popular', 'Favourites'].filter(
      (name) =>
        within(screen.getByRole('navigation', { name: 'Sections' })).queryByRole('button', {
          name,
        }) !== null,
    );

  afterEach(() => {
    Object.defineProperty(window, 'scrollY', { value: 0, configurable: true });
  });

  it('offers every place until it is known which of them hold anything', async () => {
    await draw();

    expect(offered()).toEqual(['Home', 'Shows', 'Films', 'Books']);
  });

  it('offers films, programmes and books only where they hold something', async () => {
    await draw({ stocked: ['films'] });

    expect(offered()).toEqual(['Home', 'Films']);
  });

  it('keeps the places that are never empty however little there is', async () => {
    await draw({ stocked: [] });

    expect(offered()).toEqual(['Home']);
  });

  it('offers Explore and the calendar only to somebody who may ask for things', async () => {
    showsTheCalendar();

    const asking = (): string[] =>
      ['Explore', 'Calendar'].filter(
        (name) =>
          within(screen.getByRole('navigation', { name: 'Sections' })).queryByRole('button', {
            name,
          }) !== null,
      );
    const { props, view } = await draw();

    expect(asking()).toEqual([]);

    view.rerender(<AppShell {...props} mayRequest />);

    await waitFor(() => {
      expect(asking()).toEqual(['Explore', 'Calendar']);
    });
  });

  it('offers the calendar only where the server shows it', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(() => Promise.resolve(Response.json({}))),
    );

    await draw({ mayRequest: true });

    expect(
      await within(screen.getByRole('navigation', { name: 'Sections' })).findByRole('button', {
        name: 'Explore',
      }),
    ).toBeInTheDocument();
    expect(
      within(screen.getByRole('navigation', { name: 'Sections' })).queryByRole('button', {
        name: 'Calendar',
      }),
    ).not.toBeInTheDocument();
  });

  it('goes to the calendar from the bar', async () => {
    const user = userEvent.setup();

    showsTheCalendar();

    const { props } = await draw({ mayRequest: true });

    await user.click(
      await within(screen.getByRole('navigation', { name: 'Sections' })).findByRole('button', {
        name: 'Calendar',
      }),
    );

    expect(props.onSectionChange).toHaveBeenCalledWith('calendar');
  });

  it('fills the sheet in well before the page reaches the bar, so no hero shows through it', async () => {
    Object.defineProperty(window, 'scrollY', { value: 32, configurable: true });

    const { view } = await draw();

    expect(
      view.container
        .querySelector<HTMLElement>('.valence-shell')
        ?.style.getPropertyValue('--content-reach'),
    ).toBe('1');
  });

  it('fills it in proportion on the way there, rather than all at once', async () => {
    Object.defineProperty(window, 'scrollY', { value: 16, configurable: true });

    const { view } = await draw();

    expect(
      view.container
        .querySelector<HTMLElement>('.valence-shell')
        ?.style.getPropertyValue('--content-reach'),
    ).toBe('0.5');
  });

  it('says nothing has come up yet at the top of the page', async () => {
    const { view } = await draw();

    expect(
      view.container
        .querySelector<HTMLElement>('.valence-shell')
        ?.style.getPropertyValue('--content-reach'),
    ).toBe('0');
  });
});
