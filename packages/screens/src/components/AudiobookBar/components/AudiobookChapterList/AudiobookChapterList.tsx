import { Button } from "@ValenceLabs/core/components/Button/Button";
import { formatDuration } from "@ValenceCore/functions/formatDuration";
import { chapterPlaying } from "@ValenceClient/books/chapterPlaying";
import type { AudiobookChapterListProps } from "@ValenceScreens/components/AudiobookBar/components/AudiobookChapterList/AudiobookChapterList.types";
import { t } from "@ValenceI18n/t";

/**
 * Every chapter of the book playing, each with how long it lasts, to go straight to; the one
 * playing is marked.
 *
 * @param state - What the player is doing.
 * @param player - The player to drive.
 */
const AudiobookChapterList = ({ state, player }: AudiobookChapterListProps) => {
  const playing = chapterPlaying(state);

  return (
    <ol
      aria-label={t("common.chapters")}
      className="flex max-h-[60vh] w-80 max-w-[calc(100vw-3rem)] flex-col gap-0.5 overflow-y-auto"
    >
      {state.chapters.map((chapter, at) => (
        <li key={`${chapter.trackAt.toString()}-${chapter.bookStartSeconds.toString()}`}>
          <Button
            variant="ghost"
            size="sm"
            pressed={at === playing}
            morph={false}
            tooltip={false}
            aria-current={at === playing ? "true" : undefined}
            className="w-full justify-between gap-3 text-start"
            onClick={() => {
              player.goToChapter(at);
            }}
          >
            <span className="truncate">{chapter.title}</span>
            <span className="shrink-0 text-xs tabular-nums text-muted">
              {formatDuration(chapter.bookEndSeconds - chapter.bookStartSeconds)}
            </span>
          </Button>
        </li>
      ))}
    </ol>
  );
};

AudiobookChapterList.displayName = "AudiobookChapterList";

export { AudiobookChapterList };
