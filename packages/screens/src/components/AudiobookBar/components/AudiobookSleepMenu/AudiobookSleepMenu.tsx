import { Moon as MoonIcon } from "@keyline-icons/react";
import { Moon as MoonFilledIcon } from "@keyline-icons/react/fill";
import { Button } from "@ValenceLabs/core/components/Button/Button";
import { ButtonMenu } from "@ValenceLabs/core/components/ButtonMenu/ButtonMenu";
import { DropdownGroup } from "@ValenceLabs/core/components/DropdownGroup/DropdownGroup";
import { DropdownRadioGroup } from "@ValenceLabs/core/components/DropdownRadioGroup/DropdownRadioGroup";
import { DropdownRadioItem } from "@ValenceLabs/core/components/DropdownRadioItem/DropdownRadioItem";
import { Icon } from "@ValenceLabs/core/components/Icon/Icon";
import { cn } from "@ValenceLabs/core/functions/cn";
import { LISTENING_CHOICES } from "@ValenceClient/books/LISTENING_CHOICES";
import type { AudiobookSleepMenuProps } from "@ValenceScreens/components/AudiobookBar/components/AudiobookSleepMenu/AudiobookSleepMenu.types";
import { t } from "@ValenceI18n/t";

/**
 * When the book should fall asleep: off, after a number of minutes, or at the end of the chapter.
 * The moon fills in while a timer is set, and the minutes left are shown beside it.
 *
 * @param state - What the player is doing.
 * @param player - The player to drive.
 */
const AudiobookSleepMenu = ({ state, player }: AudiobookSleepMenuProps) => {
  const { sleep } = state;
  const minutesLeft =
    sleep.kind === "after" ? Math.max(Math.ceil((sleep.endsAtMs - Date.now()) / 60_000), 0) : 0;

  const choices = [
    { id: "off", label: t("common.off") },
    ...LISTENING_CHOICES.sleepMinutes.map((minutes) => ({
      id: minutes.toString(),
      label: t("screens.audiobookBar.audiobookPanel.inMinutesMinutes", {
        minutes: minutes.toString(),
      }),
    })),
    {
      id: "endOfChapter",
      label: t("screens.audiobookBar.audiobookPanel.atTheEndOfThisChapter"),
    },
  ];

  return (
    <Button
      variant="ghost"
      size="sm"
      morph={false}
      tooltip={false}
      aria-label={t("common.sleepTimer")}
      className={cn(
        "shrink-0 gap-1 px-2 text-xs font-semibold tabular-nums",
        sleep.kind === "off" ? "" : "text-text",
      )}
    >
      <Icon of={sleep.kind === "off" ? MoonIcon : MoonFilledIcon} size={18} />
      {sleep.kind === "after"
        ? t("common.count.minutesShort", { count: minutesLeft })
        : sleep.kind === "endOfChapter"
          ? t("common.endOfChapter")
          : null}
      <ButtonMenu align="end">
        <DropdownGroup label={t("common.sleepTimer")}>
          <DropdownRadioGroup
            value={
              sleep.kind === "off" ? "off" : sleep.kind === "endOfChapter" ? "endOfChapter" : ""
            }
            onValueChange={(id: string) => {
              player.setSleep(id === "off" || id === "endOfChapter" ? id : Number(id));
            }}
          >
            {choices.map((choice) => (
              <DropdownRadioItem key={choice.id} value={choice.id}>
                {choice.label}
              </DropdownRadioItem>
            ))}
          </DropdownRadioGroup>
        </DropdownGroup>
      </ButtonMenu>
    </Button>
  );
};

AudiobookSleepMenu.displayName = "AudiobookSleepMenu";

export { AudiobookSleepMenu };
