import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { readPlaybackPreferences } from '@ValenceScreens/playback/playbackPreferences';
import { DevicePlaybackRows } from './DevicePlaybackRows';

const asked = vi.hoisted(() => ({ readBrowserPlayer: vi.fn() }));

vi.mock('@ValenceScreens/playback/readBrowserPlayer', () => ({
  readBrowserPlayer: asked.readBrowserPlayer,
}));

beforeEach(() => {
  asked.readBrowserPlayer.mockResolvedValue({ state: 'missing', gap: 'gpu' });
});

afterEach(() => {
  window.localStorage.clear();
});

describe('DevicePlaybackRows', () => {
  it('fetches as many pieces at once as is pressed, from that moment', async () => {
    const user = userEvent.setup();

    render(<DevicePlaybackRows />);

    await user.click(
      within(
        screen.getAllByRole('group', { name: 'Connections per stream' })[0] ?? document.body,
      ).getByRole('button', {
        name: '1',
      }),
    );

    expect(readPlaybackPreferences().connections).toBe(1);
  });

  it('streams in the format pressed, from that moment', async () => {
    const user = userEvent.setup();

    render(<DevicePlaybackRows />);

    const format = screen.getAllByRole('group', { name: 'Streaming format' })[0] ?? document.body;

    await user.click(within(format).getByRole('button', { name: 'DASH' }));

    expect(readPlaybackPreferences().streamingFormat).toBe('dash');

    await user.click(within(format).getByRole('button', { name: 'HLS' }));

    expect(readPlaybackPreferences().streamingFormat).toBe('hls');
  });

  it('leaves the format alone when only the connections are changed', async () => {
    const user = userEvent.setup();

    render(<DevicePlaybackRows />);

    await user.click(
      within(
        screen.getAllByRole('group', { name: 'Streaming format' })[0] ?? document.body,
      ).getByRole('button', {
        name: 'DASH',
      }),
    );
    await user.click(
      within(
        screen.getAllByRole('group', { name: 'Connections per stream' })[0] ?? document.body,
      ).getByRole('button', {
        name: '4',
      }),
    );

    expect(readPlaybackPreferences()).toMatchObject({ streamingFormat: 'dash', connections: 4 });
  });

  it('holds the switch off, and says why, where this browser’s player cannot work', async () => {
    render(<DevicePlaybackRows />);

    expect(await screen.findByText(/^Not supported in this browser/)).toBeInTheDocument();
    expect(screen.getByText(/WebGPU/)).toBeInTheDocument();

    const plays = screen.getByRole('switch', { name: 'Direct play more video codecs' });

    expect(plays).toHaveAttribute('aria-disabled', 'true');
    expect(plays).not.toBeChecked();
  });

  it('direct plays more until its switch is turned off, where the player works', async () => {
    const user = userEvent.setup();

    asked.readBrowserPlayer.mockResolvedValue({ state: 'ready' });

    render(<DevicePlaybackRows />);

    expect(await screen.findByText('Supported in this browser')).toBeInTheDocument();

    const plays = screen.getByRole('switch', { name: 'Direct play more video codecs' });

    expect(plays).toBeChecked();

    await user.click(plays);

    expect(readPlaybackPreferences().directPlaysMore).toBe(false);
    expect(plays).not.toBeChecked();
  });

  it('sets a display name so devtools can identify it', () => {
    expect(DevicePlaybackRows.displayName).toBe('DevicePlaybackRows');
  });
});
