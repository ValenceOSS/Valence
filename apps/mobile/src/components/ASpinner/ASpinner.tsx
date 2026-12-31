import { ARing } from "@ValenceMobile/components/ASpinner/components/ARing/ARing";
import { useTheColours } from "@ValenceMobile/theme/useTheColours";
import { DRAWN_LARGER } from "@ValenceMobile/platform/DRAWN_LARGER";
import type { ASpinnerProps } from "@ValenceMobile/components/ASpinner/ASpinner.types";

const SIZE = 24;

/**
 * Valence's own loading mark, as the web draws it: eight short segments round a ring, lighting one
 * by one until it is full and then going dark from where they began. Told the wait is over, it
 * fills the rest of the ring quickly and says so once it is whole.
 *
 * @param colour - The colour of the lit segments, the page's quieter text unless told otherwise.
 * @param size - How large it is drawn on a phone, a step larger on a tablet, as an icon is.
 */
const ASpinner = ({ colour, size = SIZE, ...rest }: ASpinnerProps) => {
  const colours = useTheColours();

  return <ARing colour={colour ?? colours.textMuted} size={size * DRAWN_LARGER} {...rest} />;
};

ASpinner.displayName = "ASpinner";

export { ASpinner };
