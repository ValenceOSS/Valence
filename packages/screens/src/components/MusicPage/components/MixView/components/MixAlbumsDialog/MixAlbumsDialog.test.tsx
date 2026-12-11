import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { aMediaRequest } from '@ValenceClient/testing/aMediaRequest';
import { renderInAnAddress } from '@ValenceScreens/testing/renderInAnAddress';
import { JsonValueSchema } from '@ValenceContracts/schemas/JsonValue';
import { MixAlbumsDialog } from './MixAlbumsDialog';
import type { JsonValue } from '@ValenceContracts/schemas/JsonValue';
import type { CatalogueTitle } from '@ValenceContracts/schemas/CatalogueTitle';

const ORIGIN: CatalogueTitle = {
  kind: 'album',
  id: '00000000-0000-4000-8000-00000000c0a5',
  title: 'Origin of Symmetry',
  subtitle: 'Muse',
  year: 2001,
  overview: null,
  posterUrl: null,
  standing: { status: 'askable', mediaId: null, requestId: null, requestState: null },
};

const SONG = {
  title: 'Plug In Baby',
  artist: 'Muse',
  album: 'Origin of Symmetry',
  releaseId: null,
};

const answering = () => {
  const asked: JsonValue[] = [];

  vi.stubGlobal(
    'fetch',
    vi.fn((input: string | URL | Request, init?: RequestInit) => {
      const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
      const answer = url.startsWith('/api/requests/catalogue/search')
        ? [
            { ...ORIGIN, id: '00000000-0000-4000-8000-00000000c0a6', subtitle: 'A Tribute Band' },
            ORIGIN,
          ]
        : url.startsWith('/api/requests/profiles?kind=album')
          ? { choices: [], forcedId: null }
          : url === '/api/requests/media'
            ? aMediaRequest({ kind: 'album', tmdbId: null })
            : null;

      if (url === '/api/requests/media' && typeof init?.body === 'string') {
        asked.push(JsonValueSchema.parse(JSON.parse(init.body)));
      }

      return Promise.resolve(
        answer === null
          ? Response.json({ error: 'Not here.' }, { status: 404 })
          : Response.json(answer),
      );
    }),
  );

  return asked;
};

describe('MixAlbumsDialog', () => {
  it('finds each album in the catalogue by its own artist, switched on, and requests those left on', async () => {
    const asked = answering();
    const onClose = vi.fn();

    renderInAnAddress(
      <MixAlbumsDialog
        isOpen
        albums={[
          {
            key: 'a',
            album: 'Origin of Symmetry',
            artist: 'Muse',
            coverUrl: null,
            songCount: 2,
            song: SONG,
          },
        ]}
        onClose={onClose}
      />,
    );

    expect(await screen.findByRole('switch', { name: 'Request Origin of Symmetry' })).toBeChecked();

    await userEvent.click(screen.getByRole('button', { name: /Request 1 album/ }));

    await waitFor(() => {
      expect(onClose).toHaveBeenCalled();
    });
    expect(asked).toEqual([expect.objectContaining({ kind: 'album', musicBrainzId: ORIGIN.id })]);
  });

  it('sets a display name so devtools can identify it', () => {
    expect(MixAlbumsDialog.displayName).toBe('MixAlbumsDialog');
  });
});
