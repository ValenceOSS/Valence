import { ChevronLeft as ChevronLeftIcon } from "@keyline-icons/react";
import { Button } from "@ValenceLabs/core/components/Button/Button";
import type { ArtworkBackButtonProps } from "@ValenceScreens/components/ArtworkBackButton/ArtworkBackButton.types";

/**
 * Goes back from a dialog to the one it was opened from, as a glass button over the picture where
 * closing it would otherwise be offered.
 *
 * @param label - Where going back leads, read out and shown when pointed at.
 * @param onBack - Told to go back.
 */
const ArtworkBackButton = ({ label, onBack }: ArtworkBackButtonProps) => (
  <Button variant="glass" size="lg" icon={ChevronLeftIcon} label={label} onClick={onBack} />
);

ArtworkBackButton.displayName = "ArtworkBackButton";

export { ArtworkBackButton };
