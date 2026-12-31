import { Pause as PauseFilledIcon, Play as PlayFilledIcon } from "@keyline-icons/react/fill";
import { ArrowRight as ArrowRightIcon } from "@keyline-icons/react";
import { useEffect, useState } from "react";
import { AnimatePresence, useReducedMotionConfig, motion } from "motion/react";
import { Button } from "@ValenceLabs/core/components/Button/Button";
import { revealTransition } from "@ValenceLabs/core/animations/revealTransition";
import { revealVariants } from "@ValenceLabs/core/animations/revealVariants";
import { staggerVariants } from "@ValenceLabs/core/animations/staggerVariants";
import { albumArtworkUrl, fetchAlbum } from "@ValenceClient/music/fetchMusic";
import { fetchMix } from "@ValenceClient/music/fetchMixes";
import { sourceOfMix } from "@ValenceScreens/music/sourceOfMix";
import { theMusicPlayer } from "@ValenceClient/music/theMusicPlayer";
import { useMusicPlayer } from "@ValenceClient/music/useMusicPlayer";
import { MusicArtwork } from "@ValenceScreens/components/MusicArtwork/MusicArtwork";
import { MusicBackdrop } from "@ValenceScreens/components/MusicBackdrop/MusicBackdrop";
import { isPlayingFrom } from "@ValenceScreens/music/isPlayingFrom";
import { useMusicNavigation } from "@ValenceScreens/music/useMusicNavigation";
import { cn } from "@ValenceLabs/core/functions/cn";
import type {
  MusicFeatured,
  MusicFeatureProps,
} from "@ValenceScreens/components/MusicPage/components/MusicHome/components/MusicFeature/MusicFeature.types";
import { t } from "@ValenceI18n/t";

const STAYS_MS = 8000;

/**
 * What a slide shows and opens: its title, who it is by, its cover and where pressing it goes.
 *
 * @param slide - The slide.
 * @returns What to draw for it.
 */
const leadOf = (slide: MusicFeatured) =>
  slide.kind === "album"
    ? {
        key: `album:${slide.album.id}`,
        title: slide.album.title,
        byline: slide.album.artist.name,
        cover: slide.album.hasArtwork ? albumArtworkUrl(slide.album.id) : null,
      }
    : slide.kind === "mix"
      ? {
          key: `mix:${slide.mix.id}`,
          title: slide.mix.title,
          byline: slide.mix.detail,
          cover:
            slide.mix.coverUrls[0] ??
            (slide.mix.coverAlbumIds[0] === undefined
              ? null
              : albumArtworkUrl(slide.mix.coverAlbumIds[0])),
        }
      : {
          key: `release:${slide.title.id}`,
          title: slide.title.title,
          byline: slide.title.subtitle ?? "",
          cover: slide.title.posterUrl,
        };

/**
 * The head of the music home: a banner that turns through what is new for this profile — what it
 * chose to lead with, then the newest album in the library, a new record from an artist it follows,
 * a mix made for it today and the album it played last — each washed in its cover's colour with the
 * cover standing at the far side, under a line saying why it is there. It moves on by itself every
 * eight seconds, the dot of the slide showing filling as its time runs, unless the keyboard is on it
 * or stillness was asked for, and a dot for each slide goes straight to it. An album or mix starts from its button; a record the library does
 * not have opens its page to ask for it.
 *
 * @param slides - What it turns through, in order, or none for no head at all.
 * @param onAsk - Opens the page of a record to ask for.
 * @param corner - A control for the banner's top corner, such as a way to lay out the page.
 * @param player - The player to drive, which is the window's own unless a test says otherwise.
 */
