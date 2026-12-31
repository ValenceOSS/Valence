import { X as XIcon } from "@keyline-icons/react";
import { Button } from "@ValenceLabs/core/components/Button/Button";
import { t } from "@ValenceI18n/t";
import type { ArtworkCloseButtonProps } from "@ValenceScreens/components/ArtworkCloseButton/ArtworkCloseButton.types";

/**
 * Closes a title's dialog from the top of its artwork, as a glass button over the picture.
 *
 * @param onClose - Told the dialog was dismissed.
 */
const ArtworkCloseButton = ({ onClose }: ArtworkCloseButtonProps) => (
  <Button variant="glass" size="lg" icon={XIcon} label={t("common.close")} onClick={onClose} />
);

ArtworkCloseButton.displayName = "ArtworkCloseButton";

export { ArtworkCloseButton };
