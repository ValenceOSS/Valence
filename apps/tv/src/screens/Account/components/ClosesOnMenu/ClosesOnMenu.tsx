import { useMenuToClose } from "@ValenceTv/navigation/useMenuToClose";
import type { ClosesOnMenuProps } from "@ValenceTv/screens/Account/components/ClosesOnMenu/ClosesOnMenu.types";

/**
 * Takes the remote's Menu button to close a list open over the page for as long as it is drawn,
 * drawing nothing itself.
 *
 * @param onClose - What closing does.
 * @returns Nothing to draw.
 */
const ClosesOnMenu = ({ onClose }: ClosesOnMenuProps) => {
  useMenuToClose(onClose);

  return null;
};

ClosesOnMenu.displayName = "ClosesOnMenu";

export { ClosesOnMenu };
