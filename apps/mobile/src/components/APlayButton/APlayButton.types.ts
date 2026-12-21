import type { AGlyph } from '@ValenceMobile/components/Icon/Icon.types';

type AnAside = {
  icon: AGlyph;
  label: string;
  onPress: () => void;
};

type APlayButtonProps = {
  says: string;
  onPress?: () => void;
  icon?: AGlyph;
  isBusy?: boolean;
  isDisabled?: boolean;
  dropsAMenu?: boolean;
  watched?: number | null;
  onStartAgain?: () => void;
  onShuffle?: () => void;
  aside?: AnAside;
  isOnArtwork?: boolean;
  isFromTheLeft?: boolean;
};

export type { AnAside, APlayButtonProps };
