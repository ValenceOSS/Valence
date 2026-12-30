import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { renderInAnAddress } from '@ValenceScreens/testing/renderInAnAddress';
import { addOwnStation, importStations } from '@ValenceClient/radio/fetchRadio';
import { AddStationDialog } from './AddStationDialog';

const notify = vi.hoisted(() => ({ say: vi.fn(), failed: vi.fn() }));

vi.mock('@ValenceLabs/core/components/Toast/say', () => ({ say: notify.say }));
vi.mock('@ValenceLabs/core/components/Toast/failed', () => ({ failed: notify.failed }));
vi.mock('@ValenceClient/radio/fetchRadio', () => ({
  addOwnStation: vi.fn(),
  importStations: vi.fn(),
  fetchMyRadio: vi.fn(),
  fetchRadioBrowse: vi.fn(),
  fetchRadioNowPlaying: vi.fn(),
  searchRadio: vi.fn(),
}));

beforeEach(() => {
  notify.say.mockReset();
  notify.failed.mockReset();
  vi.mocked(addOwnStation).mockReset();
  vi.mocked(importStations).mockReset();
});

const aFile = (text: string, size?: number) => {
  const file = new File([text], 'stations.m3u', { type: 'audio/x-mpegurl' });

  if (size !== undefined) {
    Object.defineProperty(file, 'size', { value: size });
  }

  return file;
};

describe('AddStationDialog', () => {
  it('adds a station once it has a name and a web address, then closes', async () => {
    const onClose = vi.fn();

    vi.mocked(addOwnStation).mockResolvedValue({
      key: 'own:1',
      name: 'Mine',
      streamUrl: 'https://example.test/mine',
      logoUrl: null,
      defaultLogoUrl: null,
      iconScope: null,
      country: null,
      tags: ['jazz', 'late'],
      codec: null,
      bitrate: null,
      isFavourite: true,
      isOwn: true,
      playedAt: null,
    });

    renderInAnAddress(<AddStationDialog isOpen onClose={onClose} />);

    const add = screen.getByRole('button', { name: 'Add station' });

    expect(add).toBeDisabled();

    await userEvent.type(screen.getByLabelText('Name'), ' Mine ', { delay: null });
    await userEvent.type(screen.getByLabelText('Stream address'), 'not a web address', {
      delay: null,
    });

    expect(add).toBeDisabled();

    await userEvent.clear(screen.getByLabelText('Stream address'));
    await userEvent.type(screen.getByLabelText('Stream address'), 'https://example.test/mine', {
      delay: null,
    });
    await userEvent.type(screen.getByLabelText('Genres (optional)'), 'jazz, , late', {
      delay: null,
    });
    await userEvent.click(add);

    expect(addOwnStation).toHaveBeenCalledWith({
      name: 'Mine',
      streamUrl: 'https://example.test/mine',
      logoUrl: null,
      tags: ['jazz', 'late'],
    });
    await vi.waitFor(() => {
      expect(onClose).toHaveBeenCalled();
    });
  });

  it('says so where the station could not be added', async () => {
    vi.mocked(addOwnStation).mockResolvedValue(null);

    renderInAnAddress(<AddStationDialog isOpen onClose={vi.fn()} />);

    await userEvent.type(screen.getByLabelText('Name'), 'Mine', { delay: null });
    await userEvent.type(screen.getByLabelText('Stream address'), 'https://example.test/mine', {
      delay: null,
    });
    await userEvent.type(
      screen.getByLabelText('Logo address (optional)'),
      'https://example.test/logo.png',
      { delay: null },
    );
    await userEvent.click(screen.getByRole('button', { name: 'Add station' }));

    await vi.waitFor(() => {
      expect(notify.failed).toHaveBeenCalledWith('That couldn’t be saved. Try again.');
    });
  });

  it('imports a file of stations, saying how many were added', async () => {
    const onClose = vi.fn();

    vi.mocked(importStations).mockResolvedValue(3);

    renderInAnAddress(<AddStationDialog isOpen onClose={onClose} />);

    await userEvent.upload(screen.getByLabelText(/Import a file/u), aFile('#EXTM3U'));

    await vi.waitFor(() => {
      expect(notify.say).toHaveBeenCalledWith('Added 3 stations.');
    });
    expect(onClose).toHaveBeenCalled();
  });

  it('says a file had no stations, or was too big to be a list of them', async () => {
    vi.mocked(importStations).mockResolvedValue(0);

    renderInAnAddress(<AddStationDialog isOpen onClose={vi.fn()} />);

    await userEvent.upload(screen.getByLabelText(/Import a file/u), aFile('nothing'));

    await vi.waitFor(() => {
      expect(notify.say).toHaveBeenCalledWith('No stations were found in that file.');
    });

    await userEvent.upload(screen.getByLabelText(/Import a file/u), aFile('x', 600 * 1024));

    expect(notify.failed).toHaveBeenCalledWith('That file is too big to be a list of stations.');
  });

  it('sets a display name so devtools can identify it', () => {
    expect(AddStationDialog.displayName).toBe('AddStationDialog');
  });
});
