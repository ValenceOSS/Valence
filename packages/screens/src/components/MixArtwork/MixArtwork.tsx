import { Globe as GlobeIcon } from "@keyline-icons/react";
import { Icon } from "@ValenceLabs/core/components/Icon/Icon";
import { Logo } from "@ValenceLabs/core/components/Logo/Logo";
import { albumArtworkUrl } from "@ValenceClient/music/fetchMusic";
import { MusicArtwork } from "@ValenceScreens/components/MusicArtwork/MusicArtwork";
import { useMixFaces } from "@ValenceScreens/music/useMixFaces";
import { useCardInks } from "@ValenceScreens/music/useCardInks";
import { cn } from "@ValenceLabs/core/functions/cn";
import { artworkColourOf } from "@ValenceScreens/library/artworkColourOf";
import type { MixArtworkProps } from "@ValenceScreens/components/MixArtwork/MixArtwork.types";
import { t } from "@ValenceI18n/t";

const FRAME =
  "@container relative block aspect-square w-full overflow-hidden rounded-xl bg-[color-mix(in_oklab,var(--color-text)_11%,var(--color-surface))]";

const INK = {
  light: "text-on-scrim drop-shadow-[var(--shadow-legible)]",
  dark: "text-shade",
} as const;

const FADE_DOWN = {
  light:
    "bg-[linear-gradient(to_bottom,color-mix(in_oklab,var(--color-shade)_45%,transparent),transparent)]",
  dark: "bg-[linear-gradient(to_bottom,color-mix(in_oklab,var(--color-on-scrim)_55%,transparent),transparent)]",
} as const;

const FADE_UP = {
  light:
    "bg-[linear-gradient(to_top,color-mix(in_oklab,var(--color-shade)_60%,transparent),transparent)]",
  dark: "bg-[linear-gradient(to_top,color-mix(in_oklab,var(--color-on-scrim)_70%,transparent),transparent)]",
} as const;

/**
 * A mix's name without the word mix at its end, since the card already says mix in its corner.
 *
 * @param title - The mix's name.
 * @returns The name, less a closing mix where it has one.
 */
const withoutMix = (title: string): string => {
  const word = ` ${t("screens.mixArtwork.mix")}`;

  return title.toLocaleLowerCase().endsWith(word.toLocaleLowerCase()) && title.length > word.length
    ? title.slice(0, -word.length)
    : title;
};

const CORNERS = ["100% 100%", "0% 100%", "0% 30%", "100% 0%"] as const;

/**
 * The picture Valence makes for a mix. A station is drawn in the manner of Valence's wallpapers: a
 * field of dots in its colour glowing in from one corner, the Valence mark, radio in the other top
 * corner, three of its artists side by side in white rings, and its first artist's name. Any other
 * mix is its main artist's picture across the whole card, with the mark, the word mix and its name
 * written over it in light or dark letters, whichever reads better over that part of the picture;
 * a daily mix adds its number. The colour and corner come from the mix, so a station stays
 * recognisable from day to day. A mix that reaches beyond the library wears a globe beside its
 * badge, so it is told at a glance from one made only of what is there. A mix with no picture at
 * all keeps the field of dots behind its name.
 *
 * @param mix - The mix.
 * @param number - Which daily mix this is, counting from one.
 * @param reachesBeyond - Whether the mix holds songs the library does not have.
 * @param badge - What the corner says the card is, where it is not a mix, such as a playlist.
 */
