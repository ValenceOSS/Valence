import { RotateCcw as RotateCcwIcon, Shuffle as ShuffleIcon } from "@keyline-icons/react";
import { Button } from "@ValenceLabs/core/components/Button/Button";
import { cn } from "@ValenceLabs/core/functions/cn";
import { t } from "@ValenceI18n/t";
import { glassOnArtwork } from "@ValenceScreens/components/PlayWithRestart/glassOnArtwork";
import type { PlayWithRestartProps } from "@ValenceScreens/components/PlayWithRestart/PlayWithRestart.types";

/**
 * A title's play button with, where somebody is part way through, a square beside it that starts it
 * again from the beginning, as the phone draws it: the two joined by a narrow gap where their inner
 * corners are squared off, the square lit faintly in the colour laid over the artwork. Anything more
 * to do with the title can be joined on at the end the same way, so play, start again, shuffle and
 * the rest read as one split control, only the last of them rounded at the end.
 *
 * @param children - The play button itself.
 * @param onStartAgain - Told to play it from the start, where there is somewhere to carry on from.
 * @param onShuffle - Told to play its episodes in a random order, where it is a programme.
 * @param more - Draws the square at the end, such as a menu of what else can be done, given the
 *   classes that shape it to the end of the control.
 * @param size - How large it is drawn: large under a title's artwork, smaller in a card, or
 *   joined by a hairline to the labs play button a title page draws, each a rounded labs glass button.
 */
const PlayWithRestart = ({
  children,
  onStartAgain,
  onShuffle,
  more,
  size = "lg",
}: PlayWithRestartProps) => {
  const isJoined = onStartAgain !== undefined || onShuffle !== undefined || more !== undefined;

  if (size === "pill") {
    return (
      <div className="flex w-full items-center gap-[3px] [&>.v-btn.v-btn]:rounded-s-[8px] [&>.v-btn.v-btn:not(:last-child)]:rounded-e-[8px]">
        <div
          className={cn(
            "min-w-0 flex-1 [&>*]:w-full",
            isJoined ? "[&_.v-btn.v-btn]:rounded-e-[8px]" : "",
          )}
        >
          {children}
        </div>

        {onStartAgain === undefined ? null : (
          <Button
            variant="glass"
            size="lg"
            morph={false}
            icon={RotateCcwIcon}
            label={t("common.startAgain")}
            onClick={onStartAgain}
          />
        )}

        {onShuffle === undefined ? null : (
          <Button
            variant="glass"
            size="lg"
            morph={false}
            icon={ShuffleIcon}
            label={t("common.shuffleEpisodes")}
            onClick={onShuffle}
          />
        )}

        {more?.("")}
      </div>
    );
  }

  const square = cn(
    "flex shrink-0 items-center justify-center p-0 [&&]:rounded-s-[4px]",
    size === "lg" ? "h-[3.25rem] w-14 [&_.v-ic]:size-5" : "h-10 w-11 [&_.v-ic]:size-[17px]",
    glassOnArtwork,
  );
  const end = size === "lg" ? "rounded-e-[0.875rem]" : "rounded-e-[0.75rem]";

  return (
    <div className="flex w-full items-stretch gap-[3px]">
      <div
        className={cn(
          "min-w-0 flex-1 [&>*]:w-full",
          isJoined ? "[&>*]:rounded-e-[4px] [&_button:last-child]:rounded-e-[4px]" : "",
        )}
      >
        {children}
      </div>

      {onStartAgain === undefined ? null : (
        <Button
          variant="plain"
          morph={false}
          icon={RotateCcwIcon}
          label={t("common.startAgain")}
          className={cn(
            square,
            onShuffle === undefined && more === undefined ? end : "rounded-e-[4px]",
          )}
          onClick={onStartAgain}
        />
      )}

      {onShuffle === undefined ? null : (
        <Button
          variant="plain"
          morph={false}
          icon={ShuffleIcon}
          label={t("common.shuffleEpisodes")}
          className={cn(square, more === undefined ? end : "rounded-e-[4px]")}
          onClick={onShuffle}
        />
      )}

      {more?.(cn(square, end))}
    </div>
  );
};

PlayWithRestart.displayName = "PlayWithRestart";

export { PlayWithRestart };
