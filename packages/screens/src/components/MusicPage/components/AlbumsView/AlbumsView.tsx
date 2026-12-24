import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  ArrowDownWideNarrow as SortIcon,
  Record as RecordIcon,
  Search as SearchIcon,
} from '@keyline-icons/react';
import { EmptyState } from '@ValenceLabs/core/components/EmptyState/EmptyState';
import { ButtonGroup } from '@ValenceLabs/core/components/ButtonGroup/ButtonGroup';
import { Field } from '@ValenceLabs/core/components/Field/Field';
import { Input } from '@ValenceLabs/core/components/Input/Input';
import { MusicMenuButton } from '@ValenceScreens/components/MusicMenuButton/MusicMenuButton';
import { sayCount } from '@ValenceI18n/sayCount';
import { Skeleton } from '@ValenceLabs/core/components/Skeleton/Skeleton';
import { musicQueries } from '@ValenceClient/query/musicQueries';
import { AlbumShelf } from '@ValenceScreens/components/AlbumShelf/AlbumShelf';
import { MUSIC_LANES } from '@ValenceScreens/music/musicLanes';
import { useLightTheMusic } from '@ValenceScreens/music/useLightTheMusic';
import type { AlbumOrder } from '@ValenceClient/music/fetchMusic';
import { say } from '@ValenceI18n/say';
import { MusicTopBar } from '@ValenceScreens/components/MusicTopBar/MusicTopBar';
import { ErrorState } from '@ValenceLabs/core/components/ErrorState/ErrorState';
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
 * looking for one by, narrowed to the titles and artists that hold what they type.
 *
 * @param onlyCompilations - Whether only compilations are shown, the albums of many artists.
 */
const AlbumsView = ({ onlyCompilations = false }: AlbumsViewProps) => {
  const [order, setOrder] = useState<AlbumOrder>('recent');
  const [typed, setTyped] = useState('');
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
      <ErrorState
        title={say('common.yourAlbumsCouldNotBeRead')}
        tryingAgain={albums.isFetching}
        onTryAgain={() => {
          void albums.refetch();
        }}
      />
    );
  }

  const found = albums.data;

  if (found.length === 0) {
    return (
      <EmptyState
        icon={RecordIcon}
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
        size="page"
      />
    );
  }

  const wanted = typed.trim().toLocaleLowerCase();
  const shown = found.filter(
    (album) =>
      wanted === '' ||
      album.title.toLocaleLowerCase().includes(wanted) ||
      album.artist.name.toLocaleLowerCase().includes(wanted),
  );

  return (
    <div className="flex flex-col gap-6 pb-12">
      <MusicTopBar count={sayCount('common.count.albums', shown.length)}>
        <Field
          label={say('screens.musicPage.albumsView.searchTheAlbums')}
          hideLabel
          className="w-full sm:w-64 sm:flex-none"
        >
          <Input
            type="search"
            size="sm"
            icon={SearchIcon}
            value={typed}
            placeholder={say('screens.musicPage.albumsView.titleOrArtist')}
            onValueChange={setTyped}
          />
        </Field>
        <ButtonGroup
          label={say('screens.musicPage.albumsView.howTheAlbumsAreShown')}
          variant="secondary"
        >
          <MusicMenuButton
            label={say('common.putTheAlbumsInOrderBy')}
            icon={SortIcon}
            shows={ORDERS.find((one) => one.id === order)?.label ?? ''}
            choices={[
              {
                label: say('common.order'),
                value: order,
                options: ORDERS,
                onChange: (id) => {
                  if (isOrder(id)) {
                    setOrder(id);
                  }
                },
              },
            ]}
          />
        </ButtonGroup>
      </MusicTopBar>
      {shown.length === 0 ? (
        <EmptyState icon={SearchIcon} title={say('common.nothingMatchesThat')} />
      ) : (
        <AlbumShelf
          heading={
            onlyCompilations
              ? say('client.requests.releaseTypeNames.compilations')
              : say('common.albums')
          }
          layout="page"
          albums={shown}
        />
      )}
    </div>
  );
};

AlbumsView.displayName = 'AlbumsView';

export { AlbumsView };
