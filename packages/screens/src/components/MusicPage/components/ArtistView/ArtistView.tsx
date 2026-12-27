import { useRef, useState } from 'react';
import { useReducedMotionConfig } from 'motion/react';
import { PluginPanels } from '@ValenceScreens/components/PluginPanels/PluginPanels';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Check as CheckIcon,
  MoreHorizontal as MoreHorizontalIcon,
  Plus as PlusIcon,
  User as UserIcon,
} from '@keyline-icons/react';
import {
  GitMerge as GitMergeFilledIcon,
  Wrench as WrenchFilledIcon,
} from '@keyline-icons/react/fill';
import { GroupedMenu } from '@ValenceScreens/components/GroupedMenu/GroupedMenu';
import { useWhatIMayDo } from '@ValenceClient/session/useWhatIMayDo';
import { CorrectionPicker } from '@ValenceScreens/components/AdminArea/components/CorrectionPicker/CorrectionPicker';
import { MusicMatchList } from '@ValenceScreens/components/AdminArea/components/MusicMatchList/MusicMatchList';
import { matchArtist } from '@ValenceClient/admin/matchArtist';
import { searchArtistMatches } from '@ValenceClient/admin/searchArtistMatches';
import { useMusicNavigation } from '@ValenceScreens/music/useMusicNavigation';
import { useStopsPreviewsOnLeaving } from '@ValenceClient/music/useStopsPreviewsOnLeaving';
import { useOpenByName } from '@ValenceScreens/music/useOpenByName';
import type { MusicCatalogueHit } from '@ValenceContracts/schemas/MediaRequest';
import { MergeArtistsDialog } from '@ValenceScreens/components/MusicPage/components/ArtistView/components/MergeArtistsDialog/MergeArtistsDialog';
import { AnimatedHeight } from '@ValenceLabs/core/components/AnimatedHeight/AnimatedHeight';
import { Button } from '@ValenceLabs/core/components/Button/Button';
import { ErrorState } from '@ValenceLabs/core/components/ErrorState/ErrorState';
import { EmptyState } from '@ValenceLabs/core/components/EmptyState/EmptyState';
import { Skeleton } from '@ValenceLabs/core/components/Skeleton/Skeleton';
import {
  albumArtworkUrl,
  artistImageUrl,
  artistBannerUrl,
  setArtistFollowed,
} from '@ValenceClient/music/fetchMusic';
import { artistWhileReading } from '@ValenceClient/music/artistWhileReading';
import { musicQueries } from '@ValenceClient/query/musicQueries';
import { MusicArtwork } from '@ValenceScreens/components/MusicArtwork/MusicArtwork';
import { MusicHeader } from '@ValenceScreens/components/MusicHeader/MusicHeader';
import { AlbumShelf } from '@ValenceScreens/components/AlbumShelf/AlbumShelf';
import { MusicShelf } from '@ValenceScreens/components/MusicShelf/MusicShelf';
import { TrackList } from '@ValenceScreens/components/TrackList/TrackList';
import { MissingSongDialog } from '@ValenceScreens/components/MissingSongDialog/MissingSongDialog';
import { Switch } from '@ValenceLabs/core/components/Switch/Switch';
import { mixTopSongs } from '@ValenceClient/music/mixTopSongs';
import { firstOfTheMix } from '@ValenceClient/music/firstOfTheMix';
import { useMayRequestMusic } from '@ValenceClient/requests/useMayRequestMusic';
import type { TrackListMissingSong } from '@ValenceScreens/components/TrackList/TrackList.types';
import type { PlaylistMissingSong } from '@ValenceContracts/schemas/Playlist';
import { useLightTheMusic } from '@ValenceScreens/music/useLightTheMusic';
import { MUSIC_LANES } from '@ValenceScreens/music/musicLanes';
import { useLoadedImage } from '@ValenceScreens/music/useLoadedImage';
import { useMusicPlayer } from '@ValenceClient/music/useMusicPlayer';
import { PlayAndShuffle } from '@ValenceScreens/components/MusicPage/components/PlayAndShuffle/PlayAndShuffle';
import { ArtistDiscography } from '@ValenceScreens/components/MusicPage/components/ArtistView/components/ArtistDiscography/ArtistDiscography';
import { ArtistStory } from '@ValenceScreens/components/MusicPage/components/ArtistView/components/ArtistStory/ArtistStory';
import type { ArtistViewProps } from './ArtistView.types';
import { say } from '@ValenceI18n/say';
import { sayCount } from '@ValenceI18n/sayCount';

