import { useQuery } from '@tanstack/react-query';
import { Globe as GlobeIcon, Radio as RadioIcon } from '@keyline-icons/react';
import { Icon } from '@ValenceUI/Icon';
import { Logo } from '@ValenceUI/Logo';
import { albumArtworkUrl } from '@ValenceClient/music/fetchMusic';
import { musicQueries } from '@ValenceClient/query/musicQueries';
import { pictureOf } from '@ValenceScreens/components/ArtistShelf/ArtistShelf';
import { MusicArtwork } from '@ValenceScreens/components/MusicArtwork/MusicArtwork';
import { artworkColourOf } from '@ValenceScreens/library/artworkColourOf';
import type { MixArtworkProps } from './MixArtwork.types';
import { say } from '@ValenceI18n/say';

const FRAME =
  '@container relative flex aspect-square w-full flex-col overflow-hidden rounded-xl bg-[var(--card-shell,var(--surface-raised))] p-[3.5cqi]';

/**
 * The picture Valence makes for a mix out of the artists in it, on a solid card. A station fans
 * three of its artists out like a hand of cards over a glow in the mix's colour, with who it is named
 * for and a radio mark beneath; any other mix sets its main artist's picture in a frame with a
 * caption under it: a dot in the mix's colour, its name, and a daily mix's number. The colour comes
 * from the mix, so each one stays recognisable from day to day. A mix that reaches beyond the
 * library wears a globe in the picture's corner, so it is told at a glance from one made only of
 * what is there.
 *
 * @param mix - The mix.
 * @param number - Which daily mix this is, counting from one.
 * @param reachesBeyond - Whether the mix holds songs the library does not have.
 */
const MixArtwork = ({ mix, number = 1, reachesBeyond = false }: MixArtworkProps) => {
  const artists = useQuery(musicQueries.artists());
  const colour = artworkColourOf(mix.id);
  const label = mix.title;

  const pictures = mix.faces.map((face) => {
    const artist = artists.data?.find((one) => one.id === face.id);
    const own = artist === undefined ? null : pictureOf(artist);

    return {
      id: face.id,
      name: face.name,
      src: face.pictureUrl ?? own ?? (face.albumId === null ? null : albumArtworkUrl(face.albumId)),
    };
  });
  const firstAlbum = mix.coverAlbumIds[0];
  const lead =
    pictures[0]?.src ??
    (firstAlbum === undefined ? (mix.coverUrls[0] ?? null) : albumArtworkUrl(firstAlbum));
  const beyond = reachesBeyond ? (
    <span
      aria-hidden
      className="absolute end-[3cqi] top-[3cqi] flex size-[10cqi] items-center justify-center rounded-full bg-shade/60 text-on-scrim backdrop-blur-sm"
    >
      <Icon of={GlobeIcon} className="size-[60%]" />
    </span>
  ) : null;

  if (mix.kind === 'station' || mix.kind === 'radio') {
    const [first, second, third] = pictures;
    const fanned = [
      { face: second, place: 'start-[10%] top-[16%] w-[40%] -rotate-[9deg]' },
      { face: third, place: 'end-[10%] top-[16%] w-[40%] rotate-[9deg]' },
      { face: first, place: 'left-1/2 top-[6%] z-10 w-[50%] -translate-x-1/2' },
    ];

    return (
      <span role="img" aria-label={label} className={FRAME}>
        <span
          aria-hidden
          className="pointer-events-none absolute inset-0 opacity-45"
          style={{
            backgroundImage: `radial-gradient(ellipse 75% 55% at 50% 38%, ${colour}, transparent 72%)`,
          }}
        />

        <span className="relative block min-h-0 flex-1">
          {fanned.map(({ face, place }, at) =>
            face === undefined ? null : (
              <span
                key={`${face.id}-${at.toString()}`}
                className={`absolute block overflow-hidden rounded-[3cqi] shadow-[var(--shadow-raised)] ${place}`}
              >
                <MusicArtwork src={face.src} label={face.name} className="w-full" />
              </span>
            ),
          )}
        </span>

        <span className="relative flex items-center gap-[2.5cqi] pt-[2cqi]">
          <span
            className="flex size-[9cqi] shrink-0 items-center justify-center rounded-full text-shade"
            style={{ backgroundColor: colour }}
          >
            <Icon of={RadioIcon} className="size-[60%]" />
          </span>
          <span className="flex min-w-0 flex-col">
            <span className="truncate text-[7.5cqi] font-semibold leading-tight text-text">
              {mix.title}
            </span>
            <span className="truncate text-[5cqi] leading-tight text-text-muted">
              {say('screens.mixArtwork.station')}
            </span>
          </span>
        </span>
      </span>
    );
  }

  return (
    <span role="img" aria-label={label} className={FRAME}>
      <span className="relative block min-h-0 flex-1 overflow-hidden rounded-[3cqi]">
        <MusicArtwork src={lead} label={label} className="absolute inset-0 w-full" />
        {beyond}
      </span>

      <span className="flex items-center gap-[2.5cqi] pt-[3cqi]">
        <span className="size-[3.5cqi] shrink-0 rounded-full" style={{ backgroundColor: colour }} />
        <span className="min-w-0 flex-1 truncate text-[7cqi] font-semibold leading-tight text-text">
          {mix.kind === 'daily' ? say('screens.mixArtwork.dailyMix') : mix.title}
        </span>
        {mix.kind === 'daily' ? (
          <span
            className="text-[7cqi] font-bold leading-tight tabular-nums"
            style={{ color: colour }}
          >
            {number.toString().padStart(2, '0')}
          </span>
        ) : (
          <span className="flex h-[5cqi] shrink-0 text-text-muted">
            <Logo isCurrentColour className="h-full" />
          </span>
        )}
      </span>
    </span>
  );
};

MixArtwork.displayName = 'MixArtwork';

export { MixArtwork };
