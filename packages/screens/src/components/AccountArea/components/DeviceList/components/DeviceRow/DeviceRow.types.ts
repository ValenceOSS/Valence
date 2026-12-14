import type { Device } from '@ValenceClient/account/fetchDevices';

type DeviceRowProps = {
  device: Device;
  onRename: ((device: Device) => void) | null;
  onEnd: ((device: Device) => void) | null;
};

export type { DeviceRowProps };
