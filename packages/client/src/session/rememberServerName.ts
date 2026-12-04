import { platformInUse } from '@ValenceClient/platform/installPlatform';
import { SERVER_NAMES_KEY } from '@ValenceClient/session/SERVER_NAMES_KEY';
import { heldServerNames } from '@ValenceClient/session/heldServerNames';

/**
 * Keeps what a server is called, so the servers used before can be offered by name rather than by
 * address alone: the name it was heard by on the network, or its brand where it was typed in, a
 * brand never taking the place of a name heard.
 *
 * @param address - Where the server is.
 * @param name - What it is called, or nothing where it is called Valence.
 * @param isHeard - Whether the name is the one it was heard by on the network.
 */
const rememberServerName = (address: string, name: string | null, isHeard: boolean): void => {
  const held = heldServerNames();

  if (held[address]?.isHeard === true && !isHeard) {
    return;
  }

  platformInUse().store.write(
    SERVER_NAMES_KEY,
    JSON.stringify({ ...held, [address]: { name, isHeard } }),
  );
};

export { rememberServerName };
