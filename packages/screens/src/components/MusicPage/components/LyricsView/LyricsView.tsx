import { Mic as MicIcon, MusicNote as MusicNoteIcon } from '@keyline-icons/react';
import { EmptyState } from '@ValenceLabs/core/components/EmptyState/EmptyState';
import { Skeleton } from '@ValenceLabs/core/components/Skeleton/Skeleton';
import { albumArtworkUrl } from '@ValenceClient/music/fetchMusic';
import { CoverGlow } from '@ValenceScreens/components/CoverGlow/CoverGlow';
import { LyricLines } from '@ValenceScreens/components/LyricLines/LyricLines';
import { MUSIC_LANES } from '@ValenceScreens/music/musicLanes';
import { useLightTheMusic } from '@ValenceScreens/music/useLightTheMusic';
import { useSongLyrics } from '@ValenceScreens/music/useSongLyrics';
import { say } from '@ValenceI18n/say';

/**
 * The words of the song playing, following along with it.
 *
 * The words stand on the song's cover, blown up and blurred into light and held still behind them
 * as they scroll, the way the immersive view is — and, as there, every line but the one being sung
 * drifts out of focus. Timed words keep the line being sung in the middle of the page; words that
 * are not timed are simply shown. A song with none says so, plainly.
 */
const LyricsView = () => {
  const { player, shown, lyrics, isReading, at } = useSongLyrics();

  const cover = shown !== null && shown.hasArtwork ? albumArtworkUrl(shown.albumId) : null;

  useLightTheMusic(cover);

  if (shown === null) {
    return (
      <EmptyState
        icon={MusicNoteIcon}
        title={say('common.nothingIsPlaying')}
        detail={say('common.playASongToFollowIts')}
        size="page"
      />
    );
  }

  if (isReading) {
    return (
      <div className={`flex flex-col gap-6 py-10 ${MUSIC_LANES.page}`}>
        <Skeleton label={say('common.readingTheLyrics')} className="h-12 w-3/4" />
        <Skeleton className="h-12 w-2/3" />
        <Skeleton className="h-12 w-1/2" />
      </div>
    );
  }

  if (lyrics === null || lyrics.lines.length === 0) {
    return <EmptyState icon={MicIcon} title={say('common.noLyricsFound')} size="page" />;
  }

  return (
    <section
      aria-label={say('common.lyricsForTitle', { title: shown.title })}
      className="relative text-on-scrim"
    >
      <div aria-hidden className="sticky top-0 -mb-[100cqh] h-[100cqh]">
        <CoverGlow src={cover} className="absolute inset-0" />
      </div>

      <div className={`relative pt-6 pb-[30cqh] ${MUSIC_LANES.page}`}>
        <LyricLines
          lyrics={lyrics}
          at={at}
          onSeek={(seconds) => {
            player.seek(seconds);
          }}
        />
      </div>
    </section>
  );
};

LyricsView.displayName = 'LyricsView';

export { LyricsView };
