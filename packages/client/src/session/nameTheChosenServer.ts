import { readServerBrand } from '@ValenceClient/session/readServerBrand';
import { rememberServerName } from '@ValenceClient/session/rememberServerName';
import type { ServerBrand } from '@ValenceClient/session/ServerBrand';
import type { NearbyValence } from '@ValenceContracts/schemas/NearbyValence';

/**
 * Keeps what a server somebody chose is called, for offering it by name once it is used before:
 * the name it was heard by on the network where it was heard, or else the brand it shows, asked
 * of it after it was chosen.
 *
 * @param address - Where the server is.
 * @param nearby - The servers heard on the network.
 * @param readBrand - How its brand is asked for, which a client with no way to ask it itself
 *   replaces.
 */
const nameTheChosenServer = (
  address: string,
  nearby: readonly NearbyValence[],
  readBrand: (address: string) => Promise<ServerBrand | null> = readServerBrand,
): void => {
  const heard = nearby.find((one) => one.address === address);

  if (heard !== undefined) {
    rememberServerName(address, heard.name, true);

    return;
  }

  void readBrand(address).then((brand) => {
    if (brand !== null) {
      rememberServerName(address, brand.name, false);
    }
  });
};

export { nameTheChosenServer };
