import { screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { renderInAnAddress } from '@ValenceScreens/testing/renderInAnAddress';
import { aRadioStation } from '@ValenceScreens/testing/aRadioStation';
import { answerMusicRequests } from '@ValenceScreens/testing/answerMusicRequests';
import { RadioRow } from './RadioRow';

vi.mock('@ValenceClient/radio/usePlayStation', () => ({ usePlayStation: () => vi.fn() }));
vi.mock('@ValenceScreens/radio/useFavouriteStation', () => ({
  useFavouriteStation: () => vi.fn(),
}));

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('RadioRow', () => {
  it('shelves the stations somebody keeps or played, each once', async () => {
    const kept = aRadioStation({ isFavourite: true });

    vi.stubGlobal(
      'fetch',
      answerMusicRequests({
        '/api/radio/mine': { favourites: [kept], recent: [kept], own: [] },
      }),
    );

    renderInAnAddress(<RadioRow />);

    expect(await screen.findByRole('region', { name: 'Your radio stations' })).toBeInTheDocument();
    expect(screen.getAllByRole('button', { name: /^Jazz FM/ })).toHaveLength(1);
  });

  it('shelves the popular stations for somebody who keeps none', async () => {
    vi.stubGlobal(
      'fetch',
      answerMusicRequests({
        '/api/radio/mine': { favourites: [], recent: [], own: [] },
        '/api/radio/stations': { stations: [aRadioStation({ name: 'Popular FM' })] },
      }),
    );

    renderInAnAddress(<RadioRow />);

    expect(
      await screen.findByRole('region', { name: 'Popular radio stations' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /^Popular FM/ })).toBeInTheDocument();
  });

  it('sets a display name so devtools can identify it', () => {
    expect(RadioRow.displayName).toBe('RadioRow');
  });
});
