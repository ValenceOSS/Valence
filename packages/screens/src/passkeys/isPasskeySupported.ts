import { platformInUse } from '@ValenceClient/platform/installPlatform';
import { whyNoPasskeysAt } from '@ValenceClient/session/whyNoPasskeysAt';
import { say } from '@ValenceI18n/say';

/**
 * Whether this browser's page can make and use passkeys itself, which needs the credential
 * machinery, a secure context — the machinery exists over plain HTTP but refuses to do anything —
 * and an address with a name, since a passkey can never belong to an IP address.
 *
 * @returns Whether the page can.
 */
const isThePageAble = (): boolean =>
  typeof window !== 'undefined' &&
  window.isSecureContext &&
  typeof window.PublicKeyCredential === 'function' &&
  whyNoPasskeysAt(window.location.origin) === null;

/**
 * Whether somebody can sign in with a passkey here, however this client goes about it.
 *
 * @returns Whether passkeys can be offered at the way in.
 */
const isPasskeySupported = (): boolean => {
  const passkeys = platformInUse().passkeys();

  return passkeys.kind === 'in-the-page' ? isThePageAble() : passkeys.kind !== 'none';
};

/**
 * Says why a passkey cannot be added from this screen — no support at all, a page not served
 * securely, or a client whose passkeys are added somewhere else — so that the account page explains
 * rather than silently omitting them.
 *
 * @returns The reason, or null where one can be added here.
 */
const describePasskeyUnavailability = (): string | null => {
  const passkeys = platformInUse().passkeys();

  if (passkeys.kind === 'none') {
    return passkeys.why;
  }

  if (passkeys.kind === 'through-a-sign-in-page') {
    return say('screens.passkeys.isPasskeySupported.passkeysAreAddedFromValenceIn');
  }

  if (passkeys.kind === 'through-the-system') {
    return null;
  }

  if (typeof window === 'undefined') {
    return say('screens.passkeys.isPasskeySupported.passkeysAreNotAvailableHere');
  }

  if (!window.isSecureContext) {
    return say('screens.passkeys.isPasskeySupported.passkeysNeedASecureConnectionReach');
  }

  const unable = whyNoPasskeysAt(window.location.origin);

  if (unable !== null) {
    return unable;
  }

  if (typeof window.PublicKeyCredential !== 'function') {
    return say('screens.passkeys.isPasskeySupported.thisBrowserDoesNotSupportPasskeys');
  }

  return null;
};

export { isPasskeySupported, describePasskeyUnavailability };
