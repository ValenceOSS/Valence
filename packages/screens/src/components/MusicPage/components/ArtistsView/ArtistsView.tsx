import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { User as UserIcon } from '@keyline-icons/react';
import { NothingHere } from '@ValenceUI/NothingHere';
import { SegmentedRow } from '@ValenceUI/SegmentedRow';
import { Skeleton } from '@ValenceUI/Skeleton';
import { musicQueries } from '@ValenceClient/query/musicQueries';
import { ArtistShelf } from '@ValenceScreens/components/ArtistShelf/ArtistShelf';
import { MUSIC_LANES } from '@ValenceScreens/music/musicLanes';
import { useLightTheMusic } from '@ValenceScreens/music/useLightTheMusic';
import type { ArtistOrder } from '@ValenceClient/music/fetchMusic';
import { say } from '@ValenceI18n/say';
import { CouldNotRead } from '@ValenceUI/CouldNotRead';

const ORDERS = [
  { id: 'recent', label: say('common.recentlyAdded') },
  { id: 'title', label: say('common.aZ') },
] as const;

const WHICH = [
  { id: 'all', label: say('common.everyone') },
  { id: 'followed', label: say('common.following') },
] as const;

/**
 * Whether a choice is one of the orders artists can be put in.
 *
 * @param id - The choice.
 * @returns Whether it is an order.
 */
const isOrder = (id: string): id is ArtistOrder => ORDERS.some((order) => order.id === id);

/**
 * Every artist in the library as a grid of faces, or only the ones somebody follows, A to Z or
 * those whose music was added latest first.
 */
const ArtistsView = () => {
  const [isFollowedOnly, setIsFollowedOnly] = useState(false);
  const [order, setOrder] = useState<ArtistOrder>('title');
  const artists = useQuery(musicQueries.artists(isFollowedOnly, order));

  useLightTheMusic(null);

  const which = (
    <div className="flex flex-wrap items-center justify-end gap-2">
      <SegmentedRow
        label={say('screens.musicPage.artistsView.sortArtistsBy')}
        size="sm"
        items={ORDERS}
        value={order}
        onSelect={(id) => {
          if (isOrder(id)) {
            setOrder(id);
          }
        }}
      />
      <SegmentedRow
        label={say('common.whichArtistsToShow')}
        size="sm"
        items={WHICH}
        value={isFollowedOnly ? 'followed' : 'all'}
        onSelect={(id) => {
          setIsFollowedOnly(id === 'followed');
        }}
      />
    </div>
  );

  if (artists.isPending) {
    return (
      <div className={`py-8 ${MUSIC_LANES.page}`}>
        <Skeleton
          label={say('screens.musicPage.artistsView.readingYourArtists')}
          className="h-64 w-full"
        />
      </div>
    );
  }

  if (artists.isError) {
    return (
      <div className="flex flex-col gap-6 pt-6 pb-12">
        <div className={`flex justify-end ${MUSIC_LANES.page}`}>{which}</div>
        <CouldNotRead
          said={say('common.yourArtistsCouldNotBeRead')}
          isTryingAgain={artists.isFetching}
          onTryAgain={() => {
            void artists.refetch();
          }}
        />
      </div>
    );
  }

  const found = artists.data;

  return (
    <div className="flex flex-col gap-6 pt-6 pb-12">
      {found.length === 0 ? (
        <>
          <div className={`flex justify-end ${MUSIC_LANES.page}`}>{which}</div>
          <NothingHere
            of={UserIcon}
            title={
              isFollowedOnly ? say('common.notFollowingAnybodyYet') : say('common.noArtistsYet')
            }
            detail={
              isFollowedOnly
                ? say('common.followAnArtistFromTheirPage')
                : say('common.onceAMusicLibraryHasBeen2')
            }
          />
        </>
      ) : (
        <ArtistShelf heading={say('common.artists')} layout="grid" artists={found} action={which} />
      )}
    </div>
  );
};

ArtistsView.displayName = 'ArtistsView';

export { ArtistsView };
