import { cn } from "@ValenceLabs/core/functions/cn";
import type { PageTitleProps } from "@ValenceScreens/components/PageTitle/PageTitle.types";

/**
 * The name of a page, written large at its top, the same on every page but the home page.
 *
 * @param children - The name.
 * @param className - Extra classes for the caller's own layout.
 */
const PageTitle = ({ children, className }: PageTitleProps) => (
  <h1 className={cn("text-3xl font-semibold tracking-tight text-text", className)}>{children}</h1>
);

PageTitle.displayName = "PageTitle";

export { PageTitle };
