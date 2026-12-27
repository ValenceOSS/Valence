import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { installATestClient } from '@ValenceScreens/testing/installATestClient';
import { chosenTheme } from '@ValenceClient/shell/theme';
import { chosenMotion } from '@ValenceClient/shell/motion';
import { chosenPluginTheme } from '@ValenceClient/plugins/pluginThemeChoice';
import { chosenAppIcon } from '@ValenceClient/shell/chosenAppIcon';
import type { PluginThemeRowProps } from '@ValenceScreens/components/DeviceLookRows/components/PluginThemeRow/PluginThemeRow.types';
import { chosenOf } from '@ValenceClient/shell/choices/chosenOf';
import { ACCENT } from '@ValenceClient/shell/choices/ACCENT';
import { TEXT_SIZE } from '@ValenceClient/shell/choices/TEXT_SIZE';
import { TRANSPARENCY } from '@ValenceClient/shell/choices/TRANSPARENCY';
import { DeviceLookRows } from './DeviceLookRows';

vi.mock(
  '@ValenceScreens/components/DeviceLookRows/components/PluginThemeRow/PluginThemeRow',
  () => ({
    PluginThemeRow: ({ onChoose }: PluginThemeRowProps) => (
      <button
        type="button"
        onClick={() => {
          onChoose('midnight/deep-sea');
        }}
      >
        Deep sea
      </button>
    ),
  }),
);

const A_WINDOWS_PC =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36';

const A_MAC =
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36';

afterEach(() => {
  vi.restoreAllMocks();
  window.localStorage.clear();
});

describe('DeviceLookRows', () => {
  it('chooses a theme for this device the moment it is pressed', async () => {
    const user = userEvent.setup();

    render(<DeviceLookRows />);

    const theme = screen.getByRole('radiogroup', { name: 'Theme' });

    await user.click(within(theme).getByRole('radio', { name: 'Dark' }));

    expect(chosenTheme()).toBe('dark');

    await user.click(within(theme).getByRole('radio', { name: 'System' }));

    expect(chosenTheme()).toBe('system');
  });

  it('chooses how much this device moves the moment it is pressed', async () => {
    const user = userEvent.setup();

    render(<DeviceLookRows />);

    await user.click(
      within(screen.getAllByRole('group', { name: 'Movement' })[0] ?? document.body).getByRole(
        'button',
        {
          name: 'Reduced',
        },
      ),
    );

    expect(chosenMotion()).toBe('reduced');
  });

  it('chooses a plugin theme the moment it is picked', async () => {
    const user = userEvent.setup();

    render(<DeviceLookRows />);

    await user.click(screen.getByRole('button', { name: 'Deep sea' }));

    expect(chosenPluginTheme()).toBe('midnight/deep-sea');
  });

  it('chooses this device’s text size, accent and transparency the moment each is pressed', async () => {
    const user = userEvent.setup();

    render(<DeviceLookRows />);

    await user.click(
      within(screen.getAllByRole('group', { name: 'Text size' })[0] ?? document.body).getByRole(
        'button',
        {
          name: 'Large',
        },
      ),
    );
    await user.click(
      within(screen.getAllByRole('group', { name: 'Accent colour' })[0] ?? document.body).getByRole(
        'button',
        {
          name: 'Profile colour',
        },
      ),
    );
    await user.click(
      within(screen.getAllByRole('group', { name: 'Transparency' })[0] ?? document.body).getByRole(
        'button',
        {
          name: 'Reduced',
        },
      ),
    );

    expect(chosenOf(TEXT_SIZE)).toBe('large');
    expect(chosenOf(ACCENT)).toBe('profile');
    expect(chosenOf(TRANSPARENCY)).toBe('reduced');
  });

  it('leaves the movement alone when only the theme is changed', async () => {
    const user = userEvent.setup();

    render(<DeviceLookRows />);

    await user.click(
      within(screen.getAllByRole('group', { name: 'Movement' })[0] ?? document.body).getByRole(
        'button',
        {
          name: 'Full',
        },
      ),
    );
    await user.click(
      within(screen.getByRole('radiogroup', { name: 'Theme' })).getByRole('radio', {
        name: 'Light',
      }),
    );

    expect(chosenTheme()).toBe('light');
    expect(chosenMotion()).toBe('full');
  });

  it('offers no app icon in a browser', () => {
    vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue(A_WINDOWS_PC);

    render(<DeviceLookRows />);

    expect(screen.queryByRole('group', { name: 'App icon' })).not.toBeInTheDocument();
  });

  it('offers no app icon in the desktop app on a Mac', () => {
    installATestClient({ thisClientKind: () => 'desktop' });
    vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue(A_MAC);

    render(<DeviceLookRows />);

    expect(screen.queryByRole('group', { name: 'App icon' })).not.toBeInTheDocument();
  });

  it('offers the app icon in the desktop app on Windows, and chooses it at once', async () => {
    const user = userEvent.setup();

    installATestClient({ thisClientKind: () => 'desktop' });
    vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue(A_WINDOWS_PC);

    render(<DeviceLookRows />);

    await user.click(
      within(screen.getAllByRole('group', { name: 'App icon' })[0] ?? document.body).getByRole(
        'button',
        {
          name: 'Light',
        },
      ),
    );

    expect(chosenAppIcon()).toBe('light');
  });

  it('sets a display name so devtools can identify it', () => {
    expect(DeviceLookRows.displayName).toBe('DeviceLookRows');
  });
});
