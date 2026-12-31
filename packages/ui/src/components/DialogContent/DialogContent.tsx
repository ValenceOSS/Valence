import { cn } from "@ValenceUI/cn";
import { ScrollFade } from "@ValenceUI/ScrollFade";
import type { DialogContentProps } from "@ValenceUI/DialogContent.types";

/**
 * The middle of a dialog, and the only part of it that scrolls — the title and the footer stay
 * where they are, so what a dialog is and how to answer it never scroll out of view. Its top and
 * bottom edges fade wherever there is more to scroll to, as every scrolling list in Valence does.
 *
 * @param children - The dialog's content.
 * @param className - Extra classes for the caller's own layout.
 */
const DialogContent = ({ children, className }: DialogContentProps) => (
  <ScrollFade
    slot="dialog-scroller"
    className={cn("flex-1 overscroll-none rounded-none px-6 py-5", className)}
  >
    {children}
  </ScrollFade>
);

DialogContent.displayName = "DialogContent";

export { DialogContent };
