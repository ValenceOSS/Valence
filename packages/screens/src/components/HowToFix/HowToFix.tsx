import { Link } from "@ValenceLabs/core/components/Link/Link";
import type { HowToFixProps } from "@ValenceScreens/components/HowToFix/HowToFix.types";
import { t } from "@ValenceI18n/t";

/**
 * A link to the section of the documentation that explains a problem and how to put it right, or
 * nothing where no section does.
 *
 * @param href - Where the docs explain the problem, or nothing.
 */
const HowToFix = ({ href }: HowToFixProps) =>
  href === null || href === undefined ? null : (
    <Link href={href} className="text-xs" newTabText={t("common.opensInANewTab")}>
      {t("common.howToFixThis")}
    </Link>
  );

HowToFix.displayName = "HowToFix";

export { HowToFix };
