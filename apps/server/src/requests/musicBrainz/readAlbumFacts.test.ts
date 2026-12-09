import { describe, expect, it, vi } from 'vitest';
import type { JsonValue } from '@ValenceContracts/schemas/JsonValue';
import { readAlbumFacts } from './readAlbumFacts';

const GROUP: JsonValue = {
  'primary-type': 'Album',
  'secondary-types': ['Live'],
  'first-release-date': '2025-08-29',
  genres: [
    { name: 'pop', count: 5 },
    { name: 'dance-pop', count: 9 },
    { name: 'disco', count: 1 },
    { name: 'synth-pop', count: 2 },
  ],
};

const RELEASES: JsonValue = {
  'release-count': 3,
  releases: [
    {
      date: '2025-09-12',
      'label-info': [{ 'catalog-number': 'LP-1', label: { name: 'Island' } }],
      media: [{ format: '12" Vinyl' }],
    },
    {
      date: '2025-08-29',
      'label-info': [{ 'catalog-number': '00602', label: { name: 'Island Records' } }],
      media: [{ format: 'Digital Media' }],
    },
    { date: '2025-08-29', 'label-info': [], media: [{ format: 'Digital Media' }] },
  ],
};

const aWeb = (group: JsonValue | null, releases: JsonValue | null) => {
  const json = vi.fn((url: string) =>
    Promise.resolve(url.includes('/release-group/') ? group : releases),
  );

  return { web: { json }, json };
};

describe('readAlbumFacts', () => {
  it('reads when it came out, what it is, its first label, its formats, editions and genres', async () => {
    const { web, json } = aWeb(GROUP, RELEASES);

    await expect(readAlbumFacts(web, 'rg-1')).resolves.toEqual({
      releasedOn: '2025-08-29',
      type: 'Album · Live',
      label: 'Island Records',
      catalogueNumber: '00602',
      formats: ['Digital Media', '12" Vinyl'],
      editions: 3,
      genres: ['dance-pop', 'pop', 'synth-pop'],
    });
    expect(json).toHaveBeenCalledWith(
      'https://musicbrainz.org/ws/2/release-group/rg-1?inc=genres&fmt=json',
    );
  });

  it('reads nothing where MusicBrainz does not know the album', async () => {
    const { web } = aWeb(null, null);

    await expect(readAlbumFacts(web, 'rg-1')).resolves.toBeNull();
  });
});
