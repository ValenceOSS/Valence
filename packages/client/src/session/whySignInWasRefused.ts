import { say } from '@ValenceI18n/say';

const REFUSED_FOR_ITS_ADDRESS = new Set(['INVALID_ORIGIN', 'MISSING_OR_NULL_ORIGIN']);

/**
 * Says why a sign-in was refused, from the code the server refused it with: that the address it was
 * made from is not one the server trusts, where that is the reason, since a password that was never
 * checked is not a wrong one.
 *
 * @param code - The code the server refused with, where it gave one.
 * @param otherwise - What to say for any other refusal.
 * @returns The reason.
 */
const whySignInWasRefused = (code: string | null | undefined, otherwise: string): string =>
  typeof code === 'string' && REFUSED_FOR_ITS_ADDRESS.has(code)
    ? say('client.session.whySignInWasRefused.thisAddressIsNotTrusted')
    : otherwise;

export { whySignInWasRefused };
