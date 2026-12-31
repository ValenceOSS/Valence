import { useQuery } from "@tanstack/react-query";
import { LIBRARY_KIND_NAMES } from "@ValenceClient/library/LIBRARY_KIND_NAMES";
import { hiddenByKind } from "@ValenceClient/library/hiddenByKind";
import { librariesToHide } from "@ValenceClient/library/librariesToHide";
import { useHidden } from "@ValenceClient/library/useHidden";
import { useWatchingProfile } from "@ValenceClient/profiles/useWatchingProfile";
import { libraryQueries } from "@ValenceClient/query/libraryQueries";
import { AGroup } from "@ValenceMobile/components/AGroup/AGroup";
import { ALibrariesByServer } from "@ValenceMobile/components/ALibrariesByServer/ALibrariesByServer";
import { ALibrarySwitch } from "@ValenceMobile/components/ALibrarySwitch/ALibrarySwitch";
import { AnAccountRow } from "@ValenceMobile/components/AnAccountRow/AnAccountRow";
import { libraryGlyphOf } from "@ValenceNative/library/libraryGlyphOf";
import { useConfirmHiding } from "@ValenceNative/library/useConfirmHiding";
import { t } from "@ValenceI18n/t";
import type { TheHiddenProps } from "@ValenceMobile/components/TheAccount/components/TheHidden/TheHidden.types";

/**
 * What this viewer has taken out of their own browsing: a switch for each whole library under the
 * server it comes from, on while it is hidden — hiding one asked first, as hiding anything is — and
 * each kind of media the server holds, with how many of its titles are hidden, opening a page of
 * them.
 *
 * @param onOpen - Told to open one kind's page, by the kind.
 */
const TheHidden = ({ onOpen }: TheHiddenProps) => {
  const watching = useWatchingProfile();
  const hiding = useHidden(watching);
  const listed = useQuery(libraryQueries.all()).data ?? [];
  const libraries = librariesToHide(listed, hiding.entries).map((library) => {
    const found = listed.find((one) => one.id === library.id);

    return { ...library, kind: found?.kind, linkedServerId: found?.linkedServerId ?? null };
  });

  useConfirmHiding(hiding);

  return (
    <>
      <AGroup title={t("common.wholeLibraries")}>
        <ALibrariesByServer
          libraries={libraries}
          rowOf={(library) => (
            <ALibrarySwitch
              key={library.id}
              kind={library.kind}
              name={library.name}
              label={t("screens.accountArea.hiddenPanel.hideTheWholeNameLibrary", {
                name: library.name,
              })}
              isOn={hiding.isHidden({ kind: "library", subjectId: library.id })}
              onToggle={(isHidden) => {
                if (isHidden) {
                  hiding.askLibrary(library.id, library.name);
                } else {
                  hiding.show({ kind: "library", subjectId: library.id });
                }
              }}
            />
          )}
        />
      </AGroup>

      <AGroup title={t("screens.householdProfiles.singleTitles")}>
        {hiddenByKind(listed, hiding.entries).map(({ kind, hidden }) => (
          <AnAccountRow
            key={kind}
            icon={libraryGlyphOf(kind)}
            says={LIBRARY_KIND_NAMES[kind]}
            {...(hidden.length === 0 ? {} : { value: hidden.length.toString() })}
            onPress={() => {
              onOpen(kind);
            }}
          />
        ))}
      </AGroup>
    </>
  );
};

TheHidden.displayName = "TheHidden";

export { TheHidden };
