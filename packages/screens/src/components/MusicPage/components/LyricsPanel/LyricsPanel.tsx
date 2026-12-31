import { Mic as MicIcon, MusicNote as MusicNoteIcon } from "@keyline-icons/react";
import { EmptyState } from "@ValenceLabs/core/components/EmptyState/EmptyState";
import { Skeleton } from "@ValenceLabs/core/components/Skeleton/Skeleton";
import { LyricLines } from "@ValenceScreens/components/LyricLines/LyricLines";
import { useSongLyrics } from "@ValenceScreens/music/useSongLyrics";
import { t } from "@ValenceI18n/t";

/**
 * The words of the song playing, in the drawer beside the music: following along with the song, with
 * the line being sung kept in the middle. Pressing a timed line goes to it. A song with none says
 * so, plainly.
 */
const LyricsPanel = () => {
  const { player, shown, lyrics, isReading, at } = useSongLyrics();

  if (shown === null) {
    return (
      <EmptyState
        icon={MusicNoteIcon}
        title={t("common.nothingIsPlaying")}
        detail={t("common.playASongToFollowIts")}
      />
    );
  }

  if (isReading) {
    return (
      <div className="flex flex-col gap-3 px-2 py-2">
        <Skeleton label={t("common.readingTheLyrics")} shape="text" className="h-6 w-3/4" />
        <Skeleton shape="text" className="h-6 w-2/3" />
        <Skeleton shape="text" className="h-6 w-1/2" />
      </div>
    );
  }

  if (lyrics === null || lyrics.lines.length === 0) {
    return <EmptyState icon={MicIcon} title={t("common.noLyricsFound")} />;
  }

  return (
    <section
      aria-label={t("common.lyricsForTitle", { title: shown.title })}
      className="px-2 pt-2 pb-40"
    >
      <LyricLines
        lyrics={lyrics}
        at={at}
        look="panel"
        onSeek={(seconds) => {
          player.seek(seconds);
        }}
      />
    </section>
  );
};

LyricsPanel.displayName = "LyricsPanel";

export { LyricsPanel };
