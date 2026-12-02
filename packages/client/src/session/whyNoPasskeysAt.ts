import { say } from '@ValenceI18n/say';

const DOTTED_IPV4 = /^\d{1,3}(?:\.\d{1,3}){3}$/u;

/**
 * Says why passkeys cannot work with Valence reached at an address: a passkey belongs to a site's
 * name, so an IP address can never hold one, and the browser will only use one over HTTPS or on
 * localhost.
 *
 * @param address - Where Valence is reached, such as `https://valence.example.com`.
 * @returns The reason, or null where passkeys can work there.
 */
const whyNoPasskeysAt = (address: string): string | null => {
  const where = URL.parse(address);

  if (where === null) {
    return null;
  }

  if (where.hostname.startsWith('[') || DOTTED_IPV4.test(where.hostname)) {
    return say('client.session.whyNoPasskeysAt.notAtAnIpAddress');
  }

  const isLocal = where.hostname === 'localhost' || where.hostname.endsWith('.localhost');

  return where.protocol === 'https:' || isLocal
    ? null
    : say('client.session.whyNoPasskeysAt.notOverHttps');
};

export { whyNoPasskeysAt };
