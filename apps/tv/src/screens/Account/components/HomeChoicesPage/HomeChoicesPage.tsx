import { useRef, useState } from "react";
import { Alert } from "react-native";
import type { View } from "react-native";
import { useQuery } from "@tanstack/react-query";
import { useServerHas } from "@ValenceClient/about/useServerHas";
import { leavingOff } from "@ValenceClient/home/leavingOff";
import { useHomePageChoices } from "@ValenceClient/home/useHomePageChoices";
import { useOriginOf } from "@ValenceClient/linking/useOriginOf";
import { useProfileChange } from "@ValenceClient/profiles/useProfileChange";
import { linkingQueries } from "@ValenceClient/query/linkingQueries";
import { profileQueries } from "@ValenceClient/query/profileQueries";
import { giveFocusTo } from "@ValenceTv/navigation/giveFocusTo";
import { ChoicePanel } from "@ValenceTv/components/ChoicePanel/ChoicePanel";
import { ServerHeading } from "@ValenceTv/components/ServerHeading/ServerHeading";
import { SettingGroup } from "@ValenceTv/components/SettingGroup/SettingGroup";
import { SettingRow } from "@ValenceTv/components/SettingRow/SettingRow";
import { AccountPane } from "@ValenceTv/screens/Account/components/AccountPane/AccountPane";
import { tokens } from "@ValenceTv/theme/tokens";
import type { HomeChoicesPageProps } from "@ValenceTv/screens/Account/components/HomeChoicesPage/HomeChoicesPage.types";
import { t } from "@ValenceI18n/t";
import { libraryGlyphOf } from "@ValenceNative/library/libraryGlyphOf";

/**
 * What the home page of the profile watching shows, as a page of its account: its libraries and
 * the genres it leaves off, each opening a list to tick — the libraries under the server each comes
 * from where any comes from a linked one, as the phone lists them — and its seasonal rows, each
 * saved at once, with a way to read the choices again where they could not be read.
 *
 * @param onTop - Told when the remote lands on the page's first row.
 * @param onBelow - Told when the remote lands on any row beneath it.
 */
