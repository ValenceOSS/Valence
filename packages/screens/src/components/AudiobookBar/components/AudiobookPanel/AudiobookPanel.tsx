import { AudiobookChapterList } from "@ValenceScreens/components/AudiobookBar/components/AudiobookChapterList/AudiobookChapterList";
import { AudiobookSleepMenu } from "@ValenceScreens/components/AudiobookBar/components/AudiobookSleepMenu/AudiobookSleepMenu";
import { AudiobookSpeedMenu } from "@ValenceScreens/components/AudiobookBar/components/AudiobookSpeedMenu/AudiobookSpeedMenu";
import type { AudiobookPanelProps } from "@ValenceScreens/components/AudiobookBar/components/AudiobookPanel/AudiobookPanel.types";

/**
 * What the bar has no room for on a narrow screen, opened from it: how fast the book plays, when it
 * should fall asleep, and every chapter to go straight to.
 *
 * @param state - What the player is doing.
 * @param player - The player to drive.
 */
const AudiobookPanel = ({ state, player }: AudiobookPanelProps) => (
  <div className="flex flex-col gap-3">
    <div className="flex items-center justify-end gap-1">
      <AudiobookSpeedMenu state={state} player={player} />
      <AudiobookSleepMenu state={state} player={player} />
    </div>

    {state.problem === null ? null : (
      <p role="alert" className="text-sm text-error-ink">
        {state.problem}
      </p>
    )}

    <AudiobookChapterList state={state} player={player} />
  </div>
);

AudiobookPanel.displayName = "AudiobookPanel";

export { AudiobookPanel };
