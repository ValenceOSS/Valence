import { describe, expect, it } from 'vitest';
import { editorsPictureUrl } from '@ValenceClient/music/editorsPictureUrl';
import type { EditorsPlaylist } from '@ValenceContracts/schemas/MusicEditors';

const PLAYLIST: EditorsPlaylist = {
  id: 'apple:pl.1',
  url: 'https://music.apple.com/gb/playlist/x/pl.1',
  title: 'Top 100: UK',
  curator: null,
  coverUrl: null,
  leadArtist: null,
  chart: null,
  source: 'apple',
};

describe('editorsPictureUrl', () => {
  it('draws a country on its flag and a city on its photograph', () => {
    expect(
      editorsPictureUrl({
        ...PLAYLIST,
        chart: { size: 100, place: 'United Kingdom', country: 'GB', isCity: false },
      }),
    ).toBe('/api/music/editors/flags/GB');
    expect(
      editorsPictureUrl({
        ...PLAYLIST,
        chart: { size: 25, place: 'London', country: null, isCity: true },
      }),
    ).toBe('/api/music/editors/cities/London');
  });

  it('draws any other on its lead artist, or on nothing', () => {
    expect(editorsPictureUrl({ ...PLAYLIST, leadArtist: 'Wham!' })).toContain('name=Wham');
    expect(editorsPictureUrl(PLAYLIST)).toBeNull();
  });
});
