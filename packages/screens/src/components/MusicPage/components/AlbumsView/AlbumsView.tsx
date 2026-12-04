import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Record as RecordIcon } from '@keyline-icons/react';
import { NothingHere } from '@ValenceUI/NothingHere';
import { SegmentedRow } from '@ValenceUI/SegmentedRow';
import { Skeleton } from '@ValenceUI/Skeleton';
import { musicQueries } from '@ValenceClient/query/musicQueries';
import { AlbumShelf } from '@ValenceScreens/components/AlbumShelf/AlbumShelf';
import { MUSIC_LANES } from '@ValenceScreens/music/musicLanes';
import { useLightTheMusic } from '@ValenceScreens/music/useLightTheMusic';
import type { AlbumOrder } from '@ValenceClient/music/fetchMusic';
import { say } from '@ValenceI18n/say';
import { CouldNotRead } from '@ValenceUI/CouldNotRead';
import type { AlbumsViewProps } from './AlbumsView.types';

const ORDERS = [
  { id: 'recent', label: say('common.recentlyAdded') },
  { id: 'title', label: say('common.aZ') },
  { id: 'year', label: say('common.year') },
] as const;

/**
 * Whether a choice is one of the orders albums can be put in.
 *
 * @param id - The choice.
 * @returns Whether it is an order.
 */
const isOrder = (id: string): id is AlbumOrder => ORDERS.some((order) => order.id === id);

/**
 * Every album in the library, or only its compilations, as a grid, in whichever order somebody is
 * looking for one by.
 *
 * @param onlyCompilations - Whether only compilations are shown, the albums of many artists.
 */
const AlbumsView = ({ onlyCompilations = false }: AlbumsViewProps) => {
  const [order, setOrder] = useState<AlbumOrder>('recent');
  const albums = useQuery(musicQueries.albums(order, onlyCompilations));

  useLightTheMusic(null);

  if (albums.isPending) {
    return (
      <div className={`py-8 ${MUSIC_LANES.page}`}>
        <Skeleton
          label={say('screens.musicPage.albumsView.readingYourAlbums')}
          className="h-64 w-full"
        />
      </div>
    );
  }

  if (albums.isError) {
    return (
      <CouldNotRead
        said={say('common.yourAlbumsCouldNotBeRead')}
        isTryingAgain={albums.isFetching}
        onTryAgain={() => {
          void albums.refetch();
        }}
      />
    );
  }

  const found = albums.data;

  if (found.length === 0) {
    return (
      <NothingHere
        of={RecordIcon}
        title={
          onlyCompilations
            ? say('screens.musicPage.albumsView.noCompilationsYet')
            : say('common.noAlbumsYet')
        }
        detail={
          onlyCompilations
            ? say('screens.musicPage.albumsView.compilationsAreAlbumsOfManyArtists')
            : say('common.onceAMusicLibraryHasBeen')
        }
        fills
      />
    );
  }

  return (
    <div className="pt-6 pb-12">
      <AlbumShelf
        heading={
          onlyCompilations
            ? say('client.requests.releaseTypeNames.compilations')
            : say('common.albums')
        }
        layout="grid"
        albums={found}
        action={
          <SegmentedRow
            label={say('common.putTheAlbumsInOrderBy')}
            size="sm"
            items={ORDERS}
            value={order}
            onSelect={(id) => {
              if (isOrder(id)) {
                setOrder(id);
              }
            }}
          />
        }
      />
    </div>
  );
};

AlbumsView.displayName = 'AlbumsView';

export { AlbumsView };
