import { useQuery } from '@tanstack/react-query';
import { Globe as GlobeIcon } from '@keyline-icons/react';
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
  '@container relative block aspect-square w-full overflow-hidden rounded-xl bg-[var(--card-shell,var(--surface-raised))]';

const CORNERS = ['100% 100%', '0% 100%', '0% 30%', '100% 0%'] as const;

/**
 * The picture Valence makes for a mix, in the manner of Valence's wallpapers: a field of dots in
 * the mix's colour glowing in from one of the card's corners, the Valence mark in the other, and the
 * artists over it. A station shows three of its artists side by side with who it is named for
 * beneath; any other mix shows its main artist with its name, and a daily mix its number in the
 * mix's colour. The colour and the corner come from the mix, so each one stays recognisable from day
 * to day. A mix that reaches beyond the library wears a globe in the top corner, so it is told at a
 * glance from one made only of what is there.
 *
 * @param mix - The mix.
 * @param number - Which daily mix this is, counting from one.
 * @param reachesBeyond - Whether the mix holds songs the library does not have.
 */
const MixArtwork = ({ mix, number = 1, reachesBeyond = false }: MixArtworkProps) => {
  const artists = useQuery(musicQueries.artists());
  const colour = artworkColourOf(mix.id);
  const corner =
    CORNERS[[...mix.id].reduce((sum, letter) => sum + letter.charCodeAt(0), 0) % CORNERS.length];
  const label = mix.title;
  const isStation = mix.kind === 'station' || mix.kind === 'radio';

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
  const fade = `radial-gradient(circle at ${corner ?? CORNERS[0]}, black 0%, transparent 78%)`;

  return (
    <span role="img" aria-label={label} className={FRAME}>
      <span
        aria-hidden
        className="absolute inset-0 opacity-35"
        style={{ backgroundColor: colour, maskImage: fade, WebkitMaskImage: fade }}
      />
      <span
        aria-hidden
        className="absolute inset-0 bg-[length:2.6cqi_2.6cqi]"
        style={{
          backgroundImage: `radial-gradient(circle, ${colour} 0 32%, transparent 36%)`,
          maskImage: fade,
          WebkitMaskImage: fade,
        }}
      />

      <span className="absolute start-[6cqi] top-[6cqi] flex h-[6cqi] text-text">
        <Logo isCurrentColour className="h-full" />
      </span>

      {reachesBeyond ? (
        <span
          aria-hidden
          className="absolute end-[5cqi] top-[5cqi] flex size-[9cqi] items-center justify-center rounded-full bg-shade/60 text-on-scrim backdrop-blur-sm"
        >
          <Icon of={GlobeIcon} className="size-[60%]" />
        </span>
      ) : null}

      {isStation ? (
        <span className="absolute inset-x-[6cqi] top-[20cqi] flex justify-center">
          {pictures.slice(0, 3).map((face, at) => (
            <span
              key={`${face.id}-${at.toString()}`}
              className={`block w-[30cqi] overflow-hidden rounded-[3cqi] shadow-[var(--shadow-raised)] ring-[0.8cqi] ring-[var(--card-shell,var(--surface-raised))] ${at === 0 ? '' : '-ms-[6cqi]'} ${at === 1 ? 'z-10 -translate-y-[3cqi]' : ''}`}
            >
              <MusicArtwork src={face.src} label={face.name} className="w-full" />
            </span>
          ))}
        </span>
      ) : (
        <span className="absolute end-[6cqi] top-[6cqi] block w-[52cqi] overflow-hidden rounded-[4cqi] shadow-[var(--shadow-raised)]">
          <MusicArtwork src={lead} label={label} className="w-full" />
        </span>
      )}

      <span className="absolute inset-x-[6cqi] bottom-[6cqi] flex items-end justify-between gap-[3cqi]">
        <span className="flex min-w-0 flex-col">
          {isStation ? (
            <span className="truncate text-[5cqi] font-semibold uppercase tracking-[0.14em] text-text-muted">
              {say('screens.mixArtwork.station')}
            </span>
          ) : null}
          <span className="line-clamp-2 text-[10cqi] font-bold leading-[1.02] tracking-[-0.02em] text-text">
            {mix.kind === 'daily' ? say('screens.mixArtwork.dailyMix') : mix.title}
          </span>
        </span>
        {mix.kind === 'daily' ? (
          <span
            className="text-[16cqi] font-bold leading-none tracking-[-0.04em] tabular-nums"
            style={{ color: colour }}
          >
            {number.toString().padStart(2, '0')}
          </span>
        ) : null}
      </span>
    </span>
  );
};

MixArtwork.displayName = 'MixArtwork';

export { MixArtwork };
