import { Button } from "@ValenceLabs/core/components/Button/Button";
import { Link } from "@ValenceLabs/core/components/Link/Link";
import { cn } from "@ValenceLabs/core/functions/cn";
import type { RailCardPressProps } from "@ValenceScreens/components/RailCard/components/RailCardPress/RailCardPress.types";

/**
 * What a resting card is pressed through: a link where it has an address, so it can be opened in a
 * new tab, and otherwise a button.
 *
 * @param children - The card.
 * @param onSelect - Told it was pressed.
 * @param href - Where it goes, where it has an address.
 * @param label - What it is called, where its words do not already say.
 * @param className - Extra classes for the caller's own layout.
 */
const RailCardPress = ({ children, onSelect, href, label, className }: RailCardPressProps) =>
  href === undefined ? (
    <Button
      variant="plain"
      morph={false}
      tooltip={false}
      {...(label === undefined ? {} : { "aria-label": label })}
      onClick={onSelect}
      className={cn(
        "group/card flex h-auto w-full min-w-0 flex-col items-stretch justify-start gap-0 p-0 text-start whitespace-normal [&>.v-btn-text]:contents",
        className,
      )}
    >
      {children}
    </Button>
  ) : (
    <Link
      href={href}
      look="bare"
      onNavigate={onSelect}
      {...(label === undefined ? {} : { label })}
      className={cn("group/card flex w-full min-w-0 flex-col", className)}
    >
      {children}
    </Link>
  );

RailCardPress.displayName = "RailCardPress";

export { RailCardPress };
