import { useEffect, useRef, useState } from 'react';
import { readServerBrand } from '@ValenceClient/session/readServerBrand';
import { recentServerAddresses } from '@ValenceClient/session/serverAddress';
import { recentServerNames } from '@ValenceClient/session/recentServerNames';
import { rememberServerName } from '@ValenceClient/session/rememberServerName';
import type { ServerBrand } from '@ValenceClient/session/ServerBrand';

/**
 * Asks each server a picker offers how it presents itself, once each and all at once, for the
 * picker to draw its name and logo; one used before keeps the brand's name it answered, so it is offered by
 * name even when it is away. One that does not answer keeps what was known of it.
 *
 * @param addresses - The servers offered.
 * @param readBrand - How a brand is asked for, which a client with no way to ask it itself
 *   replaces.
 * @returns What each server used before is called, and each brand answered so far.
 */
const useServerBrands = (
  addresses: readonly string[],
  readBrand: (address: string) => Promise<ServerBrand | null> = readServerBrand,
): { names: ReadonlyMap<string, string | null>; brands: ReadonlyMap<string, ServerBrand> } => {
  const [names, setNames] = useState(recentServerNames);
  const [brands, setBrands] = useState<ReadonlyMap<string, ServerBrand>>(() => new Map());
  const asked = useRef(new Set<string>());
  const isHere = useRef(true);

  useEffect(() => {
    isHere.current = true;

    return () => {
      isHere.current = false;
    };
  }, []);

  useEffect(() => {
    for (const address of addresses) {
      if (asked.current.has(address)) {
        continue;
      }

      asked.current.add(address);

      void readBrand(address)
        .catch(() => null)
        .then((brand) => {
          if (brand === null || !isHere.current) {
            return;
          }

          if (recentServerAddresses().includes(address)) {
            rememberServerName(address, brand.name, false);
            setNames(recentServerNames());
          }

          setBrands((was) => new Map(was).set(address, brand));
        });
    }
  }, [addresses, readBrand]);

  return { names, brands };
};

export { useServerBrands };
