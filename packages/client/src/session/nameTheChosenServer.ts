import { readServerBrand } from '@ValenceClient/session/readServerBrand';
import { rememberServerName } from '@ValenceClient/session/rememberServerName';
import { nameWithoutItsPort } from '@ValenceClient/session/nameWithoutItsPort';
import { recentServerAddresses } from '@ValenceClient/session/serverAddress';
import type { ServerBrand } from '@ValenceClient/session/ServerBrand';
import type { NearbyValence } from '@ValenceContracts/schemas/NearbyValence';

/**
 * Keeps what a server somebody chose is called, for offering it by name once it is used before:
 * the name it was heard by on the network where it was heard, less the port its address says
 * already, or else the brand it shows, asked of it after it was chosen and kept only while it is
 * still among the servers used before.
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
    rememberServerName(address, nameWithoutItsPort(heard.name, address), true);

    return;
  }

  void readBrand(address).then((brand) => {
    if (brand !== null && recentServerAddresses().includes(address)) {
      rememberServerName(address, brand.name, false);
    }
  });
};

export { nameTheChosenServer };
