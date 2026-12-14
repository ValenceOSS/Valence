import type { ReadDevice } from '@ValenceContracts/schemas/SignedInDevice';

type DeviceIdentityProps = {
  device: ReadDevice;
  size?: 'sm' | 'md';
  hasMark?: boolean;
};

export type { DeviceIdentityProps };
