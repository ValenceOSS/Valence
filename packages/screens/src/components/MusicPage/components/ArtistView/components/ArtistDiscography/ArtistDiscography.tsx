import { useState } from 'react';
import { Button } from '@ValenceUI/Button';
import { FilterBar } from '@ValenceUI/FilterBar';
import { RELEASE_TYPES } from '@ValenceContracts/schemas/MediaRequest';
import { RELEASE_TYPE_NAMES } from '@ValenceClient/requests/RELEASE_TYPE_NAMES';
import { useMayRequestMusic } from '@ValenceClient/requests/useMayRequestMusic';
import { MusicArtwork } from '@ValenceScreens/components/MusicArtwork/MusicArtwork';
import { MusicShelf } from '@ValenceScreens/components/MusicShelf/MusicShelf';
import { MusicTile } from '@ValenceScreens/components/MusicTile/MusicTile';
import { useMusicNavigation } from '@ValenceScreens/music/useMusicNavigation';
import { usePlace } from '@ValenceScreens/navigation/usePlace';
import type { DiscographyRelease } from '@ValenceContracts/schemas/ArtistDiscography';
import type { FilterGroup } from '@ValenceUI/FilterMenu.types';
import type { ArtistDiscographyProps } from './ArtistDiscography.types';
import { say } from '@ValenceI18n/say';

/**
 * Whether a release passes the filters chosen: in the library or missing from it, and of the types
 * chosen, where any are.
 *
 * @param release - The release.
 * @param chosen - The filters chosen.
 * @returns Whether it is shown.
 */
const isShown = (release: DiscographyRelease, chosen: ReadonlySet<string>): boolean => {
  const types = [...chosen].filter((id) => id.startsWith('type:'));

  return (
    (!chosen.has('owned') || release.albumId !== null) &&
    (!chosen.has('missing') || release.albumId === null) &&
    (types.length === 0 || types.includes(`type:${release.type ?? ''}`))
  );
};

/**
 * Everything an artist has put out, newest first, in place of the albums the library holds: those
 * in the library marked so and opening as ever, the rest dimmed and opening the page for asking for
 * them — with a button to ask straight away, for somebody who may. It can be narrowed to what is in
 * the library or missing from it and to kinds of release, and starts at the albums, since an artist
 * with years of singles and live recordings would otherwise bury them.
 *
 * @param releases - Everything the artist has put out.
 * @param onLibraryOnly - Told to go back to the albums in the library.
 */
const ArtistDiscography = ({ releases, onLibraryOnly }: ArtistDiscographyProps) => {
  const { open } = useMusicNavigation();
  const { go } = usePlace();
  const mayRequestMusic = useMayRequestMusic();
  const kinds = RELEASE_TYPES.filter((type) => releases.some((release) => release.type === type));
  const [chosen, setChosen] = useState<ReadonlySet<string>>(
    () => new Set(kinds.includes('album') ? ['type:album'] : []),
  );
  const shown = releases.filter((release) => isShown(release, chosen));
  const groups: FilterGroup[] = [
    {
      name: say('screens.musicPage.artistDiscography.inTheLibrary'),
      isSingle: true,
      options: [
        { id: 'owned', label: say('screens.musicPage.artistDiscography.inYourLibrary') },
        { id: 'missing', label: say('screens.musicPage.artistDiscography.missing') },
      ],
    },
    {
      name: say('screens.musicPage.artistDiscography.kind'),
      options: kinds.map((type) => ({ id: `type:${type}`, label: RELEASE_TYPE_NAMES[type].label })),
    },
  ];

  const ask = (release: DiscographyRelease) => {
    go({ asking: `album:${release.id}` });
  };

  return (
    <MusicShelf
      heading={say('screens.musicPage.artistDiscography.fullDiscography')}
      layout="grid"
      count={shown.length}
      action={
        <div className="flex flex-wrap items-center justify-end gap-2">
          <FilterBar
            label={say('screens.musicPage.artistDiscography.filterTheDiscography')}
            groups={groups}
            selected={chosen}
            onChange={setChosen}
          />
          <Button variant="secondary" size="sm" onClick={onLibraryOnly}>
            {say('screens.musicPage.artistDiscography.libraryOnly')}
          </Button>
        </div>
      }
      tiles={shown.map((release) => {
        const { albumId } = release;

        return {
          key: release.id,
          tile: (
            <MusicTile
              title={release.title}
              detail={[
                release.year?.toString(),
                release.type === null ? undefined : RELEASE_TYPE_NAMES[release.type].one,
              ]
                .filter((part) => part !== undefined)
                .join(' · ')}
              artwork={
                <div className={albumId === null ? 'opacity-55' : undefined}>
                  <MusicArtwork src={release.coverUrl} label={release.title} className="w-full" />
                </div>
              }
              {...(albumId === null
                ? {}
                : { badge: say('screens.musicPage.artistDiscography.inYourLibrary') })}
              onOpen={() => {
                if (albumId === null) {
                  ask(release);
                } else {
                  open({ kind: 'album', id: albumId });
                }
              }}
              {...(albumId === null && mayRequestMusic
                ? {
                    onRequest: () => {
                      ask(release);
                    },
                  }
                : {})}
            />
          ),
        };
      })}
    />
  );
};

ArtistDiscography.displayName = 'ArtistDiscography';

export { ArtistDiscography };
