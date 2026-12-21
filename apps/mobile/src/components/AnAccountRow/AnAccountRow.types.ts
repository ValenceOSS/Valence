import type { AGlyph } from '@ValenceMobile/components/Icon/Icon.types';

type AnAccountRowProps = {
  icon: AGlyph;
  iconColour?: string;
  says: string;
  detail?: string;
  value?: string;
  count?: number;
  isDestructive?: boolean;
  isBusy?: boolean;
  isDisabled?: boolean;
  onPress: () => void;
};

export type { AnAccountRowProps };
