import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { renderInAnAddress } from '@ValenceScreens/testing/renderInAnAddress';
import { accountStreamLimit } from '@ValenceClient/admin/accountStreamLimit';
import { saveAccountStreamLimit } from '@ValenceClient/admin/saveAccountStreamLimit';
import type { StreamLimit } from '@ValenceContracts/schemas/StreamLimit';
import { AccountStreamLimits } from './AccountStreamLimits';

vi.mock('@ValenceClient/admin/accountStreamLimit', () => ({ accountStreamLimit: vi.fn() }));
vi.mock('@ValenceClient/admin/saveAccountStreamLimit', () => ({ saveAccountStreamLimit: vi.fn() }));

const FREE = { maxBitrateKbps: null, maxStreams: null, maxQuality: null, limitsDownloads: false };

const UNUSUAL: StreamLimit = {
  maxBitrateKbps: 15_000,
  maxStreams: 7,
  maxQuality: null,
  limitsDownloads: false,
};

beforeEach(() => {
  vi.mocked(accountStreamLimit).mockResolvedValue({ own: FREE, effective: FREE, streamsNow: 1 });
  vi.mocked(saveAccountStreamLimit).mockReset();
});

describe('AccountStreamLimits', () => {
  it('keeps a limit the moment it is chosen', async () => {
    const kept: StreamLimit = { ...FREE, maxBitrateKbps: 8000 };

    vi.mocked(saveAccountStreamLimit).mockResolvedValue({
      own: kept,
      effective: kept,
      streamsNow: 1,
    });
    const user = userEvent.setup();

    renderInAnAddress(<AccountStreamLimits accountId="ada" />);

    expect(await screen.findByRole('button', { name: 'Highest bitrate' })).toBeInTheDocument();
    expect(screen.queryByRole('switch', { name: 'Limit downloads too' })).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Highest bitrate' }));
    await user.click(await screen.findByRole('menuitemradio', { name: '8 Mbps' }));

    expect(saveAccountStreamLimit).toHaveBeenCalledWith('ada', kept);
    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Highest bitrate' })).toHaveTextContent('8 Mbps');
    });
    expect(screen.queryByRole('button', { name: 'Save' })).not.toBeInTheDocument();
  });

  it('says where its roles hold it to less than its own limit', async () => {
    vi.mocked(accountStreamLimit).mockResolvedValue({
      own: { maxBitrateKbps: 20_000, maxStreams: null, maxQuality: null, limitsDownloads: false },
      effective: { maxBitrateKbps: 4000, maxStreams: 1, maxQuality: null, limitsDownloads: false },
      streamsNow: 0,
    });

    renderInAnAddress(<AccountStreamLimits accountId="ada" />);

    expect(await screen.findByText('Its roles hold it to 4 Mbps.')).toBeInTheDocument();
    expect(screen.getByText('Its roles hold it to 1 at once.')).toBeInTheDocument();
  });

  it('keeps a saved limit that is not one of the usual offered and chosen', async () => {
    vi.mocked(accountStreamLimit).mockResolvedValue({
      own: UNUSUAL,
      effective: UNUSUAL,
      streamsNow: 0,
    });
    const user = userEvent.setup();

    renderInAnAddress(<AccountStreamLimits accountId="ada" />);

    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Highest bitrate' })).toHaveTextContent('15 Mbps');
    });
    expect(screen.getByRole('button', { name: 'Streams at once' })).toHaveTextContent('7');
    expect(saveAccountStreamLimit).not.toHaveBeenCalled();

    await user.click(screen.getByRole('button', { name: 'Highest bitrate' }));

    expect(await screen.findByRole('menuitemradio', { name: '15 Mbps' })).toBeChecked();
  });

  it('sets a display name so devtools can identify it', () => {
    expect(AccountStreamLimits.displayName).toBe('AccountStreamLimits');
  });
});
