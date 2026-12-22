import { X as XIcon } from '@keyline-icons/react';
import { Button } from '@ValenceLabs/core/components/Button/Button';
import { say } from '@ValenceI18n/say';
import type { ArtworkCloseButtonProps } from './ArtworkCloseButton.types';

/**
 * Closes a title's dialog from the top of its artwork, as a glass button over the picture.
 *
 * @param onClose - Told the dialog was dismissed.
 */
const ArtworkCloseButton = ({ onClose }: ArtworkCloseButtonProps) => (
  <Button variant="glass" size="lg" icon={XIcon} label={say('common.close')} onClick={onClose} />
);

ArtworkCloseButton.displayName = 'ArtworkCloseButton';

export { ArtworkCloseButton };
