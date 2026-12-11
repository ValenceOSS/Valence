import { Image } from 'expo-image';

/**
 * Whether the picture at an address is already kept on this device, from having been drawn before.
 *
 * @param address - Where the picture is.
 * @returns Whether it is kept.
 */
const isPictureHeld = async (address: string): Promise<boolean> =>
  (await Image.getCachePathAsync(address)) !== null;

export { isPictureHeld };
