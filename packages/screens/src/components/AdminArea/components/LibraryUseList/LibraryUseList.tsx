import { IconTile } from "@ValenceScreens/components/IconTile/IconTile";
import { libraryLookOf } from "@ValenceScreens/components/AdminArea/libraryLookOf";
import { SwitchList } from "@ValenceScreens/components/AdminArea/components/SwitchList/SwitchList";
import type { LibraryUseListProps } from "@ValenceScreens/components/AdminArea/components/LibraryUseList/LibraryUseList.types";
import { t } from "@ValenceI18n/t";

/**
 * Which libraries something is used for, as the libraries themselves — each drawn as the Libraries
 * page draws it, with a switch — all on where it is used for every library. Switching some off keeps
 * it to the rest; switching them all on again leaves it used for every library, those added later
 * too. The last one on stays on, since something used for no library is used for nothing.
 *
 * @param libraries - The libraries it could be used for.
 * @param chosen - The ids of those it is kept to, or none where it is used for every one.
 * @param onChange - Told the ids it is kept to, or none for every library.
 */
const LibraryUseList = ({ libraries, chosen, onChange }: LibraryUseListProps) => {
  const isOn = (id: string) => chosen.length === 0 || chosen.includes(id);
  const onCount = libraries.filter((library) => isOn(library.id)).length;

  return (
    <SwitchList
      label={t("common.libraries")}
      items={libraries.map((library) => {
        const look = libraryLookOf(library.kind, library.flavour);

        return {
          id: library.id,
          name: library.name,
          detail: t("common.count.items", { count: library.itemCount }),
          face: <IconTile of={look.icon} colour={look.colour} />,
        };
      })}
      isOn={isOn}
      isLocked={(id) => isOn(id) && onCount === 1}
      onToggle={(id) => {
        const next = libraries
          .filter((one) => (one.id === id ? !isOn(id) : isOn(one.id)))
          .map((one) => one.id);

        onChange(next.length === libraries.length ? [] : next);
      }}
    />
  );
};

LibraryUseList.displayName = "LibraryUseList";

export { LibraryUseList };
