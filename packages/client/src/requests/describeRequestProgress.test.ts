import { describe, expect, it } from 'vitest';
import { aMediaRequest } from '@ValenceClient/testing/aMediaRequest';
import { aRequestItem } from '@ValenceClient/testing/aRequestItem';
import { describeRequestProgress } from '@ValenceClient/requests/describeRequestProgress';
import type { RequestItem, RequestItemState } from '@ValenceContracts/schemas/MediaRequest';

const anEpisode = (episode: number, state: RequestItemState): RequestItem =>
  aRequestItem({
    id: `6ba7b810-9dad-11d1-80b4-${episode.toString().padStart(12, '0')}`,
    episode,
    state,
  });

describe('describeRequestProgress', () => {
  it('counts what of a series has aired and arrived', () => {
    expect(
      describeRequestProgress(
        aMediaRequest({
          kind: 'series',
          seasons: [1],
          items: [
            anEpisode(1, 'available'),
            anEpisode(2, 'filed'),
            anEpisode(3, 'downloading'),
            anEpisode(4, 'waiting'),
          ],
        }),
      ),
    ).toBe('Season 1 · 2 of 3 episodes in the library · 1 downloading');
    expect(
      describeRequestProgress(
        aMediaRequest({ kind: 'series', seasons: [1, 2], items: [anEpisode(1, 'wanted')] }),
      ),
    ).toBe('Seasons 1, 2 · 0 of 1 episode in the library');
    expect(describeRequestProgress(aMediaRequest({ kind: 'series' }))).toBe(
      'Every season · 0 of 0 episodes in the library',
    );
  });

  it('counts what of an artist is out and has arrived, by the kinds watched for', () => {
    expect(
      describeRequestProgress(
        aMediaRequest({
          kind: 'artist',
          releaseTypes: ['album', 'live'],
          items: [anEpisode(1, 'available'), anEpisode(2, 'wanted'), anEpisode(3, 'waiting')],
        }),
      ),
    ).toBe('Albums, Live · 1 of 2 albums in the library');
  });

  it('says who an album is by', () => {
    expect(
      describeRequestProgress(aMediaRequest({ kind: 'album', artistName: 'Pink Floyd' })),
    ).toBe('By Pink Floyd');
    expect(describeRequestProgress(aMediaRequest({ kind: 'album' }))).toBeNull();
  });

  it('says who a song is by and what it is from', () => {
    const song = aMediaRequest({
      kind: 'song',
      artistName: 'Björk',
      song: {
        recordingId: '1c3b8e0f-5a5d-4c1e-9d6a-2b7f0e3a4c51',
        albumMusicBrainzId: '6ba7b810-9dad-11d1-80b4-00c04fd430c8',
        album: 'Homogenic',
        place: 2,
        disc: null,
      },
    });

    expect(describeRequestProgress(song)).toBe('By Björk, from Homogenic');
    expect(describeRequestProgress({ ...song, song: null })).toBe('By Björk');
  });

  it('says nothing of a film', () => {
    expect(describeRequestProgress(aMediaRequest())).toBeNull();
  });
});