const MixArtwork = ({ mix, number = 1, reachesBeyond = false, badge }: MixArtworkProps) => {
  const colour = artworkColourOf(mix.id);
  const corner =
    CORNERS[[...mix.id].reduce((sum, letter) => sum + letter.charCodeAt(0), 0) % CORNERS.length];
  const label = mix.title;
  const isStation = mix.kind === "station" || mix.kind === "radio";

  const pictures = useMixFaces(mix.faces);
  const faces =
    pictures.length > 0
      ? pictures.slice(0, 3)
      : mix.coverAlbumIds.slice(0, 3).map((id) => ({ id, name: label, src: albumArtworkUrl(id) }));
  const firstAlbum = mix.coverAlbumIds[0];
  const lead =
    pictures[0]?.src ??
    (firstAlbum === undefined ? (mix.coverUrls[0] ?? null) : albumArtworkUrl(firstAlbum));
  const inks = useCardInks(isStation ? null : lead);
  const fade = `radial-gradient(circle at ${corner ?? CORNERS[0]}, black 0%, transparent 78%)`;

  return (
    <span role="img" aria-label={label} className={FRAME}>
      <span
        aria-hidden
        className="absolute inset-0 opacity-[0.14]"
        style={{ backgroundColor: colour, maskImage: fade, WebkitMaskImage: fade }}
      />
      <span
        aria-hidden
        className="absolute inset-0 bg-[length:2.2cqi_2.2cqi] opacity-45"
        style={{
          backgroundImage: `radial-gradient(circle, ${colour} 0 24%, transparent 28%)`,
          maskImage: fade,
          WebkitMaskImage: fade,
        }}
      />

      {isStation ? (
        <span className="absolute start-[6cqi] top-[6cqi] flex h-[6.5cqi] text-text">
          <Logo isCurrentColour className="h-full" />
        </span>
      ) : null}

      {isStation ? (
        <>
          <span className="absolute end-[6cqi] top-[6.25cqi] flex items-center gap-[2cqi] text-text">
            {reachesBeyond ? <Icon of={GlobeIcon} className="size-[6cqi]" /> : null}
            <span className="text-[6cqi] font-bold uppercase leading-none tracking-[0.04em] text-text">
              {t("screens.mixArtwork.station")}
            </span>
          </span>

          <span className="absolute inset-x-0 top-[46%] flex -translate-y-1/2 justify-center">
            {faces.map((face, at) => (
              <span
                key={`${face.id}-${at.toString()}`}
                className="-ms-[4cqi] block w-[29cqi] overflow-hidden rounded-full border-[0.7cqi] border-on-scrim shadow-[var(--shadow-raised)] first:ms-0"
              >
                <MusicArtwork src={face.src} label={face.name} shape="round" className="w-full" />
              </span>
            ))}
          </span>

          <span className="absolute inset-x-[6cqi] bottom-[7cqi] line-clamp-2 text-[10cqi] font-bold leading-[1.02] tracking-[-0.02em] text-text">
            {pictures[0]?.name ?? mix.title}
          </span>
        </>
      ) : (
        <>
          {lead === null ? null : (
            <span className="absolute inset-0">
              <MusicArtwork src={lead} label={label} className="size-full" />
            </span>
          )}

          <span
            aria-hidden
            className={cn("absolute inset-x-0 top-0 h-[34cqi]", FADE_DOWN[inks.badge])}
          />
          <span
            aria-hidden
            className={cn("absolute inset-x-0 bottom-0 h-[46cqi]", FADE_UP[inks.name])}
          />

          <span
            className={cn("absolute start-[6cqi] top-[6cqi] z-10 flex h-[6.5cqi]", INK[inks.mark])}
          >
            <Logo isCurrentColour className="h-full" />
          </span>

          <span
            className={cn(
              "absolute end-[6cqi] top-[6.25cqi] z-10 flex items-center gap-[2cqi]",
              INK[inks.badge],
            )}
          >
            {reachesBeyond ? <Icon of={GlobeIcon} className="size-[6cqi]" /> : null}
            <span className="text-[6cqi] font-bold uppercase leading-none tracking-[0.04em]">
              {badge ?? t("screens.mixArtwork.mix")}
            </span>
          </span>

          <span
            className={cn(
              "absolute inset-x-[6cqi] bottom-[6cqi] z-10 flex items-end justify-between gap-[3cqi]",
              INK[inks.name],
            )}
          >
            <span className="line-clamp-2 min-w-0 text-[10cqi] font-bold leading-[1.02] tracking-[-0.02em]">
              {mix.kind === "daily" ? t("screens.mixArtwork.dailyMix") : withoutMix(mix.title)}
            </span>
            {mix.kind === "daily" ? (
              <span className="text-[16cqi] font-bold leading-none tracking-[-0.04em] tabular-nums">
                {number.toString().padStart(2, "0")}
              </span>
            ) : null}
          </span>
        </>
      )}
    </span>
  );
};

MixArtwork.displayName = "MixArtwork";

export { MixArtwork };
