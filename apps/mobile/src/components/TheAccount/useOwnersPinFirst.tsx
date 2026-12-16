import { useState } from 'react';
import { Alert } from 'react-native';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import type { ViewerProfile } from '@ValenceContracts/schemas/ViewerProfile';
import { useManageProfiles } from '@ValenceClient/profiles/useManageProfiles';
import { profileQueries } from '@ValenceClient/query/profileQueries';
import { APinSheet } from '@ValenceMobile/components/APinSheet/APinSheet';
import { whenNoSheetIsLeaving } from '@ValenceMobile/components/ABottomSheet/whenNoSheetIsLeaving';
import { say } from '@ValenceI18n/say';

type AChange = {
  make: () => Promise<void>;
  onAsking: (() => void) | undefined;
};

/**
 * Holds a parental control back until the owner's own profile has a PIN, asking the owner to choose
 * one first where it has none, since a limit a child can undo by choosing the owner's profile is no
 * limit. While the profiles are still being read the change waits for them, and where they cannot
 * be read it is refused, with a note saying so, rather than made without knowing.
 *
 * @returns `first`, which makes a change at once where the owner has a PIN and otherwise once one is
 *   chosen, telling `onAsking` just before the sheet asking for one comes up so a sheet of the
 *   caller's can be put away first, and `sheet`, the sheet that asks for it, to be drawn on the page.
 */
const useOwnersPinFirst = () => {
  const cache = useQueryClient();
  const list = useQuery(profileQueries.list());
  const manage = useManageProfiles();
  const [waiting, setWaiting] = useState<(() => Promise<void>) | null>(null);
  const owner = list.data?.profiles.find((one) => one.isOwner);
  const isReading = list.isPending;

  const ask = ({ make, onAsking }: AChange) => {
    onAsking?.();
    void whenNoSheetIsLeaving().then(() => {
      setWaiting(() => make);
    });
  };

  const refuse = () => {
    Alert.alert(say('screens.householdProfiles.theProfilesCouldNotBeRead'));
    void list.refetch();
  };

  const decide = (change: AChange, ownerRead: ViewerProfile | undefined) => {
    if (ownerRead === undefined) {
      refuse();
    } else if (ownerRead.hasPin) {
      void change.make();
    } else {
      ask(change);
    }
  };

  const first = (then: () => Promise<void>, onAsking?: () => void) => {
    const change = { make: then, onAsking };

    if (!isReading) {
      decide(change, owner);

      return;
    }

    void cache.fetchQuery(profileQueries.list()).then(
      (read) => {
        decide(
          change,
          read.profiles.find((one) => one.isOwner),
        );
      },
      () => {
        decide(change, undefined);
      },
    );
  };

  const sheet = (
    <APinSheet
      isOpen={waiting !== null}
      title={say('screens.householdProfiles.pinForName', { name: owner?.name ?? '' })}
      why={say('screens.householdProfiles.chooseYourPinFirst')}
      onClose={() => {
        setWaiting(null);
      }}
      onSet={async (pin) => {
        if (owner === undefined || waiting === null) {
          return null;
        }

        const refused = await manage({ path: `/${owner.id}/pin`, method: 'PUT', body: { pin } });

        if (refused === null) {
          await waiting();
        }

        return refused;
      }}
    />
  );

  return { first, sheet };
};

export { useOwnersPinFirst };
