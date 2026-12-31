import { useEffect, useRef, useState } from "react";
import { ListOrdered } from "@keyline-icons/react";
import { ListOrdered as ListOrderedFilled } from "@keyline-icons/react/fill";
import { Button } from "@ValenceLabs/core/components/Button/Button";
import { Popover } from "@ValenceLabs/core/components/Popover/Popover";
import { Progress } from "@ValenceLabs/core/components/Progress/Progress";
import { ScrollArea } from "@ValenceLabs/core/components/ScrollArea/ScrollArea";
import { cn } from "@ValenceLabs/core/functions/cn";
import { formatDuration } from "@ValenceCore/functions/formatDuration";
import { chapterAt } from "@ValenceClient/playback/chapterAt";
import { nameOfChapter } from "@ValenceClient/playback/nameOfChapter";
import { describeLength } from "@ValenceClient/books/describeLength";
import { PLAYER_MENU_OFFSET } from "@ValenceScreens/components/VideoPlayer/PLAYER_MENU_OFFSET";
import type { ChapterMenuProps } from "@ValenceScreens/components/VideoPlayer/components/ChapterMenu/ChapterMenu.types";
import { t } from "@ValenceI18n/t";

/**
 * Lists the chapters a film's file marks. Every row has a small frame from where the chapter
 * starts, its name, when it runs and for how long; the one playing now is outlined and fills as it
 * plays, and the ones already passed sit quieter. Opening it scrolls the chapter playing into view. Draws nothing for a file of one
 * chapter or none.
 *
 * @param chapters - The film's chapters, in order.
 * @param position - Where playing has reached, to pick out the chapter it is in.
 * @param onSeek - Told where a chosen chapter starts.
 * @param onOpenChange - Told as the list opens or closes, so the bar stays while it is open.
 * @param isDisabled - Whether it is inert, as it is while a session is starting.
 * @param renderFrame - How to draw the picture where a chapter starts.
 */
const ChapterMenu = ({
  chapters,
  position,
  onSeek,
  onOpenChange,
  isDisabled = false,
  renderFrame,
}: ChapterMenuProps) => {
  const [isOpen, setIsOpen] = useState(false);
  const playingRef = useRef<HTMLLIElement | null>(null);

  useEffect(() => {
    if (isOpen) {
      playingRef.current?.scrollIntoView({ block: "nearest" });
    }
  }, [isOpen]);

  const show = (next: boolean) => {
    setIsOpen(next);
    onOpenChange?.(next);
  };

  if (chapters.length < 2) {
    return null;
  }

  const playing = chapterAt(chapters, position)?.number ?? null;

  return (
    <Popover
      label={t("common.chapters")}
      title={t("common.chapters")}
      open={isOpen}
      onOpenChange={show}
      side="top"
      offset={PLAYER_MENU_OFFSET}
      padding="none"
      className="w-[min(22rem,calc(100vw-1.5rem))]"
      trigger={
        <Button
          variant="ghost"
          size="lg"
          shape="pill"
          icon={isOpen ? ListOrderedFilled : ListOrdered}
          label={t("common.chapters")}
          pressed={isOpen}
          disabled={isDisabled}
        />
      }
    >
      <ScrollArea maxHeight="min(30rem, 60vh)" contentClassName="p-1.5">
        <ul className="flex flex-col gap-0.5">
          {chapters.map((chapter, index) => {
            const number = index + 1;
            const isPlaying = number === playing;
            const length = Math.max(chapter.endSeconds - chapter.startSeconds, 1);
            const through = Math.min(Math.max(position - chapter.startSeconds, 0), length);

            return (
              <li
                key={`${chapter.startSeconds.toString()}-${number.toString()}`}
                {...(isPlaying
                  ? {
                      ref: (element: HTMLLIElement | null) => {
                        playingRef.current = element;
                      },
                    }
                  : {})}
              >
                <Button
                  variant="ghost"
                  tooltip={false}
                  aria-label={nameOfChapter(chapter, number)}
                  aria-current={isPlaying ? "true" : undefined}
                  pressed={isPlaying}
                  onClick={() => {
                    show(false);
                    onSeek(chapter.startSeconds);
                  }}
                  className="flex h-auto w-full items-center justify-start gap-3 p-1.5 text-start"
                >
                  <span className="relative block aspect-video w-22 shrink-0 overflow-hidden rounded-md bg-void">
                    {renderFrame === undefined ? null : (
                      <span className="absolute inset-0 grid place-items-center *:rounded-none *:bg-transparent">
                        {renderFrame(chapter.startSeconds)}
                      </span>
                    )}
                  </span>

                  <span className="flex min-w-0 flex-1 flex-col gap-1">
                    <span
                      className={cn(
                        "truncate text-sm",
                        isPlaying ? "font-semibold" : "font-medium",
                      )}
                    >
                      {nameOfChapter(chapter, number)}
                    </span>

                    {isPlaying ? (
                      <Progress
                        label={nameOfChapter(chapter, number)}
                        value={through}
                        max={length}
                        thin
                        full
                      />
                    ) : (
                      <span className="truncate text-xs text-muted tabular-nums">
                        {formatDuration(chapter.startSeconds)}–{formatDuration(chapter.endSeconds)}
                      </span>
                    )}
                  </span>

                  <span className="w-12 shrink-0 pe-1 text-end text-xs text-muted tabular-nums">
                    {describeLength(length)}
                  </span>
                </Button>
              </li>
            );
          })}
        </ul>
      </ScrollArea>
    </Popover>
  );
};

ChapterMenu.displayName = "ChapterMenu";

export { ChapterMenu };
