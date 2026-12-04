import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { renderInAnAddress } from '@ValenceScreens/testing/renderInAnAddress';
import { answerMusicRequests } from '@ValenceScreens/testing/answerMusicRequests';
import { useRequestableKinds } from '@ValenceClient/requests/useRequestableKinds';
import { NotInYourLibrary } from './NotInYourLibrary';

vi.mock('@ValenceClient/requests/useRequestableKinds', () => ({ useRequestableKinds: vi.fn() }));

const HIT = {
  musicBrainzId: '0b9a8a1c-1b2c-4d3e-8f4a-5b6c7d8e9f01',
  title: 'Origin',
  artist: 'Muse',
  disambiguation: null,
  type: 'album',
  year: 2001,
  coverUrl: null,
};

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('NotInYourLibrary', () => {
  it('offers the artists and albums the library lacks, and asks for one', async () => {
    vi.mocked(useRequestableKinds).mockReturnValue(new Set(['artist', 'album']));
    vi.stubGlobal(
      'fetch',
      answerMusicRequests({
        '/api/requests/catalogue/music?query=muse&kind=artist': [
          {
            ...HIT,
            kind: 'artist',
            title: 'Muse',
            artist: null,
            disambiguation: 'UK band',
            musicBrainzId: '0b9a8a1c-1b2c-4d3e-8f4a-5b6c7d8e9f02',
          },
        ],
        '/api/requests/catalogue/music?query=muse&kind=album': [{ ...HIT, kind: 'album' }],
      }),
    );

    renderInAnAddress(<NotInYourLibrary query="muse" />);

    expect(
      await screen.findByRole('region', { name: 'Artists not in your library' }),
    ).toBeInTheDocument();
    expect(
      await screen.findByRole('region', { name: 'Albums not in your library' }),
    ).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: /Origin/ }));

    expect(window.location.search).toContain('asking');
  });

  it('offers nothing to somebody no library takes music requests from', () => {
    vi.mocked(useRequestableKinds).mockReturnValue(new Set(['film']));
    vi.stubGlobal('fetch', answerMusicRequests());

    const { container } = renderInAnAddress(<NotInYourLibrary query="muse" />);

    expect(container).toBeEmptyDOMElement();
  });

  it('sets a display name so devtools can identify it', () => {
    expect(NotInYourLibrary.displayName).toBe('NotInYourLibrary');
  });
});
