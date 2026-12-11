import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { renderInAnAddress } from '@ValenceScreens/testing/renderInAnAddress';
import { GuideOffsetMenu } from './GuideOffsetMenu';

const CHANNEL = {
  id: '00000000-0000-4000-8000-00000000c0c0',
  sourceId: '00000000-0000-4000-8000-00000000c0c1',
  number: '1',
  name: 'Nickelodeon East',
  group: null,
  region: 'us',
  health: null,
  checkedAt: null,
  hasLogo: false,
  isFavourite: false,
  isEmbedded: false,
  isAdult: false,
  archiveDays: null,
  guideOffsetMinutes: -60,
};

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('GuideOffsetMenu', () => {
  it('moves the guide a step further from where it already is, for the scope chosen', async () => {
    const fetchMock = vi.fn(() => Promise.resolve(Response.json({ minutes: -120 })));

    vi.stubGlobal('fetch', fetchMock);
    renderInAnAddress(<GuideOffsetMenu channel={CHANNEL} />);

    await userEvent.click(screen.getByRole('button', { name: 'Guide is wrong?' }));
    await userEvent.click(
      await screen.findByRole('menuitemradio', { name: 'Every channel from this source' }),
    );
    await userEvent.click(screen.getByRole('button', { name: 'Guide is wrong?' }));
    await userEvent.click(await screen.findByRole('menuitemradio', { name: '−1 h' }));

    expect(fetchMock).toHaveBeenCalledWith(
      `/api/live/channels/${CHANNEL.id}/guide-offset`,
      expect.objectContaining({ body: '{"scope":"source","minutes":-120}' }),
    );
  });

  it('takes the correction away', async () => {
    const fetchMock = vi.fn(() => Promise.resolve(Response.json({ minutes: 0 })));

    vi.stubGlobal('fetch', fetchMock);
    renderInAnAddress(<GuideOffsetMenu channel={CHANNEL} />);

    await userEvent.click(screen.getByRole('button', { name: 'Guide is wrong?' }));
    await userEvent.click(await screen.findByRole('menuitemradio', { name: 'Reset' }));

    expect(fetchMock).toHaveBeenCalledWith(
      `/api/live/channels/${CHANNEL.id}/guide-offset`,
      expect.objectContaining({ body: '{"scope":"channel","minutes":0}' }),
    );
  });
});
