import { cn } from "@ValenceLabs/core/functions/cn";
import type { DialogHeadlineProps } from "@ValenceScreens/components/DialogHeadline/DialogHeadline.types";

/**
 * The words laid over a dialog's artwork, whose parts arrive one after another as the dialog opens.
 *
 * @param children - The parts, in the order they should arrive.
 * @param className - Extra classes for the caller's own layout.
 */
const DialogHeadline = ({ children, className }: DialogHeadlineProps) => (
  <div
    className={cn(
      "[&>*]:[transition-delay:40ms] [&>*:nth-child(2)]:[transition-delay:100ms] [&>*:nth-child(3)]:[transition-delay:160ms] [&>*:nth-child(n+4)]:[transition-delay:220ms]",
      className,
    )}
  >
    {children}
  </div>
);

DialogHeadline.displayName = "DialogHeadline";

export { DialogHeadline };
