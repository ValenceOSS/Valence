import { Card } from "@ValenceLabs/core/components/Card/Card";
import { NAME_MAX } from "@ValenceContracts/schemas/ViewerProfile";
import { PanelCardInfo } from "@ValenceScreens/components/PanelCardInfo/PanelCardInfo";
import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Crown as CrownFilledIcon,
  Lock as LockFilledIcon,
  Pen as PenFilledIcon,
  Bin as BinFilledIcon,
  ShieldUser as ShieldUserFilledIcon,
  Unlock as UnlockFilledIcon,
  Hourglass as HourglassFilledIcon,
} from "@keyline-icons/react/fill";
import { MoreHorizontal as MoreHorizontalIcon } from "@keyline-icons/react";
import { AlertDialog } from "@ValenceLabs/core/components/AlertDialog/AlertDialog";
import { Button } from "@ValenceLabs/core/components/Button/Button";
import { ButtonMenu } from "@ValenceLabs/core/components/ButtonMenu/ButtonMenu";
import { DropdownItem } from "@ValenceLabs/core/components/DropdownItem/DropdownItem";
import { ErrorState } from "@ValenceLabs/core/components/ErrorState/ErrorState";
import { Spinner } from "@ValenceLabs/core/components/Spinner/Spinner";
import { failed } from "@ValenceLabs/core/components/Toast/failed";
import { profileQueries } from "@ValenceClient/query/profileQueries";
import { sessionQueries } from "@ValenceClient/query/sessionQueries";
import { changeProfiles } from "@ValenceClient/profiles/changeProfiles";
import { addProfile } from "@ValenceClient/profiles/addProfile";
import type { ProfileColour, ViewerProfile } from "@ValenceContracts/schemas/ViewerProfile";
import { ProfileControlsDialog } from "@ValenceScreens/components/HouseholdProfiles/components/ProfileControlsDialog/ProfileControlsDialog";
import { ProfileTitlesDialog } from "@ValenceScreens/components/HouseholdProfiles/components/ProfileTitlesDialog/ProfileTitlesDialog";
import { ProfileScreenTimeDialog } from "@ValenceScreens/components/HouseholdProfiles/components/ProfileScreenTimeDialog/ProfileScreenTimeDialog";
import { NameDialog } from "@ValenceScreens/components/NameDialog/NameDialog";
import { ProfilePinDialog } from "@ValenceScreens/components/ProfilePinDialog/ProfilePinDialog";
import { ProfileRoster } from "@ValenceScreens/components/ProfileRoster/ProfileRoster";
import type { HouseholdProfilesProps } from "@ValenceScreens/components/HouseholdProfiles/HouseholdProfiles.types";
import { t } from "@ValenceI18n/t";

/**
 * The profiles on an account, each with what is done to it most — rename, PIN, parental controls
 * and removing them — a press away at the end of its row, and the rest in a menu beside them, left
 * out where there is nothing else to do. The owner's row keeps the remove button, dimmed, so every
 * row lines up and it is plain the owner’s profile cannot be removed, and keeps room for a menu
 * where another row has one to line up with.
 * Everything its owner — or an administrator — may do to them:
 * add them, a kids' one among them, rename and remove them, give each a PIN, decide what one may
 * watch and do, set how long one may watch each day — back to its controls when reached from them —
 * and hand the account to another. The owner's own profile can be neither removed nor limited, only
 * handed on, and it is what the account shows on the sign-in screen.
 *
 * @param accountId - Whose account, where an administrator is managing somebody else's.
 */
