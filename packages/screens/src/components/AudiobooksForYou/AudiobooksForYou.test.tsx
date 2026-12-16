import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { renderInAnAddress } from '@ValenceScreens/testing/renderInAnAddress';
import { answerMusicRequests } from '@ValenceScreens/testing/answerMusicRequests';
import { anAudiobook } from '@ValenceClient/testing/anAudiobook';
import { aListening } from '@ValenceClient/testing/aListening';
import { useEveryBook } from '@ValenceClient/books/useEveryBook';
import { JsonValueSchema } from '@ValenceContracts/schemas/JsonValue';
import { AudiobooksForYou } from './AudiobooksForYou';

vi.mock('@ValenceClient/books/useEveryBook', () => ({ useEveryBook: vi.fn() }));

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('AudiobooksForYou', () => {
  it('offers the newest audiobooks not yet begun, and opens one', async () => {
    const { book } = anAudiobook();
    const begun = { ...book, id: '00000000-0000-4000-8000-00000000b001', title: 'Begun' };
    const fresh = {
      ...book,
      id: '00000000-0000-4000-8000-00000000b002',
      title: 'Fresh',
      addedAt: '2026-12-01T00:00:00.000Z',
    };
    const toRead = {
      ...book,
      id: '00000000-0000-4000-8000-00000000b003',
      title: 'Paper',
      layout: 'reflow' as const,
      hasAudio: false,
    };
    const onOpen = vi.fn();

    vi.mocked(useEveryBook).mockReturnValue({ books: [begun, fresh, toRead], isPending: false });
    vi.stubGlobal(
      'fetch',
      answerMusicRequests({
        '/api/listening': { listenings: [JsonValueSchema.parse(aListening({ book: begun }))] },
      }),
    );

    renderInAnAddress(<AudiobooksForYou onOpen={onOpen} />);

    await waitFor(() => {
      expect(screen.queryByText('Begun')).not.toBeInTheDocument();
    });
    expect(screen.getByText('Audiobooks for you')).toBeInTheDocument();
    expect(screen.queryByText('Paper')).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: /Fresh/ }));

    expect(onOpen).toHaveBeenCalledWith(fresh);
  });

  it('draws nothing with nothing to hear', () => {
    vi.mocked(useEveryBook).mockReturnValue({ books: [], isPending: false });
    vi.stubGlobal('fetch', answerMusicRequests());

    const { container } = renderInAnAddress(<AudiobooksForYou onOpen={vi.fn()} />);

    expect(container).toBeEmptyDOMElement();
  });

  it('sets a display name so devtools can identify it', () => {
    expect(AudiobooksForYou.displayName).toBe('AudiobooksForYou');
  });
});