const HomeChoicesPage = ({ onTop, onBelow }: HomeChoicesPageProps) => {
  const { preferences, isUnreadable, readAgain, libraries, genres, change } = useHomePageChoices();
  const hasSeasonalRows = useServerHas("library.seasonalFilms") === true;
  const watching = useQuery(profileQueries.watching());
  const changeProfile = useProfileChange();
  const originOf = useOriginOf();
  const faces = useQuery(linkingQueries.faces());
  const here = useQuery(linkingQueries.here());
  const [open, setOpen] = useState<"libraries" | "genres" | null>(null);
  const librariesRow = useRef<View>(null);
  const genresRow = useRef<View>(null);
  const openedFrom = useRef<View>(null);
  const profile = watching.data ?? null;

  const sayWhetherKept = (isKept: boolean) => {
    if (!isKept) {
      Alert.alert(t("common.homePage"), t("common.couldNotSaveYourHomePage"));
    }
  };

  const close = () => {
    giveFocusTo(openedFrom.current);
    setOpen(null);
  };

  const isAnyLinked = libraries.some((library) => (library.linkedServerId ?? null) !== null);
  const servers = [...new Set(libraries.flatMap((library) => library.linkedServerId ?? []))];
  const byServer = [
    ...libraries.filter((library) => (library.linkedServerId ?? null) === null),
    ...servers.flatMap((serverId) =>
      libraries.filter((library) => library.linkedServerId === serverId),
    ),
  ];

  const headingOf = (library: (typeof libraries)[number]) => {
    const serverId = library.linkedServerId ?? null;

    if (serverId === null) {
      return (
        <ServerHeading
          serverId={null}
          name={t("common.thisServer")}
          colour={here.data?.colour ?? tokens.colours.muted}
          pictureAt={here.data?.pictureAt ?? null}
        />
      );
    }

    const face = faces.data?.find((one) => one.id === serverId);

    return (
      <ServerHeading
        serverId={serverId}
        name={
          face?.name ??
          originOf(library.id)?.name ??
          t("screens.adminArea.linkedServersPanel.linkedServer")
        }
        colour={face?.colour ?? tokens.colours.muted}
        pictureAt={face?.pictureAt ?? null}
      />
    );
  };
  const shown =
    preferences === null
      ? 0
      : libraries.filter((library) => !preferences.leftOutLibraryIds.includes(library.id)).length;
  const hasLibraries = preferences !== null && libraries.length > 0;
  const hasGenres = preferences !== null && genres.length > 0;
  const firstIs = isUnreadable ? "readAgain" : hasLibraries ? "libraries" : "genres";

  const list =
    open === "libraries" && preferences !== null ? (
      <ChoicePanel
        title={t("common.libraries")}
        onClose={close}
        isMultiple
        choices={byServer.map((library, at) => ({
          id: library.id,
          label: library.name,
          icon: libraryGlyphOf(library.kind),
          ...(isAnyLinked &&
          (at === 0 || library.linkedServerId !== byServer[at - 1]?.linkedServerId)
            ? { above: headingOf(library) }
            : {}),
          isCurrent: !preferences.leftOutLibraryIds.includes(library.id),
        }))}
        onChoose={(id) => {
          void change(leavingOff("library", id)).then(sayWhetherKept);
        }}
      />
    ) : open === "genres" && preferences !== null ? (
      <ChoicePanel
        title={t("common.genresToLeaveOff")}
        onClose={close}
        isMultiple
        choices={genres.map((genre) => ({
          id: genre,
          label: genre,
          isCurrent: preferences.leftOutGenres.includes(genre),
        }))}
        onChoose={(genre) => {
          void change(leavingOff("genre", genre)).then(sayWhetherKept);
        }}
      />
    ) : null;

  return (
    <AccountPane title={t("common.homePage")} list={list} onCloseList={close}>
      <SettingGroup>
        {isUnreadable ? (
          <SettingRow
            label={t("common.thatCouldNotBeRead")}
            detail={t("common.tryAgain")}
            onFocus={onTop}
            onPress={readAgain}
          />
        ) : null}

        {hasLibraries ? (
          <SettingRow
            ref={librariesRow}
            label={t("common.libraries")}
            detail={
              shown === libraries.length
                ? t("common.all")
                : t("common.doneOfTotal", {
                    done: shown.toString(),
                    total: libraries.length.toString(),
                  })
            }
            opensAList
            onFocus={firstIs === "libraries" ? onTop : onBelow}
            onPress={() => {
              openedFrom.current = librariesRow.current;
              setOpen("libraries");
            }}
          />
        ) : null}

        {hasGenres ? (
          <SettingRow
            ref={genresRow}
            label={t("common.genresToLeaveOff")}
            detail={
              preferences.leftOutGenres.length === 0
                ? t("common.none")
                : preferences.leftOutGenres.length.toString()
            }
            isSet={preferences.leftOutGenres.length > 0}
            opensAList
            onFocus={firstIs === "genres" ? onTop : onBelow}
            onPress={() => {
              openedFrom.current = genresRow.current;
              setOpen("genres");
            }}
          />
        ) : null}

        {hasSeasonalRows && profile !== null ? (
          <SettingRow
            label={t("screens.accountArea.profileSettings.seasonalRows")}
            detail={profile.showsSeasonalRows ? t("common.on") : t("common.off")}
            isSet={profile.showsSeasonalRows}
            onFocus={!isUnreadable && !hasLibraries && !hasGenres ? onTop : onBelow}
            onPress={() => {
              void changeProfile({ showsSeasonalRows: !profile.showsSeasonalRows }).then(
                sayWhetherKept,
              );
            }}
          />
        ) : null}
      </SettingGroup>
    </AccountPane>
  );
};

HomeChoicesPage.displayName = "HomeChoicesPage";

export { HomeChoicesPage };
