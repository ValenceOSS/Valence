import { PanelCardInfo } from "@ValenceScreens/components/PanelCardInfo/PanelCardInfo";
import { Card } from "@ValenceLabs/core/components/Card/Card";
import { useState } from "react";
import type { ReactNode } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Hourglass as HourglassFilledIcon } from "@keyline-icons/react/fill";
import { Button } from "@ValenceLabs/core/components/Button/Button";
import { Dialog } from "@ValenceLabs/core/components/Dialog/Dialog";
import { DialogContent } from "@ValenceLabs/core/components/DialogContent/DialogContent";
import { DialogFooter } from "@ValenceLabs/core/components/DialogFooter/DialogFooter";
import { DialogHeader } from "@ValenceLabs/core/components/DialogHeader/DialogHeader";
import { DialogSubtitle } from "@ValenceLabs/core/components/DialogSubtitle/DialogSubtitle";
import { DialogTitle } from "@ValenceLabs/core/components/DialogTitle/DialogTitle";
import { List } from "@ValenceLabs/core/components/List/List";
import { ListRow } from "@ValenceLabs/core/components/ListRow/ListRow";
import { Spinner } from "@ValenceLabs/core/components/Spinner/Spinner";
import { Switch } from "@ValenceLabs/core/components/Switch/Switch";
import { failed } from "@ValenceLabs/core/components/Toast/failed";
import { worked } from "@ValenceLabs/core/components/Toast/worked";
import { profileQueries } from "@ValenceClient/query/profileQueries";
import { screenTimeQueries } from "@ValenceClient/query/screenTimeQueries";
import { changeProfiles } from "@ValenceClient/profiles/changeProfiles";
import { agesFor } from "@ValenceClient/profiles/agesFor";
import type { ProfileControls } from "@ValenceContracts/schemas/ProfileControls";
import type { ProfileLibrary } from "@ValenceContracts/schemas/ProfileLibraries";
import type { LibraryReach } from "@ValenceContracts/schemas/LibraryAccess";
import { libraryLookOf } from "@ValenceScreens/components/AdminArea/libraryLookOf";
import { linkingQueries } from "@ValenceClient/query/linkingQueries";
import { serverPictureUrl } from "@ValenceClient/linking/serverPictureUrl";
import { ServerFace } from "@ValenceScreens/components/ServerFace/ServerFace";
import { LibraryReachList } from "@ValenceScreens/components/LibraryReachList/LibraryReachList";
import { ChildPlugins } from "@ValenceScreens/components/HouseholdProfiles/components/ProfileControlsDialog/components/ChildPlugins/ChildPlugins";
import { TitlesRow } from "@ValenceScreens/components/HouseholdProfiles/components/ProfileControlsDialog/components/TitlesRow/TitlesRow";
import { clockTimeOf } from "@ValenceClient/screenTime/clockTimeOf";
import { hoursInWords } from "@ValenceCore/functions/hoursInWords";
import type { ProfileControlsDialogProps } from "@ValenceScreens/components/HouseholdProfiles/components/ProfileControlsDialog/ProfileControlsDialog.types";
import { t } from "@ValenceI18n/t";

/**
 * Everything an owner decides for one profile in one place: whether it is a kids' one, and what
 * turning that on does, which libraries it sees and up to what age, explicit songs, the single titles
 * blocked or allowed, each kind opened in a sheet of its own, what it may do, the plugins a child may use, and its screen time as it stands with a way into it. Each
 * change is kept as it is made, and the account's own limits still apply on top.
 *
 * @param profile - Whose controls, or nobody while it is closed.
 * @param accountId - Whose account, where an administrator is looking at somebody else's.
 * @param onScreenTime - Told to open the profile's screen time instead.
 * @param onTitles - Told to open the profile's blocked or allowed titles instead.
 * @param onChanging - Handed each change before it is made, to make it once anything it needs first,
 *   such as the owner's PIN, is in place.
 * @param onClose - Told to put it away.
 */
