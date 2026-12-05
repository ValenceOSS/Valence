import type { KeylineIcon } from '@ValenceTv/components/Icon/Icon.types';

type ServerCardProps = {
  name: string;
  address: string | null;
  backdrop?: string | null;
  isAvailable?: boolean;
  isDisabled?: boolean;
  hasPreferredFocus?: boolean;
  onPress: () => void;
} & ({ icon: KeylineIcon; logo?: never } | { icon?: never; logo: string | null });

export type { ServerCardProps };
