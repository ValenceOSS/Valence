import { Link } from "@tanstack/react-router";
import type { InSiteLinkProps } from "@ValenceLabs/screens/site/SiteFooter.types";

/**
 * Links the shared bar, closing call and footer to one of the documentation's own pages without reloading it.
 *
 * @param props - Where to, how it looks, what it says and who to tell when it is used.
 */
const DocsLink = ({ to, className, children, ...handlers }: InSiteLinkProps) => (
  <Link to={to} className={className} {...handlers}>
    {children}
  </Link>
);

DocsLink.displayName = "DocsLink";

export { DocsLink };
