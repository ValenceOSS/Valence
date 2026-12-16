import { screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { renderInAnAddress } from '@ValenceScreens/testing/renderInAnAddress';
import { installATestClient } from '@ValenceScreens/testing/installATestClient';
import {
  forgetTheKeptListening,
  theKeptListening,
} from '@ValenceClient/downloads/theKeptListening';
import { aFakeListeningFiles } from '@ValenceClient/testing/aFakeListeningFiles';
import { aKeptListening } from '@ValenceClient/testing/aKeptListening';
import { DownloadsPanel } from './DownloadsPanel';

const fetchMock = vi.fn();

beforeEach(() => {
  fetchMock.mockReset();
  fetchMock.mockResolvedValue({
    ok: true,
    status: 200,
    json: () => Promise.resolve({ downloads: [] }),
  });
  vi.stubGlobal('fetch', fetchMock);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('DownloadsPanel', () => {
  it('offers to go offline where files can be kept', async () => {
    renderInAnAddress(<DownloadsPanel />);

    await screen.findByText(/No downloads yet/);

    expect(screen.getByRole('switch', { name: 'Go offline' })).toBeInTheDocument();
  });

  it('in a browser, offers no going offline', async () => {
    installATestClient({ canKeepFiles: () => false });
    renderInAnAddress(<DownloadsPanel />);

    await screen.findByText(/No downloads yet/);

    expect(screen.queryByText('Go offline')).toBeNull();
  });

  it('shows what has been asked for', async () => {
    renderInAnAddress(<DownloadsPanel />);

    expect(await screen.findByText(/No downloads yet/)).toBeInTheDocument();
  });

  it('lists the music and audiobooks this device keeps', async () => {
    installATestClient({ listeningFiles: aFakeListeningFiles().files });
    forgetTheKeptListening();
    await theKeptListening().keep(aKeptListening());

    renderInAnAddress(<DownloadsPanel />);

    await screen.findByText(/No downloads yet/);

    expect(screen.getByRole('heading', { name: 'Music and audiobooks' })).toBeInTheDocument();
    expect(screen.getByText('Even In Arcadia')).toBeInTheDocument();
  });

  it('in a browser, lists no music or audiobooks, since none can be kept there', async () => {
    installATestClient({ canKeepFiles: () => false, listeningFiles: aFakeListeningFiles().files });
    forgetTheKeptListening();
    await theKeptListening().keep(aKeptListening());

    renderInAnAddress(<DownloadsPanel />);

    await screen.findByText(/No downloads yet/);

    expect(screen.queryByRole('heading', { name: 'Music and audiobooks' })).not.toBeInTheDocument();
  });

  it('sets a display name so devtools can identify it', () => {
    expect(DownloadsPanel.displayName).toBe('DownloadsPanel');
  });
});
