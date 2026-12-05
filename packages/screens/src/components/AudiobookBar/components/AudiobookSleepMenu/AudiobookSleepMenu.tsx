import { Moon as MoonIcon } from '@keyline-icons/react';
import { Moon as MoonFilledIcon } from '@keyline-icons/react/fill';
import { Icon } from '@ValenceUI/Icon';
import { OptionMenu } from '@ValenceUI/OptionMenu';
import { cn } from '@ValenceUI/cn';
import { LISTENING_CHOICES } from '@ValenceClient/books/LISTENING_CHOICES';
import type { AudiobookSleepMenuProps } from './AudiobookSleepMenu.types';
import { say } from '@ValenceI18n/say';
import { sayCount } from '@ValenceI18n/sayCount';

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
    sleep.kind === 'after' ? Math.max(Math.ceil((sleep.endsAtMs - Date.now()) / 60_000), 0) : 0;

  return (
    <OptionMenu
      label={say('common.sleepTimer')}
      align="end"
      triggerShape="quiet"
      className="w-auto shrink-0"
      trigger={
        <span
          className={cn(
            'flex items-center gap-1 px-1 text-xs font-semibold tabular-nums',
            sleep.kind === 'off' ? '' : 'text-text',
          )}
        >
          <Icon of={sleep.kind === 'off' ? MoonIcon : MoonFilledIcon} size={18} />
          {sleep.kind === 'after'
            ? sayCount('common.count.minutesShort', minutesLeft)
            : sleep.kind === 'endOfChapter'
              ? say('common.endOfChapter')
              : null}
        </span>
      }
      groups={[
        {
          name: say('common.sleepTimer'),
          selectedId:
            sleep.kind === 'off' ? 'off' : sleep.kind === 'endOfChapter' ? 'endOfChapter' : '',
          onSelect: (id) => {
            player.setSleep(id === 'off' || id === 'endOfChapter' ? id : Number(id));
          },
          options: [
            { id: 'off', label: say('common.off') },
            ...LISTENING_CHOICES.sleepMinutes.map((minutes) => ({
              id: minutes.toString(),
              label: say('screens.audiobookBar.audiobookPanel.inMinutesMinutes', {
                minutes: minutes.toString(),
              }),
            })),
            {
              id: 'endOfChapter',
              label: say('screens.audiobookBar.audiobookPanel.atTheEndOfThisChapter'),
            },
          ],
        },
      ]}
    />
  );
};

AudiobookSleepMenu.displayName = 'AudiobookSleepMenu';

export { AudiobookSleepMenu };
