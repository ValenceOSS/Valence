import { OptionMenu } from '@ValenceUI/OptionMenu';
import { LISTENING_CHOICES } from '@ValenceClient/books/LISTENING_CHOICES';
import type { AudiobookSpeedMenuProps } from './AudiobookSpeedMenu.types';
import { say } from '@ValenceI18n/say';

/**
 * Says a speed the way the menu lists it.
 *
 * @param speed - How much faster than read it plays.
 * @returns The words, such as "1.25×".
 */
const speedLabel = (speed: number): string => `${speed.toString()}×`;

/**
 * How fast the book plays, as the bar's quiet menu showing the speed it is at.
 *
 * @param state - What the player is doing.
 * @param player - The player to drive.
 */
const AudiobookSpeedMenu = ({ state, player }: AudiobookSpeedMenuProps) => (
  <OptionMenu
    label={say('common.speed')}
    align="end"
    triggerShape="quiet"
    className="w-auto shrink-0"
    trigger={
      <span className="px-1.5 text-xs font-semibold tabular-nums">{speedLabel(state.speed)}</span>
    }
    groups={[
      {
        name: say('common.speed'),
        selectedId: state.speed.toString(),
        onSelect: (id) => {
          player.setSpeed(Number(id));
        },
        options: LISTENING_CHOICES.speeds.map((speed) => ({
          id: speed.toString(),
          label: speedLabel(speed),
        })),
      },
    ]}
  />
);

AudiobookSpeedMenu.displayName = 'AudiobookSpeedMenu';

export { AudiobookSpeedMenu };
