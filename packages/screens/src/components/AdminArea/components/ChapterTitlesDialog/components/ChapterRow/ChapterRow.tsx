import { Pause as PauseFilledIcon, Play as PlayFilledIcon } from "@keyline-icons/react/fill";
import { Button } from "@ValenceLabs/core/components/Button/Button";
import { Input } from "@ValenceLabs/core/components/Input/Input";
import { GroupedMenu } from "@ValenceScreens/components/GroupedMenu/GroupedMenu";
import { secondsOfClock } from "@ValenceCore/functions/secondsOfClock";
import { t } from "@ValenceI18n/t";
import type { ChapterRowProps } from "@ValenceScreens/components/AdminArea/components/ChapterTitlesDialog/components/ChapterRow/ChapterRow.types";

/**
 * One chapter being edited: when it starts, what it is called, a way to hear how it starts, and a
 * menu to add one after it or remove it.
 *
 * @param chapter - The chapter as typed so far.
 * @param number - Which chapter it is, counting from one.
 * @param isWrong - Whether it cannot start where it says.
 * @param isNew - Whether it was just added, and so is ready to be typed in.
 * @param isPlaying - Whether its start is being played.
 * @param isDisabled - Whether nothing can be changed just now.
 * @param onChange - Told what was typed.
 * @param onPlay - Plays from its start or stops, where there is a way to.
 * @param onAddAfter - Adds a chapter after it.
 * @param onRemove - Removes it, where it can be removed.
 */
const ChapterRow = ({
  chapter,
  number,
  isWrong,
  isNew,
  isPlaying,
  isDisabled,
  onChange,
  onPlay,
  onAddAfter,
  onRemove,
}: ChapterRowProps) => {
  const named = { number: number.toString() };

  return (
    <li className="flex flex-col gap-1">
      <div className="flex items-center gap-2">
        <Input
          aria-label={t("screens.adminArea.chapterTitles.startOfChapterNumber", named)}
          size="sm"
          className="w-24 shrink-0"
          placeholder="0:00"
          disabled={isDisabled || number === 1}
          autoFocus={isNew}
          value={chapter.clock}
          onValueChange={(clock) => {
            onChange({ clock, startSeconds: secondsOfClock(clock) });
          }}
        />
        <Input
          aria-label={t("screens.adminArea.chapterTitles.titleOfChapterNumber", named)}
          size="sm"
          className="min-w-0 flex-1"
          disabled={isDisabled}
          placeholder={t("server.books.chapterNumbered", named)}
          value={chapter.title}
          onValueChange={(title) => {
            onChange({ title });
          }}
        />
        {onPlay === null ? null : (
          <Button
            variant="ghost"
            size="sm"
            icon={isPlaying ? PauseFilledIcon : PlayFilledIcon}
            label={
              isPlaying
                ? t("common.stop")
                : t("screens.adminArea.chapterTitles.playChapterNumber", named)
            }
            disabled={!isPlaying && isWrong}
            onClick={onPlay}
          />
        )}
        <GroupedMenu
          variant="ghost"
          label={t("common.actionsForName", {
            name: t("server.books.chapterNumbered", named),
          })}
          size="sm"
          disabled={isDisabled}
          groups={[
            {
              items: [
                {
                  id: "add",
                  label: t("screens.adminArea.chapterTitles.addAChapterAfter"),
                  onChoose: onAddAfter,
                },
                ...(onRemove === null
                  ? []
                  : [
                      {
                        id: "remove",
                        label: t("common.forget"),
                        isDestructive: true,
                        onChoose: onRemove,
                      },
                    ]),
              ],
            },
          ]}
        />
      </div>
      {isWrong ? (
        <p className="font-body text-xs text-error">
          {t("screens.adminArea.chapterTitles.startsAfterTheOneBefore")}
        </p>
      ) : null}
    </li>
  );
};

ChapterRow.displayName = "ChapterRow";

export { ChapterRow };
