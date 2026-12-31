import { MoveLeft, MoveRight } from "@keyline-icons/react";
import { Button } from "@ValenceLabs/core/components/Button/Button";
import { cn } from "@ValenceLabs/core/functions/cn";
import type { HistoryArrowsProps } from "@ValenceLabs/core/components/HistoryArrows/HistoryArrows.types";

/**
 * A pair of arrows for going back and forward through the pages already seen, drawn as the two
 * halves of one shape, each dimmed when there is nowhere to go and naming its keys on hover.
 *
 * @param canGoBack - Whether there is a page to go back to.
 * @param canGoForward - Whether there is a page to go forward to.
 * @param onBack - Goes back.
 * @param onForward - Goes forward.
 * @param backLabel - What the back arrow is called.
 * @param forwardLabel - What the forward arrow is called.
 * @param backKeys - The keys that go back too.
 * @param forwardKeys - The keys that go forward too.
 * @param className - Extra classes for where it sits.
 */
const HistoryArrows = ({
  canGoBack,
  canGoForward,
  onBack,
  onForward,
  backLabel,
  forwardLabel,
  backKeys,
  forwardKeys,
  className,
}: HistoryArrowsProps) => (
  <div className={cn("inline-flex", className)}>
    <Button
      variant="ghost"
      size="xs"
      icon={MoveLeft}
      label={backLabel}
      {...(backKeys === undefined ? {} : { shortcut: backKeys })}
      disabled={!canGoBack}
      onClick={onBack}
      className="rounded-e-none"
    />

    <Button
      variant="ghost"
      size="xs"
      icon={MoveRight}
      label={forwardLabel}
      {...(forwardKeys === undefined ? {} : { shortcut: forwardKeys })}
      disabled={!canGoForward}
      onClick={onForward}
      className="rounded-s-none"
    />
  </div>
);

HistoryArrows.displayName = "HistoryArrows";

export { HistoryArrows };