const ProfileControlsDialog = ({
  profile,
  accountId,
  onScreenTime,
  onTitles,
  onChanging = (then) => {
    then();
  },
  onClose,
}: ProfileControlsDialogProps) => {
  const cache = useQueryClient();
  const [isChanging, setIsChanging] = useState<string | null>(null);
  const [saving, setSaving] = useState<keyof ProfileControls | null>(null);
  const [shown, setShown] = useState<Partial<ProfileControls>>({});
  const whose = accountId === undefined ? {} : { accountId };
  const servers = useQuery(linkingQueries.faces());
  const here = useQuery(linkingQueries.here());
  const shelves = useQuery({
    ...profileQueries.libraries(profile?.id ?? "", accountId),
    enabled: profile !== null,
  });
  const isNamedTwice = (shelf: ProfileLibrary) =>
    (shelves.data ?? []).filter(
      (other) =>
        other.name === shelf.name &&
        (other.linkedServerId ?? null) === (shelf.linkedServerId ?? null),
    ).length > 1;
  const titles = useQuery({
    ...profileQueries.titles(profile?.id ?? "", accountId),
    enabled: profile !== null,
  });
  const countOf = (effect: "allow" | "deny") =>
    titles.data === undefined ? null : titles.data.filter((one) => one.effect === effect).length;

  const timed = useQuery({
    ...screenTimeQueries.ofProfile(profile?.id ?? "", accountId),
    enabled: profile !== null,
  });

  const change = async (
    shelf: ProfileLibrary,
    path: string,
    method: "PUT" | "DELETE",
    body?: object,
  ) => {
    if (profile === null) {
      return;
    }

    setIsChanging(shelf.id);

    const refused = await changeProfiles({
      path: `/${profile.id}/libraries/${shelf.id}${path}`,
      method,
      ...(body === undefined ? {} : { body }),
      ...whose,
    });

    setIsChanging(null);

    if (refused !== null) {
      failed(refused);

      return false;
    }

    await cache.invalidateQueries({ queryKey: profileQueries.key });

    return true;
  };

  const keep = async (shelf: ProfileLibrary, changes: Partial<LibraryReach>) => {
    if (changes.mayView !== undefined && changes.mayView !== shelf.mayView) {
      const isKept = await change(shelf, "", changes.mayView ? "PUT" : "DELETE");

      if (!isKept || !changes.mayView || changes.maximumAge === undefined) {
        return isKept;
      }
    }

    const maximumAge = changes.maximumAge === undefined ? shelf.maximumAge : changes.maximumAge;

    return maximumAge === null
      ? change(shelf, "/ceiling", "DELETE")
      : change(shelf, "/ceiling", "PUT", {
          maximumAge,
          allowsUnrated: changes.allowsUnrated ?? shelf.allowsUnrated,
        });
  };

  const letGoOf = (key: keyof ProfileControls) => {
    setShown((now) => Object.fromEntries(Object.entries(now).filter(([held]) => held !== key)));
  };

  const control = async (key: keyof ProfileControls, isOn: boolean) => {
    if (profile === null || saving !== null) {
      return;
    }

    setShown((now) => ({ ...now, [key]: isOn }));
    setSaving(key);

    const refused = await changeProfiles({
      path: `/${profile.id}/controls`,
      method: "PATCH",
      body: { [key]: isOn },
      ...whose,
    });

    if (refused !== null) {
      setSaving(null);
      letGoOf(key);
      failed(refused);

      return;
    }

    await Promise.all([
      cache.invalidateQueries({ queryKey: profileQueries.key }),
      key === "isKids" ? cache.invalidateQueries({ queryKey: screenTimeQueries.key }) : null,
    ]);

    setSaving(null);
    letGoOf(key);

    if (key === "isKids" && isOn) {
      worked(t("screens.householdProfiles.nameIsNowAKidsProfile", { name: profile.name }));
    }
  };

  const name = profile?.name ?? "";
  const title = t("screens.householdProfiles.parentalControls");

  const allowanceOf = (minutes: number | null) =>
    minutes === null ? t("common.noLimit") : hoursInWords(minutes / 60);

  const toggle = (
    key: keyof ProfileControls,
    heading: string,
    description: ReactNode,
    label: string,
  ) =>
    profile === null ? null : (
      <ListRow title={heading} description={description}>
        <Switch
          label={label}
          hideLabel
          checked={shown[key] ?? profile[key]}
          onCheckedChange={() => {
            const isOn = !(shown[key] ?? profile[key]);

            onChanging(() => {
              void control(key, isOn);
            });
          }}
        />
      </ListRow>
    );

  return (
    <Dialog
      label={title}
      open={profile !== null}
      onOpenChange={(open) => {
        if (!open) {
          onClose();
        }
      }}
    >
      <DialogHeader compact>
        <DialogTitle>{title}</DialogTitle>
        <DialogSubtitle>
          {t("screens.householdProfiles.whatNameMayWatchAndDo", { name })}
        </DialogSubtitle>
      </DialogHeader>

      {profile === null ? null : (
        <DialogContent>
          <div className="flex flex-col gap-4">
            <Card padding="none">
              <List inset>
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
              </List>
            </Card>

            <Card
              title={t("screens.householdProfiles.whatNameCanWatch", { name })}
              actions={
                <PanelCardInfo
                  label={t("common.aboutName", {
                    name: t("screens.householdProfiles.whatNameCanWatch", { name }),
                  })}
                  detail={t("screens.householdProfiles.theAccountsOwnLimitsStillApply")}
                />
              }
            >
              {shelves.data === undefined ? (
                <div className="flex justify-center p-4">
                  <Spinner size="sm" label={t("common.loading")} />
                </div>
              ) : (
                <LibraryReachList
                  lookOf={(shelf) =>
                    shelf.kind === undefined ? null : libraryLookOf(shelf.kind, shelf.flavour)
                  }
                  hereFace={
                    here.data === undefined || here.data === null ? null : (
                      <ServerFace
                        name={here.data.name}
                        colour={here.data.colour}
                        picture={serverPictureUrl(null, here.data.pictureAt)}
                        className="size-5 text-[0.625rem]"
                      />
                    )
                  }
                  serverOf={(shelf) => {
                    if ((shelf.linkedServerId ?? null) === null) {
                      return null;
                    }

                    const face = servers.data?.find((one) => one.id === shelf.linkedServerId);
                    const serverName = face?.name ?? shelf.from ?? "";

                    return {
                      id: shelf.linkedServerId ?? "",
                      name: serverName,
                      face: (
                        <ServerFace
                          name={serverName}
                          colour={face?.colour ?? "var(--color-wash)"}
                          picture={
                            face === undefined ? null : serverPictureUrl(face.id, face.pictureAt)
                          }
                          className="size-5 text-[0.625rem]"
                        />
                      ),
                    };
                  }}
                  shelves={shelves.data}
                  whose={name}
                  agesFor={(shelf) => agesFor(shelf, profile.isKids)}
                  describe={(shelf) =>
                    isNamedTwice(shelf) && shelf.itemCount !== undefined
                      ? t("common.count.items", { count: shelf.itemCount })
                      : null
                  }
                  changing={new Set(isChanging === null ? [] : [isChanging])}
                  onChange={(shelf, changes) => {
                    onChanging(() => {
                      void keep(shelf, changes);
                    });
                  }}
                />
              )}
            </Card>

            <Card title={t("common.music")} padding="none">
              <List inset>
                {toggle(
                  "hidesExplicitMusic",
                  t("screens.householdProfiles.hideExplicitSongs"),
                  t("screens.householdProfiles.songsMarkedExplicitStayHidden"),
                  t("screens.householdProfiles.hideExplicitSongsFromName", { name }),
                )}
              </List>
            </Card>

            <Card
              title={t("screens.householdProfiles.singleTitles")}
              actions={
                <PanelCardInfo
                  label={t("common.aboutName", {
                    name: t("screens.householdProfiles.singleTitles"),
                  })}
                  detail={t("screens.householdProfiles.blockOrAllowOneTitle", { name })}
                />
              }
            >
              <div className="flex flex-col divide-y divide-border">
                <TitlesRow
                  title={t("phone.theAccount.parentalControls.blockedTitles")}
                  count={countOf("deny")}
                  onOpen={() => {
                    onTitles(profile, "deny");
                  }}
                />
                <TitlesRow
                  title={t("phone.theAccount.parentalControls.allowedTitles")}
                  count={countOf("allow")}
                  onOpen={() => {
                    onTitles(profile, "allow");
                  }}
                />
              </div>
            </Card>

            <Card title={t("screens.householdProfiles.whatNameCanDo", { name })} padding="none">
              <List inset>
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
              </List>
            </Card>

            {profile.isKids ? (
              <ChildPlugins profile={profile} accountId={accountId} onChanging={onChanging} />
            ) : null}

            <Card
              title={t("screens.householdProfiles.screenTime")}
              {...(timed.data === undefined
                ? {}
                : {
                    actions: (
                      <Button
                        variant="ghost"
                        size="sm"
                        shape="pill"
                        icon={HourglassFilledIcon}
                        onClick={() => {
                          onScreenTime(profile);
                        }}
                      >
                        {t(timed.data.rules === null ? "common.setUp" : "common.change")}
                      </Button>
                    ),
                  })}
            >
              {timed.data === undefined ? null : timed.data.rules === null ? (
                <p className="text-sm text-muted">
                  {t("screens.householdProfiles.noDailyLimitOrBedtime")}
                </p>
              ) : (
                <List>
                  <ListRow title={t("screens.householdProfiles.weekdays")}>
                    <span className="text-sm text-muted">
                      {allowanceOf(timed.data.rules.weekdayMinutes)}
                    </span>
                  </ListRow>

                  <ListRow title={t("screens.householdProfiles.weekends")}>
                    <span className="text-sm text-muted">
                      {allowanceOf(timed.data.rules.weekendMinutes)}
                    </span>
                  </ListRow>

                  <ListRow title={t("screens.householdProfiles.bedtime")}>
                    <span className="text-sm text-muted">
                      {timed.data.rules.bedtime === null
                        ? t("common.none")
                        : t("screens.householdProfiles.bedtimeFromUntil", {
                            from: clockTimeOf(timed.data.rules.bedtime.from),
                            until: clockTimeOf(timed.data.rules.bedtime.until),
                          })}
                    </span>
                  </ListRow>
                </List>
              )}
            </Card>
          </div>
        </DialogContent>
      )}

      <DialogFooter dismiss={{ label: t("common.done"), onChoose: onClose }} />
    </Dialog>
  );
};

ProfileControlsDialog.displayName = "ProfileControlsDialog";

export { ProfileControlsDialog };
