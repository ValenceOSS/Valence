import { useEffect, useRef, useState } from 'react';
import { backdropAddressOf } from '@ValenceClient/session/backdropAddressOf';

/**
 * The picture behind each listed server's sign-in screen, for the picker to draw blurred behind that
 * server's own choice. Each server is asked once; one with no picture, or that does not answer, has
 * none.
 *
 * @param addresses - The servers listed.
 * @param readBackdrop - How a picture is found, which a client with no way to ask a server itself
 *   replaces; by default it is where the server keeps it, for the picture to be read from there.
 * @returns Where each picture found so far is.
 */
const useServerBackdrops = (
  addresses: readonly string[],
  readBackdrop: (address: string) => Promise<string | null> = (at) =>
    Promise.resolve(backdropAddressOf(at)),
): ReadonlyMap<string, string | null> => {
  const [found, setFound] = useState<ReadonlyMap<string, string | null>>(() => new Map());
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

      void readBackdrop(address)
        .catch(() => null)
        .then((picture) => {
          if (isHere.current) {
            setFound((was) => new Map(was).set(address, picture));
          }
        });
    }
  }, [addresses, readBackdrop]);

  return found;
};

export { useServerBackdrops };
