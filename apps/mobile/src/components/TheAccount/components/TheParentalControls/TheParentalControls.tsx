import { useState } from "react";
import { Ban, CircleCheck, Hourglass } from "@keyline-icons/react-native";
import { StyleSheet, View } from "react-native";
import { useQuery } from "@tanstack/react-query";
import { useServerHas } from "@ValenceClient/about/useServerHas";
import { reachInWords } from "@ValenceClient/profiles/reachInWords";
import { useManageProfiles } from "@ValenceClient/profiles/useManageProfiles";
import { linkingQueries } from "@ValenceClient/query/linkingQueries";
import { profileQueries } from "@ValenceClient/query/profileQueries";
import { screenTimeQueries } from "@ValenceClient/query/screenTimeQueries";
import type { LibraryReach } from "@ValenceContracts/schemas/LibraryAccess";
import type { ProfileControls } from "@ValenceContracts/schemas/ProfileControls";
import type { ProfileLibrary } from "@ValenceContracts/schemas/ProfileLibraries";
import { AGroup } from "@ValenceMobile/components/AGroup/AGroup";
import { AServerHeading } from "@ValenceMobile/components/AServerHeading/AServerHeading";
import { ASpinner } from "@ValenceMobile/components/ASpinner/ASpinner";
import { Words } from "@ValenceMobile/components/Words/Words";
import { AControlRow } from "@ValenceMobile/components/AControlRow/AControlRow";
import { ALibraryReachSheet } from "@ValenceMobile/components/TheAccount/components/TheParentalControls/components/ALibraryReachSheet/ALibraryReachSheet";
import { libraryGlyphOf } from "@ValenceNative/library/libraryGlyphOf";
import { AnAccountRow } from "@ValenceMobile/components/AnAccountRow/AnAccountRow";
import { useOwnersPinFirst } from "@ValenceMobile/components/TheAccount/useOwnersPinFirst";
import { useTheColours } from "@ValenceMobile/theme/useTheColours";
import type { TheParentalControlsProps } from "@ValenceMobile/components/TheAccount/components/TheParentalControls/TheParentalControls.types";
import { t } from "@ValenceI18n/t";

const styles = StyleSheet.create({
  padded: { padding: 16 },
});

/**
 * What one profile may watch and do, as the account's owner sets it: a child's profile or not, how
 * far it may watch in each library, its screen time, on a page of its own, explicit songs, single
 * titles blocked or allowed, asking for things, joining watch parties and changing its own
 * settings, and the plugins a child may use. Each change is kept as it is made, once the owner's own profile has a PIN, since a
 * limit a child can undo by choosing the owner's profile is no limit.
 *
 * @param profileId - The profile.
 * @param onOpen - Told to open its screen time, or the titles it is blocked from or allowed past
 *   its limits.
 */