const MusicFeature = ({ slides, onAsk, corner, player: given }: MusicFeatureProps) => {
  const { state, player } = useMusicPlayer(given ?? theMusicPlayer());
  const { open } = useMusicNavigation();
  const prefersReducedMotion = useReducedMotionConfig();
  const rises = revealVariants(prefersReducedMotion);
  const moves = revealTransition(prefersReducedMotion);
  const [at, setAt] = useState(0);
  const [isHeld, setIsHeld] = useState(false);
  const count = slides.length;
  const isStill = prefersReducedMotion === true || isHeld || count < 2;

  useEffect(() => {
    if (isStill) {
      return;
    }

    const timer = window.setTimeout(() => {
      setAt((was) => (was + 1) % count);
    }, STAYS_MS);

    return () => {
      window.clearTimeout(timer);
    };
  }, [isStill, count, at]);

  const slide = slides[at % Math.max(count, 1)];

  if (slide === undefined) {
    return null;
  }

  const lead = leadOf(slide);
  const view =
    slide.kind === "album"
      ? ({ kind: "album", id: slide.album.id } as const)
      : slide.kind === "mix"
        ? ({ kind: "mix", id: slide.mix.id } as const)
        : null;
  const isOn = view !== null && isPlayingFrom(view, state);
  const isPlaying = isOn && state.isPlaying;

  const go = () => {
    if (slide.kind === "release") {
      onAsk?.(`${slide.title.kind}:${slide.title.id}`);

      return;
    }

    if (view !== null) {
      open(view);
    }
  };

  const start = () => {
    if (slide.kind === "album") {
      void fetchAlbum(slide.album.id).then((read) => {
        player.play(read.tracks, 0, {
          source: { kind: "album", id: slide.album.id, name: slide.album.title },
        });
      });
    }

    if (slide.kind === "mix") {
      void fetchMix(slide.mix.id).then((read) => {
        player.play(read.tracks, 0, { source: sourceOfMix(slide.mix) });
      });
    }
  };

  return (
    <section
      aria-label={slide.eyebrow}
      aria-roledescription={t("screens.musicHome.musicFeature.carousel")}
      className="-mb-2"
      onFocus={(event) => {
        if (event.target.matches(":focus-visible")) {
          setIsHeld(true);
        }
      }}
      onBlur={(event) => {
        if (
          !(
            event.relatedTarget instanceof Node && event.currentTarget.contains(event.relatedTarget)
          )
        ) {
          setIsHeld(false);
        }
      }}
    >
      <div className="@container relative isolate flex min-h-[clamp(18rem,42vh,26rem)] items-end overflow-hidden">
        <AnimatePresence initial={false}>
          <motion.div
            key={lead.key}
            className="absolute inset-0"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: prefersReducedMotion === true ? 0 : 0.6 }}
          >
            <MusicBackdrop src={lead.cover} />
            <div className="absolute inset-0 bg-[linear-gradient(to_right,color-mix(in_oklab,var(--color-shade)_70%,transparent),transparent_75%)]" />
            <Button
              variant="plain"
              morph={false}
              aria-label={t("common.openTitle", { title: lead.title })}
              tooltip={false}
              className="absolute h-auto p-0 [&>.v-btn-text]:contents end-[5cqi] top-1/2 hidden w-[min(30cqi,17rem)] -translate-y-1/2 rotate-[3deg] transition-transform duration-300 ease-out hover:rotate-0 sm:block"
              onClick={go}
            >
              <MusicArtwork src={lead.cover} label={lead.title} isLifted className="w-full" />
            </Button>
          </motion.div>
        </AnimatePresence>

        <motion.div
          key={lead.key}
          variants={staggerVariants}
          initial="hidden"
          animate="shown"
          className="relative flex w-full min-w-0 flex-col gap-2 px-[var(--music-lane)] pt-6 pb-10 sm:max-w-[60cqi] sm:pb-12"
        >
          <motion.span
            variants={rises}
            transition={moves}
            className="text-sm font-semibold text-on-scrim/80"
          >
            {slide.eyebrow}
          </motion.span>

          <motion.h2
            variants={rises}
            transition={moves}
            className="line-clamp-2 text-[clamp(2.25rem,7cqi,4.75rem)] font-extrabold leading-[0.92] tracking-[-0.04em] text-on-scrim"
          >
            {lead.title}
          </motion.h2>

          <motion.p variants={rises} transition={moves} className="text-base text-on-scrim/80">
            {lead.byline}
          </motion.p>

          <motion.div variants={rises} transition={moves} className="mt-3">
            {slide.kind === "release" ? (
              <Button size="lg" icon={ArrowRightIcon} className="w-full sm:w-48" onClick={go}>
                {t("screens.musicHome.musicFeature.takeALook")}
              </Button>
            ) : (
              <Button
                size="lg"
                icon={isPlaying ? PauseFilledIcon : PlayFilledIcon}
                className="w-full sm:w-48"
                onClick={() => {
                  if (isOn) {
                    player.toggle();

                    return;
                  }

                  start();
                }}
              >
                {isPlaying ? t("common.pause") : t("common.play")}
              </Button>
            )}
          </motion.div>
        </motion.div>

        {corner === undefined ? null : (
          <div className="absolute end-[var(--music-lane)] top-4 z-10">{corner}</div>
        )}

        {count < 2 ? null : (
          <div className="absolute inset-x-0 bottom-4 z-10 flex items-center justify-center gap-1.5">
            {slides.map((one, index) => {
              const shown = leadOf(one);

              return (
                <Button
                  key={shown.key}
                  variant="plain"
                  morph={false}
                  shape="pill"
                  aria-label={t("screens.musicHome.musicFeature.showTitle", {
                    title: shown.title,
                  })}
                  aria-current={index === at % count}
                  className={cn(
                    "relative h-1.5 min-h-0 overflow-hidden p-0 bg-on-scrim/50 transition-[width] duration-300",
                    index === at % count ? "w-6" : "w-1.5 hover:bg-on-scrim/80",
                  )}
                  onClick={() => {
                    setAt(index);
                  }}
                >
                  {index === at % count ? (
                    <motion.span
                      key={at}
                      aria-hidden
                      className="absolute inset-0 origin-left rounded-full bg-on-scrim rtl:origin-right"
                      initial={{ scaleX: isStill ? 1 : 0 }}
                      animate={{ scaleX: 1 }}
                      transition={{ duration: isStill ? 0 : STAYS_MS / 1000, ease: "linear" }}
                    />
                  ) : null}
                </Button>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
};

MusicFeature.displayName = "MusicFeature";

export { MusicFeature };