const HouseholdProfiles = ({ accountId }: HouseholdProfilesProps) => {
  const cache = useQueryClient();
  const list = useQuery(profileQueries.list(accountId));
  const [renaming, setRenaming] = useState<ViewerProfile | null>(null);
  const [locking, setLocking] = useState<ViewerProfile | null>(null);
  const [controllingId, setControllingId] = useState<string | null>(null);
  const [pinWait, setPinWait] = useState<{
    make: () => Promise<void>;
    giveUp: () => void;
  } | null>(null);
  const [timing, setTiming] = useState<ViewerProfile | null>(null);
  const [isTimingFromControls, setIsTimingFromControls] = useState(false);
  const [titlesOf, setTitlesOf] = useState<ViewerProfile | null>(null);
  const [titlesEffect, setTitlesEffect] = useState<"allow" | "deny">("deny");
  const [removing, setRemoving] = useState<ViewerProfile | null>(null);
  const [handing, setHanding] = useState<ViewerProfile | null>(null);
  const [unpinning, setUnpinning] = useState<ViewerProfile | null>(null);
  const [isBusy, setIsBusy] = useState(false);

  const whose = accountId === undefined ? {} : { accountId };

  const refresh = async () => {
    await cache.invalidateQueries({ queryKey: profileQueries.key });
    await cache.invalidateQueries({ queryKey: sessionQueries.key });
  };

  const act = async (change: Omit<Parameters<typeof changeProfiles>[0], "accountId">) => {
    const refused = await changeProfiles({ ...change, ...whose });

    if (refused !== null) {
      failed(refused);

      return false;
    }

    await refresh();

    return true;
  };

  /**
   * The owner's profile where it still has no PIN and the owner is the one managing it, which must
   * have one before any parental control holds; an administrator managing somebody else's account
   * is left to the server's own rules.
   *
   * @returns The owner's profile, or nothing where no PIN needs asking for.
   */
  const ownerWithoutAPin = (): ViewerProfile | null => {
    const owner = list.data?.profiles.find((one) => one.isOwner);

    return accountId !== undefined || owner === undefined || owner.hasPin ? null : owner;
  };

  /**
   * Makes a parental control change at once where the owner has a PIN, and otherwise asks the owner
   * to choose one first and makes it once they have, so no child can undo a limit by choosing the
   * owner's profile.
   *
   * @param then - The change.
   */
  const ownerPinFirst = (then: () => void) => {
    const owner = ownerWithoutAPin();

    if (owner === null) {
      then();

      return;
    }

    setPinWait({
      make: () => {
        then();

        return Promise.resolve();
      },
      giveUp: () => undefined,
    });
    setLocking(owner);
  };

  const make = async (name: string, colour: ProfileColour, isKids: boolean) => {
    const made = await addProfile({ name, colour, ...whose });

    if ("refused" in made) {
      failed(made.refused);

      return false;
    }

    const isMade =
      !isKids ||
      (await act({ path: `/${made.added.id}/controls`, method: "PATCH", body: { isKids: true } }));

    if (!isMade || !isKids) {
      await refresh();
    }

    return true;
  };

  const add = (name: string, colour: ProfileColour, isKids: boolean): Promise<boolean> => {
    const owner = isKids ? ownerWithoutAPin() : null;

    if (owner === null) {
      return make(name, colour, isKids);
    }

    return new Promise((resolve) => {
      setPinWait({
        make: async () => {
          resolve(await make(name, colour, isKids));
        },
        giveUp: () => {
          resolve(false);
        },
      });
      setLocking(owner);
    });
  };

  if (list.isError) {
    return (
      <ErrorState
        title={t("screens.householdProfiles.theProfilesCouldNotBeRead")}
        tryingAgain={list.isFetching}
        onTryAgain={() => {
          void list.refetch();
        }}
      />
    );
  }

  if (list.data === undefined) {
    return <Spinner size="sm" label={t("common.loading")} />;
  }

  const { profiles } = list.data;
  const controlling = profiles.find((profile) => profile.id === controllingId) ?? null;

  const hasAMenu = profiles.some((profile) => !profile.isOwner || profile.hasPin);

  return (
    <div className="flex flex-col gap-4">
      <Card
        title={t("common.profiles")}
        actions={
          <PanelCardInfo
            label={t("common.aboutName", { name: t("common.profiles") })}
            detail={
              accountId === undefined
                ? t("screens.householdProfiles.eachProfileKeepsItsOwn")
                : t("screens.householdProfiles.theProfilesOnThisAccount")
            }
          />
        }
      >
        <ProfileRoster
          profiles={profiles}
          menuFor={(profile) => (
            <span className="ms-auto flex shrink-0 items-center gap-0.5">
              <Button
                variant="ghost"
                size="sm"
                label={t("common.renameName", { name: profile.name })}
                onClick={() => {
                  setRenaming(profile);
                }}
                icon={PenFilledIcon}
                tooltip={false}
                morph={false}
              />
              <Button
                variant="ghost"
                size="sm"
                label={t("screens.householdProfiles.pinForName", { name: profile.name })}
                onClick={() => {
                  setLocking(profile);
                }}
                icon={LockFilledIcon}
                tooltip={false}
                morph={false}
              />
              <Button
                variant="ghost"
                size="sm"
                label={t("screens.householdProfiles.parentalControlsForName", {
                  name: profile.name,
                })}
                disabled={profile.isOwner}
                onClick={() => {
                  setControllingId(profile.id);
                }}
                icon={ShieldUserFilledIcon}
                tooltip={false}
                morph={false}
              />
              <Button
                variant="ghost"
                size="sm"
                label={t("common.forgetName", { name: profile.name })}
                disabled={profile.isOwner}
                onClick={() => {
                  setRemoving(profile);
                }}
                icon={BinFilledIcon}
                className="text-error"
                tooltip={false}
                morph={false}
              />
              {profile.isOwner && !profile.hasPin ? (
                hasAMenu ? (
                  <span aria-hidden className="size-8 shrink-0" />
                ) : null
              ) : (
                <Button
                  variant="ghost"
                  size="sm"
                  icon={MoreHorizontalIcon}
                  label={t("common.changeName", { name: profile.name })}
                  tooltip={false}
                  morph={false}
                >
                  <ButtonMenu align="end">
                    {profile.hasPin ? (
                      <DropdownItem
                        icon={UnlockFilledIcon}
                        onClick={() => {
                          setUnpinning(profile);
                        }}
                      >
                        {t("screens.householdProfiles.removeThePin")}
                      </DropdownItem>
                    ) : null}
                    {profile.isOwner ? null : (
                      <DropdownItem
                        icon={HourglassFilledIcon}
                        onClick={() => {
                          setIsTimingFromControls(false);
                          setTiming(profile);
                        }}
                      >
                        {t("screens.householdProfiles.screenTime")}
                      </DropdownItem>
                    )}
                    {profile.isOwner || profile.isKids ? null : (
                      <DropdownItem
                        icon={CrownFilledIcon}
                        onClick={() => {
                          setHanding(profile);
                        }}
                      >
                        {t("screens.householdProfiles.makeOwner")}
                      </DropdownItem>
                    )}
                  </ButtonMenu>
                </Button>
              )}
            </span>
          )}
          mayMakeKids
          onAdd={add}
        />

        <NameDialog
          longest={NAME_MAX}
          title={t("common.renameName", { name: renaming?.name ?? "" })}
          initialName={renaming?.name ?? ""}
          isOpen={renaming !== null}
          onClose={() => {
            setRenaming(null);
          }}
          onSave={(name) =>
            renaming === null
              ? Promise.resolve(false)
              : act({
                  path: `/${renaming.id}`,
                  method: "PATCH",
                  body: { name, colour: renaming.colour },
                })
          }
        />

        <ProfilePinDialog
          name={locking?.name ?? ""}
          {...(pinWait === null ? {} : { why: t("screens.householdProfiles.chooseYourPinFirst") })}
          isOpen={locking !== null}
          onClose={() => {
            pinWait?.giveUp();
            setLocking(null);
            setPinWait(null);
          }}
          onSave={async (pin) => {
            if (locking === null) {
              return false;
            }

            const isKept = await act({ path: `/${locking.id}/pin`, method: "PUT", body: { pin } });

            if (isKept) {
              await pinWait?.make();
            }

            return isKept;
          }}
        />

        <ProfileControlsDialog
          profile={controlling}
          {...whose}
          onChanging={ownerPinFirst}
          onScreenTime={(profile) => {
            setControllingId(null);
            setIsTimingFromControls(true);
            setTiming(profile);
          }}
          onTitles={(profile, effect) => {
            setControllingId(null);
            setTitlesEffect(effect);
            setTitlesOf(profile);
          }}
          onClose={() => {
            setControllingId(null);
          }}
        />

        <ProfileTitlesDialog
          profile={titlesOf}
          effect={titlesEffect}
          {...whose}
          onChanging={ownerPinFirst}
          onClose={() => {
            if (titlesOf !== null) {
              setControllingId(titlesOf.id);
            }

            setTitlesOf(null);
          }}
        />

        <ProfileScreenTimeDialog
          profile={timing}
          {...whose}
          onClose={() => {
            if (isTimingFromControls && timing !== null) {
              setControllingId(timing.id);
            }

            setIsTimingFromControls(false);
            setTiming(null);
          }}
        />

        <AlertDialog
          title={t("common.removeName", { name: removing?.name ?? "" })}
          detail={t("screens.householdProfiles.everythingNameWatchedGoes", {
            name: removing?.name ?? "",
          })}
          confirmLabel={t("common.forget")}
          destructive
          busy={isBusy}
          dismissLabel={t("common.cancel")}
          open={removing !== null}
          onOpenChange={(open) => {
            if (!open) {
              setRemoving(null);
            }
          }}
          onConfirm={() => {
            if (removing === null) {
              return;
            }

            setIsBusy(true);
            void act({ path: `/${removing.id}`, method: "DELETE" }).then(() => {
              setIsBusy(false);
              setRemoving(null);
            });
          }}
        />

        <AlertDialog
          title={t("screens.householdProfiles.makeNameTheOwner", { name: handing?.name ?? "" })}
          detail={t(
            handing?.hasPin === false
              ? "screens.householdProfiles.nameBecomesTheOwnerWithoutAPin"
              : "screens.householdProfiles.theOwnerCanChangeTheAccount",
            { name: handing?.name ?? "" },
          )}
          confirmLabel={t("screens.householdProfiles.makeOwner")}
          busy={isBusy}
          dismissLabel={t("common.cancel")}
          open={handing !== null}
          onOpenChange={(open) => {
            if (!open) {
              setHanding(null);
            }
          }}
          onConfirm={() => {
            if (handing === null) {
              return;
            }

            setIsBusy(true);
            void act({ path: `/${handing.id}/owner`, method: "POST" }).then(() => {
              setIsBusy(false);
              setHanding(null);
            });
          }}
        />

        <AlertDialog
          title={t("screens.householdProfiles.removeNamesPin", { name: unpinning?.name ?? "" })}
          detail={t(
            unpinning?.isOwner === true
              ? "screens.householdProfiles.anybodyCanThenChooseTheOwner"
              : "screens.householdProfiles.anybodyCanThenChooseName",
            { name: unpinning?.name ?? "" },
          )}
          confirmLabel={t("screens.householdProfiles.removeThePin")}
          busy={isBusy}
          dismissLabel={t("common.cancel")}
          open={unpinning !== null}
          onOpenChange={(open) => {
            if (!open) {
              setUnpinning(null);
            }
          }}
          onConfirm={() => {
            if (unpinning === null) {
              return;
            }

            setIsBusy(true);
            void act({ path: `/${unpinning.id}/pin`, method: "PUT", body: { pin: null } }).then(
              () => {
                setIsBusy(false);
                setUnpinning(null);
              },
            );
          }}
        />
      </Card>
    </div>
  );
};

HouseholdProfiles.displayName = "HouseholdProfiles";

export { HouseholdProfiles };