const LEAST_TILES_WHILE_READING = 6;

const MOST_TILES_WHILE_READING = 12;

const SONGS_AT_FIRST = 10;

/**
 * An artist's page: their picture, a button to follow them, their most played songs on Deezer, ten
 * at first until all are asked for, the list easing open and shut and brought back into view as it
 * shuts, those the library lacks there to preview and ask for unless only the library's are wanted,
 * every album of theirs, and the ones they turn up on as a guest — which is what crediting each
 * track's artists separately is for. Where MusicBrainz knows the artist, the head
 * says how many of their albums the library holds, and the albums can be widened to everything they
 * have put out, the missing ones dimmed and there to ask for.
 *
 * @param artistId - The artist.
 */
const ArtistView = ({ artistId }: ArtistViewProps) => {
  const cache = useQueryClient();
  const asked = useQuery({
    ...musicQueries.artist(artistId),
    placeholderData: () => artistWhileReading(cache, artistId),
  });
  const { player } = useMusicPlayer();
  const [following, setFollowing] = useState<boolean | null>(null);
  const discography = useQuery(musicQueries.discography(artistId));
  const top = useQuery({
    ...musicQueries.topSongs(asked.data?.artist.name ?? ''),
    enabled: asked.data !== undefined && !asked.isPlaceholderData,
  });
  const [isLibraryOnly, setIsLibraryOnly] = useState(false);
  const [isAllOfIt, setIsAllOfIt] = useState(false);
  const songsSection = useRef<HTMLElement | null>(null);
  const prefersReducedMotion = useReducedMotionConfig();
  const [askingAbout, setAskingAbout] = useState<PlaylistMissingSong | null>(null);
  const mayRequestMusic = useMayRequestMusic();

  useStopsPreviewsOnLeaving();
  const openByName = useOpenByName();
  const releases = discography.data?.releases ?? [];
  const albumsOut = releases.filter((release) => release.type === 'album');
  const [isMerging, setIsMerging] = useState(false);
  const [isMatching, setIsMatching] = useState(false);
  const { open } = useMusicNavigation();
  const { may } = useWhatIMayDo();
  const detail = asked.data;
  const banner = useLoadedImage(artistBannerUrl(artistId));
  const picture =
    detail === undefined
      ? null
      : detail.artist.hasImage
        ? artistImageUrl(artistId)
        : detail.artist.imageAlbumId === null
          ? null
          : albumArtworkUrl(detail.artist.imageAlbumId);
  useLightTheMusic(banner ?? picture);

  if (asked.isError) {
    return (
      <ErrorState
        title={say('screens.musicPage.artistView.thisArtistCouldNotBeRead')}
        tryingAgain={asked.isFetching}
        onTryAgain={() => {
          void asked.refetch();
        }}
      />
    );
  }

  if (detail === undefined) {
    return (
      <div className={`flex flex-col gap-4 py-8 ${MUSIC_LANES.page}`}>
        <Skeleton
          label={say('screens.musicPage.artistView.readingTheArtist')}
          shape="round"
          className="size-48"
        />
        <Skeleton className="h-12 w-1/2" />
      </div>
    );
  }

  const { artist, albums, appearsOn, popular } = detail;
  const isFollowed = following ?? artist.isFavourite;
  const source = { kind: 'artist' as const, id: artist.id, name: artist.name };
  const mixed = mixTopSongs(popular, top.data?.songs ?? []);
  const songs = mixed.tracks;
  const listed = isLibraryOnly ? { tracks: songs, missing: [] } : mixed;
  const rowCount = listed.tracks.length + listed.missing.length;
  const shown = isAllOfIt ? listed : firstOfTheMix(listed, SONGS_AT_FIRST);
  const missing: TrackListMissingSong[] = shown.missing.map(({ before, song }) => ({
    key: `${song.title}-${String(song.album)}`,
    before,
    title: song.title,
    artist: artist.name,
    album: song.album,
    coverUrl: song.coverUrl,
    seconds: song.seconds,
    previewUrl: song.previewUrl,
    isRequested: song.isRequested === true,
    ...(song.album === null
      ? {}
      : {
          onAlbum: () => {
            openByName({ kind: 'album', album: song.album ?? '', artist: artist.name });
          },
        }),
    ...(mayRequestMusic
      ? {
          onChoose: () => {
            setAskingAbout({
              title: song.title,
              artist: artist.name,
              album: song.album,
              releaseId: null,
            });
          },
        }
      : {}),
  }));

  return (
    <article className="flex flex-col">
      <MusicHeader
        eyebrow={say('common.artist')}
        title={artist.name}
        backdrop={banner ?? picture}
        backdropLook={banner !== null || artist.hasImage ? 'sharp' : 'melted'}
        artwork={
          artist.hasImage ? undefined : (
            <MusicArtwork src={picture} label={artist.name} shape="round" className="w-full" />
          )
        }
        details={
          <span>
            {albumsOut.length === 0
              ? sayCount('common.count.albums', artist.albumCount)
              : say('common.ownedOfAlbumsInYourLibrary', {
                  owned: albumsOut.filter((release) => release.albumId !== null).length.toString(),
                  count: albumsOut.length.toString(),
                })}{' '}
            · {sayCount('common.count.songs', artist.trackCount)}
          </span>
        }
        actions={
          <>
            <PlayAndShuffle
              tracks={songs}
              source={source}
              playLabel={say('common.play')}
              shuffleLabel={say('common.shuffle')}
            />
            <Button
              variant="ghost"
              size="lg"
              icon={isFollowed ? CheckIcon : PlusIcon}
              label={isFollowed ? say('common.following') : say('common.follow')}
              pressed={isFollowed}
              onClick={() => {
                const next = !isFollowed;

                setFollowing(next);

                void setArtistFollowed(artist.id, next).then((agreed) => {
                  if (!agreed) {
                    setFollowing(!next);
                  }

                  void cache.invalidateQueries({ queryKey: musicQueries.artists(true).queryKey });
                  void cache.invalidateQueries({
                    queryKey: musicQueries.artist(artist.id).queryKey,
                  });
                });
              }}
            />
            {may('media.override') ? (
              <GroupedMenu
                label={say('common.moreForName', { name: artist.name })}
                icon={MoreHorizontalIcon}
                size="md"
                groups={[
                  {
                    items: [
                      {
                        id: 'match',
                        label: say('screens.adminArea.mediaTitlePage.fixMatch'),
                        icon: WrenchFilledIcon,
                        onChoose: () => {
                          setIsMatching(true);
                        },
                      },
                      {
                        id: 'merge',
                        label: say('screens.musicPage.artistView.mergeArtists'),
                        icon: GitMergeFilledIcon,
                        onChoose: () => {
                          setIsMerging(true);
                        },
                      },
                    ],
                  },
                ]}
              />
            ) : null}
          </>
        }
      />

      <div className="flex flex-col gap-12 pb-3">
        {asked.isPlaceholderData || top.isPending ? (
          <div className={`flex flex-col gap-2 ${MUSIC_LANES.tracks}`}>
            <Skeleton className="h-14 w-full" />
            <Skeleton className="h-14 w-full" />
            <Skeleton className="h-14 w-full" />
          </div>
        ) : songs.length === 0 && mixed.missing.length === 0 ? (
          <EmptyState
            icon={UserIcon}
            title={say('screens.musicPage.artistView.nothingOfTheirsYouCanHear')}
          />
        ) : (
          <section
            ref={songsSection}
            aria-label={say('common.songs2')}
            className={`flex flex-col gap-3 ${MUSIC_LANES.tracks}`}
          >
            <div className="flex items-center justify-between gap-4 px-3">
              <h2 className="text-lg font-semibold tracking-tight text-text">
                {say('common.songs2')}
              </h2>
              {mixed.missing.length === 0 ? null : (
                <Switch
                  label={say('screens.musicPage.artistView.onlySongsInYourLibrary')}
                  className="w-auto"
                  checked={isLibraryOnly}
                  onCheckedChange={() => {
                    setIsLibraryOnly(!isLibraryOnly);
                  }}
                />
              )}
            </div>
            <AnimatedHeight>
              <TrackList
                label={say('screens.musicPage.artistView.songsByName', { name: artist.name })}
                tracks={shown.tracks}
                missing={missing}
                showsArtwork
                showsAlbum={false}
                onPlay={(index) => {
                  player.play(songs, index, { source });
                }}
              />
            </AnimatedHeight>
            {rowCount > SONGS_AT_FIRST ? (
              <div className="flex px-3">
                <Button
                  variant="ghost"
                  size="sm"
                  tooltip={false}
                  morph={false}
                  className="text-muted"
                  onClick={() => {
                    const section = songsSection.current;

                    if (isAllOfIt && section !== null && section.getBoundingClientRect().top < 0) {
                      section.scrollIntoView({
                        block: 'start',
                        behavior: prefersReducedMotion === true ? 'auto' : 'smooth',
                      });
                    }

                    setIsAllOfIt(!isAllOfIt);
                  }}
                >
                  {isAllOfIt ? say('common.showFewer') : say('common.showAll')}
                </Button>
              </div>
            ) : null}
          </section>
        )}

        {discography.isPending ? (
          <MusicShelf
            heading={say('common.fullDiscography')}
            layout="grid"
            tiles={Array.from(
              {
                length: Math.min(
                  Math.max(albums.length, LEAST_TILES_WHILE_READING),
                  MOST_TILES_WHILE_READING,
                ),
              },
              (_unused, at) => ({
                key: at.toString(),
                tile:
                  at === 0 ? (
                    <Skeleton
                      label={say('common.fullDiscography')}
                      className="aspect-square w-full"
                    />
                  ) : (
                    <Skeleton className="aspect-square w-full" />
                  ),
              }),
            )}
          />
        ) : releases.length > 0 ? (
          <ArtistDiscography releases={releases} />
        ) : (
          <AlbumShelf
            heading={say('common.albums')}
            albums={albums}
            detailOf={(album) =>
              [
                album.year?.toString(),
                album.isCompilation ? say('common.compilation') : say('common.album'),
              ]
                .filter((part) => part !== undefined)
                .join(' · ')
            }
          />
        )}

        <AlbumShelf heading={say('common.appearsOn')} albums={appearsOn} />

        <ArtistStory artistId={artist.id} name={artist.name} />

        <PluginPanels on="artist" subjectId={artist.id} />
      </div>

      <CorrectionPicker<MusicCatalogueHit>
        title={isMatching ? say('screens.adminArea.mediaTitlePage.fixMatch') : null}
        detail={say('screens.musicPage.artistView.choosingOneInYourLibraryMerges')}
        searchLabel={say('screens.adminArea.askForMediaDialog.searchForAnArtist')}
        startingQuery={artist.name}
        search={searchArtistMatches}
        drawMatches={(matches, _busyId, choose) => (
          <MusicMatchList matches={matches} onChoose={choose} />
        )}
        keyOf={(match) => match.musicBrainzId}
        choose={async (match) => {
          const answer = await matchArtist(artist.id, match.musicBrainzId);

          if ('problem' in answer) {
            return answer.problem;
          }

          if (answer.artistId !== artist.id) {
            open({ kind: 'artist', id: answer.artistId });
          }

          return null;
        }}
        forget={async () => {
          const answer = await matchArtist(artist.id, null);

          return 'problem' in answer ? answer.problem : null;
        }}
        onChanged={() => {
          void cache.invalidateQueries({ queryKey: musicQueries.key });
        }}
        onClose={() => {
          setIsMatching(false);
        }}
      />

      <MergeArtistsDialog
        artist={isMerging ? artist : null}
        onClose={() => {
          setIsMerging(false);
        }}
      />
      <MissingSongDialog
        song={askingAbout}
        onClose={() => {
          setAskingAbout(null);
        }}
      />
    </article>
  );
};

ArtistView.displayName = 'ArtistView';

export { ArtistView };
