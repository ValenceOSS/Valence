import type { AGlyph } from '@ValenceMobile/components/Icon/Icon.types';

type APlayerActionProps = {
  icon: AGlyph;
  label: string;
  onPress: () => void;
  isChosen?: boolean;
};

export type { APlayerActionProps };
