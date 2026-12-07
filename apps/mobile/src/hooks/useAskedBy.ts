import { useState } from 'react';
import { askersOf } from '@ValenceContracts/functions/askersOf';
import type { Requester } from '@ValenceContracts/schemas/MediaRequest';
import { thePictureFor } from '@ValenceMobile/components/AFace/thePictureFor';
import { useAsked } from '@ValenceMobile/hooks/useAsked';

type AnAsker = readonly [string, { name: string; face: string | null }];

/**
 * Who a requester is, the same whichever request they are found on: their profile where they asked
 * from one, otherwise the account itself.
 *
 * @param asker - The requester.
 * @returns Who they are.
 */
const whoIs = (asker: Requester): string => asker.profileId ?? asker.id;

/**
 * Everything asked for, with everybody who asked for any of it — their names and faces, in order of
 * name — and the requests narrowed to what one of them asked for, where one has been chosen.
 *
 * @returns What was asked for, who asked, who is chosen, what they asked for, and a way to choose.
 */
const useAskedBy = () => {
  const asked = useAsked();
  const [who, setWho] = useState<string | null>(null);

  /**
   * Where the face of whoever asked is, where they have one to draw.
   *
   * @param asker - Who asked.
   * @returns The picture's address, or nothing.
   */
  const faceOf = (asker: Requester): string | null => {
    const profile = asked.faces.find((one) => one.id === (asker.faceProfileId ?? asker.profileId));
    const picture = profile === undefined ? null : thePictureFor(profile);

    return picture === null ? null : picture.uri;
  };

  const people: AnAsker[] = [
    ...new Map(
      asked.mine
        .flatMap(askersOf)
        .map(
          (asker) =>
            [whoIs(asker), { name: asker.profileName ?? asker.name, face: faceOf(asker) }] as const,
        ),
    ),
  ].sort(([, one], [, other]) => one.name.localeCompare(other.name));
  const chosen = people.find(([id]) => id === who) ?? null;
  const shown =
    chosen === null
      ? asked.mine
      : asked.mine.filter((request) =>
          askersOf(request).some((asker) => whoIs(asker) === chosen[0]),
        );

  return { asked, people, chosen, shown, choose: setWho };
};

export { useAskedBy };
export type { AnAsker };
