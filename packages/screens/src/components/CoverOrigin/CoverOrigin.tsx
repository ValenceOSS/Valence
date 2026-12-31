import { keepCoverOrigin } from "@ValenceScreens/music/coverFlight";
import type { CoverOriginProps } from "@ValenceScreens/components/CoverOrigin/CoverOrigin.types";

/**
 * A cover on a card, kept track of so that opening the card can lift it off and fly it to the page
 * it opens.
 *
 * @param name - The name the cover travels as.
 * @param children - The cover.
 */
const CoverOrigin = ({ name, children }: CoverOriginProps) => (
  <span
    ref={(element) => {
      keepCoverOrigin(name, element);

      return () => {
        keepCoverOrigin(name, null);
      };
    }}
    className="block"
  >
    {children}
  </span>
);

CoverOrigin.displayName = "CoverOrigin";

export { CoverOrigin };
