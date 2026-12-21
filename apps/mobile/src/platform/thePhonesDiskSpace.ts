import { getFreeDiskStorageAsync, getTotalDiskCapacityAsync } from 'expo-file-system/legacy';

/**
 * How big this phone's storage is and how much of it is free.
 *
 * @returns Both, in bytes, or nothing where the phone would not say.
 */
const thePhonesDiskSpace = async (): Promise<{ free: number; total: number } | null> => {
  const [free, total] = await Promise.all([
    getFreeDiskStorageAsync(),
    getTotalDiskCapacityAsync(),
  ]).catch((): [number, number] => [0, 0]);

  return total > 0 ? { free: Math.min(free, total), total } : null;
};

export { thePhonesDiskSpace };
