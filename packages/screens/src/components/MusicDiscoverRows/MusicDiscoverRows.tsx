import { Fragment } from 'react';
import type { ReactNode } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Button } from '@ValenceUI/Button';
import { requestsQueries } from '@ValenceClient/query/requestsQueries';
import { useMusicPreferences } from '@ValenceClient/music/useMusicPreferences';
import { AskableMusicTile } from '@ValenceScreens/components/RequestsPage/components/AskableMusicTile/AskableMusicTile';
import { MusicShelf } from '@ValenceScreens/components/MusicShelf/MusicShelf';
import { useMusicNavigation } from '@ValenceScreens/music/useMusicNavigation';
import type { CatalogueTitle } from '@ValenceContracts/schemas/CatalogueTitle';
import type { MusicDiscoverRow, MusicDiscoverRowsProps } from './MusicDiscoverRows.types';
import { describeMusicHomeSection } from '@ValenceScreens/music/describeMusicHomeSection';
import { nameTheDay } from '@ValenceClient/calendar/nameTheDay';
import { say } from '@ValenceI18n/say';

const ON_A_ROW = 20;

const EVERY_ROW: readonly MusicDiscoverRow[] = ['trendingArtists', 'popularAlbums', 'releases'];

/**
 * The rows of music from beyond the library: the artists people are listening to most, the albums
 * people are listening to most, each with a way to see the whole chart, and the records the artists
 * in the library have just put out or have on the way. A row with nothing in it is left out, as is
 * every row where music cannot be asked for. An artist or album that can be asked for says where it
 * stands with this server. The charts are those of the profile's country, or else the server's, and
 * each row says in a line under its heading what it holds.
 *
 * @param onAsk - Told what was chosen, in the form the address knows it by.
 * @param rows - Which rows to draw, in the order to draw them; all three unless told otherwise.
 */
const MusicDiscoverRows = ({ onAsk, rows = EVERY_ROW }: MusicDiscoverRowsProps) => {
  const { open } = useMusicNavigation();
  const { preferences } = useMusicPreferences();
  const country = preferences?.homeCountry ?? null;
  const artists = useQuery({
    ...requestsQueries.musicChart('artist', 0, country),
    enabled: rows.includes('trendingArtists'),
  });
  const albums = useQuery({
    ...requestsQueries.musicChart('album', 0, country),
    enabled: rows.includes('popularAlbums'),
  });
  const releases = useQuery({
    ...requestsQueries.musicReleases(),
    enabled: rows.includes('releases'),
  });
  const comingOut = releases.data?.releases ?? [];
  const today = new Date().toISOString().slice(0, 10);

  const showAll = (chart: 'album' | 'artist', what: string) => (
    <Button
      variant="subtle"
      size="none"
      label={say('screens.musicPage.musicHome.seeAllWhat', { what })}
      hasTooltip={false}
      className="text-sm"
      onClick={() => {
        open({ kind: 'chart', chart });
      }}
    >
      {say('phone.anArtist.showAll')}
    </Button>
  );

  const tilesOf = (titles: readonly CatalogueTitle[]) =>
    titles.slice(0, ON_A_ROW).map((title) => ({
      key: title.id,
      tile: <AskableMusicTile title={title} onAsk={onAsk} />,
    }));

  const drawn: Record<MusicDiscoverRow, ReactNode> = {
    trendingArtists:
      (artists.data?.titles ?? []).length === 0 ? null : (
        <MusicShelf
          about={describeMusicHomeSection('trendingArtists').about}
          reach="beyond"
          heading={say('screens.musicPage.musicChartView.trendingArtists')}
          action={showAll('artist', say('screens.musicPage.musicChartView.trendingArtists'))}
          tiles={tilesOf(artists.data?.titles ?? [])}
        />
      ),
    popularAlbums:
      (albums.data?.titles ?? []).length === 0 ? null : (
        <MusicShelf
          about={describeMusicHomeSection('popularAlbums').about}
          reach="beyond"
          heading={say('server.catalogue.discoverShelves.popularAlbums')}
          action={showAll('album', say('server.catalogue.discoverShelves.popularAlbums'))}
          tiles={tilesOf(albums.data?.titles ?? [])}
        />
      ),
    releases:
      comingOut.length === 0 ? null : (
        <MusicShelf
          about={describeMusicHomeSection('releases').about}
          reach="beyond"
          heading={say('screens.musicDiscover.recentAndUpcomingReleases')}
          tiles={comingOut.map((release) => ({
            key: release.title.id,
            tile: (
              <AskableMusicTile
                title={release.title}
                onAsk={onAsk}
                badge={
                  release.isOut
                    ? say('screens.musicDiscover.outNow')
                    : say('server.catalogue.discoverShelves.comingSoon')
                }
                detail={[
                  release.title.subtitle,
                  release.isOut ? null : nameTheDay(release.date, today),
                ]
                  .filter((part) => part !== null)
                  .join(' · ')}
              />
            ),
          }))}
        />
      ),
  };

  return (
    <>
      {rows.map((row) => (
        <Fragment key={row}>{drawn[row]}</Fragment>
      ))}
    </>
  );
};

MusicDiscoverRows.displayName = 'MusicDiscoverRows';

export { MusicDiscoverRows };
