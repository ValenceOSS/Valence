import { useCallback, useState } from 'react';
import type { DeviceChoices } from './DeviceChoices';
import { keepDeviceChoices } from './keepDeviceChoices';
import { readDeviceChoices } from './readDeviceChoices';

/**
 * What this device chooses for itself, and a way to change it that takes hold at once.
 *
 * @returns The choices, and the change.
 */
const useDeviceChoices = () => {
  const [choices, setChoices] = useState(readDeviceChoices);

  const change = useCallback((part: Partial<DeviceChoices>) => {
    const was = readDeviceChoices();
    const next = { ...was, ...part };

    keepDeviceChoices(next, was);
    setChoices(next);
  }, []);

  return { choices, change };
};

export { useDeviceChoices };