const TheParentalControls = ({ profileId, onOpen }: TheParentalControlsProps) => {
  const colours = useTheColours();
  const manage = useManageProfiles();
  const { first, sheet } = useOwnersPinFirst();
  const list = useQuery(profileQueries.list());
  const shelves = useQuery(profileQueries.libraries(profileId));
  const titles = useQuery(profileQueries.titles(profileId));
  const hasChildPlugins = useServerHas("profiles.childPlugins") === true;
  const screenTime = useQuery(screenTimeQueries.ofProfile(profileId));
  const faces = useQuery(linkingQueries.faces());
  const here = useQuery(linkingQueries.here());
  const [shown, setShown] = useState<Partial<ProfileControls>>({});
  const [problem, setProblem] = useState<string | null>(null);
  const [choosingId, setChoosingId] = useState<string | null>(null);
  const [allowing, setAllowing] = useState<{ id: string; isAllowed: boolean } | null>(null);
  const profile = list.data?.profiles.find((one) => one.id === profileId) ?? null;
  const plugins = useQuery({
    ...profileQueries.plugins(profileId),
    enabled: hasChildPlugins && profile?.isKids === true,
  });

  if (profile === null) {
    return list.isError ? (
      <Words tone="danger">{t("screens.householdProfiles.theProfilesCouldNotBeRead")}</Words>
    ) : (
      <ASpinner colour={colours.textMuted} />
    );
  }

  const { name } = profile;

  const act = async (change: Parameters<typeof manage>[0]) => {
    setProblem(null);

    const refused = await manage(change);

    if (refused !== null) {
      setProblem(refused);
    }

    return refused === null;
  };

  const control = (key: keyof ProfileControls, isOn: boolean) => {
    first(async () => {
      setShown((now) => ({ ...now, [key]: isOn }));
      await act({ path: `/${profile.id}/controls`, method: "PATCH", body: { [key]: isOn } });
      setShown((now) => Object.fromEntries(Object.entries(now).filter(([held]) => held !== key)));
    });
  };

  const allow = (id: string, isAllowed: boolean) => {
    first(async () => {
      setAllowing({ id, isAllowed });
      await act({
        path: `/${profile.id}/plugins/${encodeURIComponent(id)}`,
        method: "PUT",
        body: { isAllowed },
      });
      setAllowing(null);
    });
  };

  const reach = (shelf: ProfileLibrary, changes: Partial<LibraryReach>) => {
    const at = `/${profile.id}/libraries/${shelf.id}`;

    first(async () => {
      if (changes.mayView !== undefined && changes.mayView !== shelf.mayView) {
        const isKept = await act({ path: at, method: changes.mayView ? "PUT" : "DELETE" });

        if (!isKept || !changes.mayView || changes.maximumAge === undefined) {
          return;
        }
      }

      const maximumAge = changes.maximumAge === undefined ? shelf.maximumAge : changes.maximumAge;

      await act(
        maximumAge === null
          ? { path: `${at}/ceiling`, method: "DELETE" }
          : {
              path: `${at}/ceiling`,
              method: "PUT",
              body: { maximumAge, allowsUnrated: changes.allowsUnrated ?? shelf.allowsUnrated },
            },
      );
    });
  };

  const toggle = (key: keyof ProfileControls, title: string, detail: string, label: string) => (
    <AControlRow
      title={title}
      detail={detail}
      label={label}
      isOn={shown[key] ?? profile[key]}
      onToggle={(isOn) => {
        control(key, isOn);
      }}
    />
  );

  const countOf = (effect: "allow" | "deny") =>
    titles.data === undefined
      ? {}
      : { value: `${titles.data.filter((one) => one.effect === effect).length}` };

  const all = shelves.data ?? [];
  const serverOf = (shelf: ProfileLibrary) => shelf.linkedServerId ?? null;
  const own = all.filter((shelf) => serverOf(shelf) === null);
  const hearsMusic = all.some((shelf) => shelf.kind === "music" && shelf.mayView);
  const servers = [
    ...new Map(
      all.flatMap((shelf) => {
        const server = serverOf(shelf);

        return server === null ? [] : [[server, shelf.from ?? shelf.name] as const];
      }),
    ),
  ];

  const rowOf = (shelf: ProfileLibrary) => {
    return (
      <AnAccountRow
        key={shelf.id}
        icon={libraryGlyphOf(shelf.kind)}
        says={shelf.name}
        value={reachInWords(shelf)}
        onPress={() => {
          setChoosingId(shelf.id);
        }}
      />
    );
  };

  return (
    <>
      <AGroup>
        {toggle(
          "isKids",
          t("screens.profileFace.kidsProfile"),
          t(
            profile.isKids
              ? "screens.householdProfiles.turningItOffLiftsEveryLimit"
              : "screens.householdProfiles.aSimplerHomeForChildren",
          ),
          t("screens.householdProfiles.makeNameAKidsProfile", { name }),
        )}
      </AGroup>

      <AGroup>
        <AnAccountRow
          icon={Hourglass}
          says={t("screens.householdProfiles.screenTime")}
          {...(screenTime.data === undefined
            ? {}
            : { value: t(screenTime.data.rules === null ? "common.off" : "common.on") })}
          onPress={() => {
            onOpen("screenTime");
          }}
        />
      </AGroup>

      <AGroup title={t("screens.householdProfiles.whatNameCanWatch", { name })}>
        {shelves.data === undefined ? (
          <View style={styles.padded}>
            {shelves.isError ? (
              <Words tone="danger">{t("common.thatCouldNotBeRead")}</Words>
            ) : (
              <ASpinner colour={colours.textMuted} />
            )}
          </View>
        ) : all.length === 0 ? (
          <View style={styles.padded}>
            <Words tone="muted">{t("common.thereAreNoLibrariesYet")}</Words>
          </View>
        ) : servers.length === 0 ? (
          own.map(rowOf)
        ) : (
          [
            ...(own.length === 0
              ? []
              : [
                  <AServerHeading
                    key="here"
                    serverId={null}
                    name={t("common.thisServer")}
                    colour={here.data?.colour ?? colours.textMuted}
                    pictureAt={here.data?.pictureAt ?? null}
                  />,
                  ...own.map(rowOf),
                ]),
            ...servers.flatMap(([serverId, serverName]) => {
              const face = faces.data?.find((one) => one.id === serverId);

              return [
                <AServerHeading
                  key={serverId}
                  serverId={serverId}
                  name={face?.name ?? serverName}
                  colour={face?.colour ?? colours.textMuted}
                  pictureAt={face?.pictureAt ?? null}
                />,
                ...all.filter((shelf) => serverOf(shelf) === serverId).map(rowOf),
              ];
            }),
          ]
        )}
      </AGroup>

      {hearsMusic ? (
        <AGroup title={t("common.music")}>
          {toggle(
            "hidesExplicitMusic",
            t("screens.householdProfiles.hideExplicitSongs"),
            t("screens.householdProfiles.songsMarkedExplicitStayHidden"),
            t("screens.householdProfiles.hideExplicitSongsFromName", { name }),
          )}
        </AGroup>
      ) : null}

      <AGroup title={t("screens.householdProfiles.singleTitles")}>
        <AnAccountRow
          icon={Ban}
          says={t("common.blocked")}
          {...countOf("deny")}
          onPress={() => {
            onOpen("blocked");
          }}
        />
        <AnAccountRow
          icon={CircleCheck}
          says={t("common.allowed")}
          {...countOf("allow")}
          onPress={() => {
            onOpen("allowed");
          }}
        />
      </AGroup>

      <AGroup title={t("screens.householdProfiles.whatNameCanDo", { name })}>
        {toggle(
          "mayRequest",
          t("common.requests"),
          t("screens.householdProfiles.askForThingsToBeAdded"),
          t("screens.householdProfiles.letNameAskForThings", { name }),
        )}
        {toggle(
          "mayJoinParties",
          t("screens.householdProfiles.watchParties"),
          t("screens.householdProfiles.joinAWatchParty"),
          t("screens.householdProfiles.letNameJoinWatchParties", { name }),
        )}
        {toggle(
          "mayChangeSettings",
          t("common.settings"),
          t("screens.householdProfiles.changeTheirOwnSettings"),
          t("screens.householdProfiles.letNameChangeTheirOwnSettings", { name }),
        )}
      </AGroup>

      {!profile.isKids || plugins.data === undefined || plugins.data.length === 0 ? null : (
        <>
          <AGroup title={t("common.plugins")}>
            {plugins.data.map((plugin) => (
              <AControlRow
                key={plugin.id}
                title={plugin.name}
                detail={plugin.description}
                label={t("screens.householdProfiles.letNameUsePlugin", {
                  name,
                  plugin: plugin.name,
                })}
                isOn={allowing?.id === plugin.id ? allowing.isAllowed : plugin.isAllowed}
                onToggle={(isOn) => {
                  allow(plugin.id, isOn);
                }}
              />
            ))}
          </AGroup>
          <Words size="small" tone="muted">
            {t("screens.householdProfiles.theseSayTheySuitChildren", { name })}
          </Words>
        </>
      )}

      {problem === null ? null : <Words tone="danger">{problem}</Words>}

      <ALibraryReachSheet
        shelf={all.find((shelf) => shelf.id === choosingId) ?? null}
        whose={name}
        isKids={profile.isKids}
        onChange={reach}
        onClose={() => {
          setChoosingId(null);
        }}
      />

      {sheet}
    </>
  );
};

TheParentalControls.displayName = "TheParentalControls";

export { TheParentalControls };
