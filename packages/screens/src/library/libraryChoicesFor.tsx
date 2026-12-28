import { libraryOptionsFor } from '@ValenceClient/library/libraryOptionsFor';
import { WHERE_CHOICE } from '@ValenceClient/library/WHERE_CHOICE';
import type { TabNavChoices } from '@ValenceLabs/core/components/Tabs/Tabs.types';
import type { Library, LibraryKind } from '@ValenceContracts/schemas/Library';
import type { LinkedServerFace, ThisServerFace } from '@ValenceContracts/schemas/LinkSharing';
import { serverPictureUrl } from '@ValenceClient/linking/serverPictureUrl';
import { ServerFace } from '@ValenceScreens/components/ServerFace/ServerFace';
import { say } from '@ValenceI18n/say';

const EVERY = 'all';

const PLACES = [
  {
    place: 'films',
    kinds: ['movies'],
    everyLabel: say('screens.library.libraryChoicesFor.allFilmLibraries'),
    label: say('screens.library.libraryChoicesFor.filmLibrary'),
  },
  {
    place: 'shows',
    kinds: ['shows', 'anime'],
    everyLabel: say('screens.library.libraryChoicesFor.allProgrammeLibraries'),
    label: say('screens.library.libraryChoicesFor.programmeLibrary'),
  },
  {
    place: 'read',
    kinds: ['books'],
    everyLabel: say('screens.library.libraryChoicesFor.allBookLibraries'),
    label: say('screens.library.libraryChoicesFor.bookLibrary'),
  },
] as const satisfies readonly {
  place: 'films' | 'shows' | 'read';
  kinds: readonly LibraryKind[];
  everyLabel: string;
  label: string;
}[];

/**
 * Works out, for films, programmes and books, the choice between the libraries that hold them —
 * offered only where there is more than one library to choose between. Where some of them come from
 * linked servers, the choice is also of where: everything, only this server's own, or only one
 * linked server's, this server's own first, each server shown by its picture or its initial with
 * its libraries set beneath it.
 *
 * @param libraries - Every library there is.
 * @param servers - The servers this one is linked with.
 * @param here - How this server is shown beside them, where it says.
 * @param selectedId - The library the address names, or null for all of them.
 * @param onSelect - Told which library was chosen, or null for all of them, and the place it was
 *   chosen for — which is where choosing one takes you, from anywhere.
 * @returns A choice for each place that has several libraries.
 */
const libraryChoicesFor = (
  libraries: readonly Library[],
  servers: readonly LinkedServerFace[],
  here: ThisServerFace | null,
  selectedId: string | null,
  onSelect: (libraryId: string | null, place: 'films' | 'shows' | 'read') => void,
): Partial<Record<'films' | 'shows' | 'read', TabNavChoices>> =>
  Object.fromEntries(
    PLACES.flatMap(({ place, kinds, everyLabel, label }) => {
      const held = libraries.filter((library) => kinds.some((kind) => kind === library.kind));

      if (held.length < 2) {
        return [];
      }

      const options = libraryOptionsFor(held, servers, EVERY, everyLabel).map((option) => {
        const face =
          option.id === WHERE_CHOICE.here
            ? here === null
              ? null
              : { ...here, picture: serverPictureUrl(null, here.pictureAt) }
            : option.id.startsWith(WHERE_CHOICE.fromPrefix)
              ? (servers
                  .filter((server) => `${WHERE_CHOICE.fromPrefix}${server.id}` === option.id)
                  .map((server) => ({
                    ...server,
                    picture: serverPictureUrl(server.id, server.pictureAt),
                  }))
                  .at(0) ?? null)
              : null;

        return {
          value: option.id,
          label: option.shortLabel,
          nested: option.isNested,
          ...(face === null
            ? {}
            : {
                face: (
                  <ServerFace
                    name={face.name}
                    colour={face.colour}
                    picture={face.picture}
                    className="-m-0.5 size-5 text-[0.625rem]"
                  />
                ),
              }),
        };
      });
      return [
        [
          place,
          {
            label,
            options,
            value: options.some((option) => option.value === selectedId)
              ? (selectedId ?? EVERY)
              : EVERY,
            onValueChange: (id: string) => {
              onSelect(id === EVERY ? null : id, place);
            },
          },
        ],
      ];
    }),
  );

export { libraryChoicesFor };
