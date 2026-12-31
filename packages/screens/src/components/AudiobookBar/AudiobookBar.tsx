import {
  ListOrdered as ChaptersIcon,
  MoreHorizontal as MoreHorizontalIcon,
  Volume as VolumeIcon,
  VolumeLow as VolumeLowIcon,
  VolumeX as VolumeXIcon,
  X as XIcon,
} from "@keyline-icons/react";
import { AnimatePresence, motion, useReducedMotionConfig } from "motion/react";
import { Button } from "@ValenceLabs/core/components/Button/Button";
import { Popover } from "@ValenceLabs/core/components/Popover/Popover";
import { Slider } from "@ValenceLabs/core/components/Slider/Slider";
import { fadeVariants } from "@ValenceLabs/core/animations/fadeVariants";
import { revealTransition } from "@ValenceLabs/core/animations/revealTransition";
import { bookCoverUrl } from "@ValenceClient/books/fetchBooks";
import { chapterPlaying } from "@ValenceClient/books/chapterPlaying";
import { theAudiobookPlayer } from "@ValenceClient/books/theAudiobookPlayer";
import { useAudiobookPlayer } from "@ValenceClient/books/useAudiobookPlayer";
import { useListeningKeptFresh } from "@ValenceClient/books/useListeningKeptFresh";
import { BarButton } from "@ValenceScreens/components/BarButton/BarButton";
import { MusicArtwork } from "@ValenceScreens/components/MusicArtwork/MusicArtwork";
import { MusicMiniPlayer } from "@ValenceScreens/components/MusicMiniPlayer/MusicMiniPlayer";
import { AudiobookChapterList } from "@ValenceScreens/components/AudiobookBar/components/AudiobookChapterList/AudiobookChapterList";
import { AudiobookPanel } from "@ValenceScreens/components/AudiobookBar/components/AudiobookPanel/AudiobookPanel";
import { AudiobookSleepMenu } from "@ValenceScreens/components/AudiobookBar/components/AudiobookSleepMenu/AudiobookSleepMenu";
import { AudiobookSpeedMenu } from "@ValenceScreens/components/AudiobookBar/components/AudiobookSpeedMenu/AudiobookSpeedMenu";
import { AudiobookTransport } from "@ValenceScreens/components/AudiobookBar/components/AudiobookTransport/AudiobookTransport";
import { useAudiobookSession } from "@ValenceScreens/listening/useAudiobookSession";
import { useAudiobookInFront } from "@ValenceScreens/listening/useAudiobookInFront";
import { keepBarRoom } from "@ValenceScreens/music/keepBarRoom";
import { usePlace } from "@ValenceScreens/navigation/usePlace";
import type { Variants } from "motion/react";
import type { AudiobookBarProps } from "@ValenceScreens/components/AudiobookBar/AudiobookBar.types";
import { t } from "@ValenceI18n/t";

const ARRIVING: Variants = {
  hidden: { opacity: 0, y: "120%" },
  shown: { opacity: 1, y: 0 },
  gone: { opacity: 0, y: "120%" },
};

/**
 * The audiobook playing, drawn as the same player the music has: across the foot of the audio
 * section, its cover and the chapter it is on, the buttons that drive it with how far through the
 * book it is beneath them, and to the side how fast it plays, when it should fall asleep, every
 * chapter, the volume and closing it. Anywhere else it shrinks to the same corner player the music
 * does, which opens the audio section.
 *
 * The music and the book take turns at the foot of the page — whichever was started last has it —
 * so the two bars never stack. Closing it keeps where somebody had got to, and anything listing what
 * they are listening to is asked again as it pauses or closes, so "continue listening" says where
 * they stopped.
 *
 * @param player - The player to drive, which is the window's own unless a test says otherwise.
 */
