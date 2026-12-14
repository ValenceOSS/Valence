import { say } from '@ValenceI18n/say';

const LOOPBACK = /^(?:::1|(?:::ffff:)?127(?:\.\d{1,3}){3})$/i;

/**
 * Names the address something reached Valence from, calling one on the server's own machine
 * localhost rather than showing the bare loopback address, which reads as nothing to most people.
 *
 * @param address - The address.
 * @returns What to show.
 */
const nameTheAddress = (address: string): string =>
  LOOPBACK.test(address) ? say('common.localhost') : address;

export { nameTheAddress };
