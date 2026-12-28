import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  ArrowDownWideNarrow as SortIcon,
  Search as SearchIcon,
  User as UserIcon,
  Users as UsersIcon,
} from '@keyline-icons/react';
import { EmptyState } from '@ValenceLabs/core/components/EmptyState/EmptyState';
import { ButtonGroup } from '@ValenceLabs/core/components/ButtonGroup/ButtonGroup';
import { Field } from '@ValenceLabs/core/components/Field/Field';
import { Input } from '@ValenceLabs/core/components/Input/Input';
import { MusicMenuButton } from '@ValenceScreens/components/MusicMenuButton/MusicMenuButton';
import { sayCount } from '@ValenceI18n/sayCount';
import { Skeleton } from '@ValenceLabs/core/components/Skeleton/Skeleton';
import { musicQueries } from '@ValenceClient/query/musicQueries';
import { ArtistShelf } from '@ValenceScreens/components/ArtistShelf/ArtistShelf';
import { MUSIC_LANES } from '@ValenceScreens/music/musicLanes';
import { useLightTheMusic } from '@ValenceScreens/music/useLightTheMusic';
import type { ArtistOrder } from '@ValenceClient/music/fetchMusic';
import { say } from '@ValenceI18n/say';
import { MusicTopBar } from '@ValenceScreens/components/MusicTopBar/MusicTopBar';
import { ErrorState } from '@ValenceLabs/core/components/ErrorState/ErrorState';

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
 * those whose music was added latest first, narrowed to the names that hold what they type.
 */
const ArtistsView = () => {
  const [isFollowedOnly, setIsFollowedOnly] = useState(false);
  const [order, setOrder] = useState<ArtistOrder>('title');
  const [typed, setTyped] = useState('');
  const artists = useQuery(musicQueries.artists(isFollowedOnly, order));

  useLightTheMusic(null);

  const which = (
    <>
      <Field
        label={say('screens.musicPage.mergeArtistsDialog.searchArtists')}
        hideLabel
        className="w-full sm:w-64 sm:flex-none"
      >
        <Input
          type="search"
          size="sm"
          icon={SearchIcon}
          value={typed}
          placeholder={say('screens.musicPage.mergeArtistsDialog.searchArtists')}
          onValueChange={setTyped}
        />
      </Field>
      <ButtonGroup label={say('common.whichArtistsToShow')} variant="secondary">
        <MusicMenuButton
          label={say('common.whichArtistsToShow')}
          icon={UsersIcon}
          shows={isFollowedOnly ? say('common.following') : say('common.everyone')}
          choices={[
            {
              label: say('common.show'),
              value: isFollowedOnly ? 'followed' : 'all',
              options: WHICH,
              onChange: (id) => {
                setIsFollowedOnly(id === 'followed');
              },
            },
          ]}
        />
        <MusicMenuButton
          label={say('screens.musicPage.artistsView.sortArtistsBy')}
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
    </>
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
      <div className="flex flex-col gap-6 pb-12">
        <MusicTopBar>{which}</MusicTopBar>
        <ErrorState
          title={say('common.yourArtistsCouldNotBeRead')}
          tryingAgain={artists.isFetching}
          onTryAgain={() => {
            void artists.refetch();
          }}
        />
      </div>
    );
  }

  const found = artists.data;
  const wanted = typed.trim().toLocaleLowerCase();
  const shown = found.filter(
    (artist) => wanted === '' || artist.name.toLocaleLowerCase().includes(wanted),
  );

  return (
    <div className="flex flex-col gap-6 pb-12">
      <MusicTopBar count={sayCount('common.count.artists', shown.length)}>{which}</MusicTopBar>
      {found.length > 0 && shown.length === 0 ? (
        <EmptyState icon={SearchIcon} title={say('common.nothingMatchesThat')} />
      ) : found.length === 0 ? (
        <>
          <EmptyState
            icon={UserIcon}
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
        <ArtistShelf heading={say('common.artists')} layout="page" artists={shown} />
      )}
    </div>
  );
};

ArtistsView.displayName = 'ArtistsView';

export { ArtistsView };
