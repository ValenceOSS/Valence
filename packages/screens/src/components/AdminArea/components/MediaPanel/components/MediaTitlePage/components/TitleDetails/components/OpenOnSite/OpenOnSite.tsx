import { ArrowUpRight as ArrowUpRightIcon } from "@keyline-icons/react/fill";
import { Icon } from "@ValenceLabs/core/components/Icon/Icon";
import { Link } from "@ValenceLabs/core/components/Link/Link";
import type { OpenOnSiteProps } from "@ValenceScreens/components/AdminArea/components/MediaPanel/components/MediaTitlePage/components/TitleDetails/components/OpenOnSite/OpenOnSite.types";

/**
 * A small arrow that opens the page of one of a title's ids on the site it belongs to, small enough
 * to sit inside the id's box or just after it.
 *
 * @param href - The page on the site.
 * @param label - What a reader hears, such as which site it opens.
 */
const OpenOnSite = ({ href, label }: OpenOnSiteProps) => (
  <Link
    href={href}
    look="bare"
    label={label}
    className="flex size-6 items-center justify-center rounded-md text-muted transition-colors duration-[var(--duration-fast)] pointer-fine:hover:bg-wash pointer-fine:hover:text-text motion-reduce:transition-none"
  >
    <Icon of={ArrowUpRightIcon} size={14} />
  </Link>
);

OpenOnSite.displayName = "OpenOnSite";

export { OpenOnSite };
