import { readAlbumGroup } from '@ValenceServer/requests/musicBrainz/readAlbumGroup';
import { creditedArtistOf } from '@ValenceServer/requests/musicBrainz/creditedArtistOf';
import { catalogueAlbumOf } from '@ValenceServer/requests/musicBrainz/catalogueAlbumOf';
import { releaseGroupCoverUrl } from '@ValenceServer/requests/musicBrainz/releaseGroupCoverUrl';
import { readTracklists } from '@ValenceServer/requests/musicBrainz/readTracklists';
import type { Tracklist } from '@ValenceServer/requests/musicBrainz/readTracklists';
import { withTracklists } from '@ValenceServer/requests/musicBrainz/withTracklists';
import type { RequestCatalogue } from '@ValenceContracts/schemas/MediaRequest';
import type { MusicWeb } from '@ValenceServer/music/web/createMusicWeb';

/**
 * What MusicBrainz knows of an album that a request for it needs: its title, who it is credited
 * to, when it came out, its cover and, where asked, the tracks of its longest edition.
 *
 * @param web - The way out to the web, paced as MusicBrainz asks.
 * @param musicBrainzId - The album's release group's MusicBrainz id.
 * @param isReadingTracks - Whether to read its releases' tracks too, as a request needs and a page
 *   does not.
 * @returns What a request keeps of it, or null where MusicBrainz does not know it or cannot be
 *   asked.
 */
const describeAlbumForRequest = async (
  web: MusicWeb,
  musicBrainzId: string,
  isReadingTracks = false,
): Promise<RequestCatalogue | null> => {
  const [group, tracklists] = await Promise.all([
    readAlbumGroup(web, musicBrainzId),
    isReadingTracks
      ? readTracklists(web, { releaseGroup: musicBrainzId })
      : Promise.resolve(new Map<string, Tracklist>()),
  ]);

  if (group === null) {
    return null;
  }

  const [counted = catalogueAlbumOf(group)] = isReadingTracks
    ? withTracklists([catalogueAlbumOf(group)], tracklists)
    : [];
  const tracks = tracklists.get(musicBrainzId)?.tracks;
  const album = tracks === undefined ? counted : { ...counted, tracks: [...tracks] };

  return {
    title: album.title,
    year: album.firstReleased === null ? null : Number(album.firstReleased.slice(0, 4)),
    aliases: [],
    overview: group.disambiguation === '' ? null : group.disambiguation,
    posterUrl: releaseGroupCoverUrl(album.id, {
      title: album.title,
      artist: creditedArtistOf(group),
      type: album.type,
    }),
    runtimeMinutes: null,
    releaseDates: { theatrical: null, digital: null, physical: null },
    episodes: [],
    isEnded: false,
    artist: creditedArtistOf(group),
    albums: [album],
  };
};

export { describeAlbumForRequest };
