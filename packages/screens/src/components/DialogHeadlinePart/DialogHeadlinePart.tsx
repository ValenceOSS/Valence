import { cn } from "@ValenceLabs/core/functions/cn";
import type { DialogHeadlinePartProps } from "@ValenceScreens/components/DialogHeadlinePart/DialogHeadlinePart.types";

/**
 * One part of a dialog's headline, rising into place in its turn, or only fading for somebody who
 * asked for less movement; the title takes longer, so it settles rather than snaps.
 *
 * @param children - What arrives.
 * @param as - Which element it is, so a title is still a heading.
 * @param isTitle - Whether this is the title, which takes longer to arrive.
 * @param className - Extra classes for the caller's own layout.
 */
const DialogHeadlinePart = ({
  children,
  as: Element = "div",
  isTitle = false,
  className,
}: DialogHeadlinePartProps) => (
  <Element
    data-title={isTitle || undefined}
    className={cn(
      "[transition:opacity_0.32s_var(--ease-out),translate_0.4s_var(--ease-out)] data-title:[transition-duration:0.4s,0.6s] starting:translate-y-[18px] starting:opacity-0 motion-reduce:[transition:opacity_0.18s_ease-out] motion-reduce:starting:translate-y-0",
      className,
    )}
  >
    {children}
  </Element>
);

DialogHeadlinePart.displayName = "DialogHeadlinePart";

export { DialogHeadlinePart };
