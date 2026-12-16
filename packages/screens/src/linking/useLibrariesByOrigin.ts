import { useOriginOf } from '@ValenceClient/linking/useOriginOf';
import { useCardOrigin } from '@ValenceScreens/linking/useCardOrigin';
import { useHereMark } from '@ValenceScreens/linking/useHereMark';
import { say } from '@ValenceI18n/say';

/**
 * Libraries gathered by the server each comes from, this server's first, with each server's name
 * and mark.
 *
 * @returns A reader of the groups, given the libraries.
 */
const useLibrariesByOrigin = () => {
  const originOf = useOriginOf();
  const cardOrigin = useCardOrigin();
  const hereMark = useHereMark();

  return <Shelf extends { id: string }>(libraries: readonly Shelf[]) => {
    const keyOf = (shelf: Shelf) => originOf(shelf.id)?.id ?? 'here';

    return [
      ...new Map(
        libraries.map((shelf) => {
          const key = keyOf(shelf);

          return [
            key,
            {
              key,
              name: originOf(shelf.id)?.name ?? say('common.thisServer'),
              mark: key === 'here' ? (hereMark ?? undefined) : cardOrigin(shelf.id).origin,
              libraries: libraries.filter((one) => keyOf(one) === key),
            },
          ] as const;
        }),
      ).values(),
    ].sort((one, other) => Number(one.key !== 'here') - Number(other.key !== 'here'));
  };
};

export { useLibrariesByOrigin };
