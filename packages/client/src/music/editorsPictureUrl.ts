import { catalogueArtistPictureUrl } from '@ValenceClient/music/catalogueArtistPictureUrl';
import { chartCoverUrl } from '@ValenceClient/music/chartCoverUrl';
import { cityCoverUrl } from '@ValenceClient/music/cityCoverUrl';
import type { EditorsPlaylist } from '@ValenceContracts/schemas/MusicEditors';

/**
 * The picture Valence draws an editors' playlist on: a city's photograph, a country's flag, or the
 * lead artist's picture, so whatever is lit by it takes the colours of what is shown.
 *
 * @param playlist - The editors' playlist.
 * @returns Where the picture is, or nothing where it is drawn without one.
 */
const editorsPictureUrl = (playlist: EditorsPlaylist): string | null => {
  if (playlist.chart !== null) {
    return playlist.chart.isCity
      ? cityCoverUrl(playlist.chart.place)
      : chartCoverUrl(playlist.chart.country);
  }

  return playlist.leadArtist === null ? null : catalogueArtistPictureUrl(playlist.leadArtist);
};

export { editorsPictureUrl };