const AudiobookBar = ({ player: given }: AudiobookBarProps) => {
  const { state, player } = useAudiobookPlayer(given ?? theAudiobookPlayer());
  const isInFront = useAudiobookInFront(player);
  const { place, go } = usePlace();
  const prefersReducedMotion = useReducedMotionConfig();
  const arriving = revealTransition(prefersReducedMotion, "heavy");
  const { book } = state;
  const chapter = state.chapters[chapterPlaying(state)];
  const volume = state.isMuted ? 0 : state.volume;

  useAudiobookSession(state, player);
  useListeningKeptFresh();

  if (book === null || !isInFront) {
    return <AnimatePresence>{null}</AnimatePresence>;
  }

  const coverUrl = book.hasCover ? bookCoverUrl(book.id) : null;
  const byline = chapter?.title ?? book.authors?.join(", ") ?? "";

  if (place.section !== "music") {
    return (
      <MusicMiniPlayer
        shown={{
          trackId: book.id,
          title: book.title,
          artists: [{ id: null, name: byline }],
          albumId: "",
          albumTitle: book.title,
          hasArtwork: false,
          artworkUrl: coverUrl,
          positionSeconds: state.bookPositionSeconds,
          durationSeconds: state.durationSeconds,
          isPlaying: state.isPlaying,
          isLoading: state.isLoading,
          volume,
          remote: null,
        }}
        onOpen={() => {
          go({ section: "music" });
        }}
        onTogglePlay={() => {
          player.toggle();
        }}
        onClose={() => {
          player.close();
        }}
      />
    );
  }

  return (
    <AnimatePresence>
      <motion.div
        key="audiobook-bar"
        ref={(bar: HTMLDivElement | null) => (bar === null ? undefined : keepBarRoom(bar))}
        variants={prefersReducedMotion === true ? fadeVariants : ARRIVING}
        initial="hidden"
        animate="shown"
        exit="gone"
        transition={arriving}
        className="fixed inset-x-0 bottom-0 z-40 bg-raised pb-[env(safe-area-inset-bottom,0px)]"
      >
        <section aria-label={t("screens.audiobookBar.listeningTo")} className="text-text">
          <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-3 py-2 sm:px-4 lg:grid-cols-[minmax(0,1fr)_minmax(20rem,1.6fr)_minmax(0,1fr)]">
            <div className="flex min-w-0 items-center gap-3">
              <Button
                variant="plain"
                morph={false}
                tooltip={false}
                aria-label={t("common.openTitle", { title: book.title })}
                className="h-auto shrink-0 p-0"
                onClick={() => {
                  go({ book: book.id });
                }}
              >
                <MusicArtwork src={coverUrl} label={book.title} className="size-12" />
              </Button>

              <div className="flex min-w-0 flex-col">
                <span className="truncate text-sm font-semibold text-text">{book.title}</span>
                {state.problem === null ? (
                  <span className="truncate text-xs text-muted">{byline}</span>
                ) : (
                  <span role="alert" className="truncate text-xs text-error-ink">
                    {state.problem}
                  </span>
                )}
              </div>
            </div>

            <div className="col-span-2 mx-auto w-full max-w-[42rem] lg:col-span-1">
              <AudiobookTransport state={state} player={player} />
            </div>

            <div className="flex items-center justify-end gap-1 lg:hidden">
              <Popover
                label={t("screens.audiobookBar.moreListeningControls")}
                title={book.title}
                side="top"
                align="end"
                trigger={
                  <Button
                    variant="ghost"
                    size="sm"
                    shape="pill"
                    icon={MoreHorizontalIcon}
                    label={t("screens.audiobookBar.moreListeningControls")}
                  />
                }
              >
                <AudiobookPanel state={state} player={player} />
              </Popover>

              <BarButton
                label={t("screens.audiobookBar.stopListening")}
                glyph={XIcon}
                onClick={() => {
                  player.close();
                }}
              />
            </div>

            <div className="hidden items-center justify-end gap-1 lg:flex">
              <AudiobookSpeedMenu state={state} player={player} />

              <AudiobookSleepMenu state={state} player={player} />

              <Popover
                label={t("common.chapters")}
                title={t("common.chapters")}
                side="top"
                align="end"
                trigger={
                  <Button
                    variant="subtle"
                    size="sm"
                    shape="pill"
                    icon={ChaptersIcon}
                    label={t("common.chapters")}
                  />
                }
              >
                <AudiobookChapterList state={state} player={player} />
              </Popover>

              <BarButton
                label={state.isMuted ? t("common.unmute") : t("common.mute")}
                glyph={volume === 0 ? VolumeXIcon : volume < 0.5 ? VolumeLowIcon : VolumeIcon}
                onClick={() => {
                  player.toggleMute();
                }}
              />

              <Slider
                aria-label={t("common.volume")}
                slim
                value={Math.round(volume * 100)}
                max={100}
                step={1}
                valueLabel={(value) => `${value.toString()}%`}
                className="w-20 shrink-0 xl:w-24"
                onValueChange={(value) => {
                  player.setVolume(value / 100);
                }}
              />

              <BarButton
                label={t("screens.audiobookBar.stopListening")}
                glyph={XIcon}
                onClick={() => {
                  player.close();
                }}
              />
            </div>
          </div>
        </section>
      </motion.div>
    </AnimatePresence>
  );
};

AudiobookBar.displayName = "AudiobookBar";

export { AudiobookBar };
