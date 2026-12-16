import { PanelCard } from '@ValenceUI/PanelCard';
import { NAME_MAX } from '@ValenceContracts/schemas/ViewerProfile';
import { PanelCardInfo } from '@ValenceScreens/components/PanelCardInfo/PanelCardInfo';
import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Crown as CrownFilledIcon,
  Lock as LockFilledIcon,
  Pen as PenFilledIcon,
  Bin as BinFilledIcon,
  ShieldUser as ShieldUserFilledIcon,
  Unlock as UnlockFilledIcon,
  Hourglass as HourglassFilledIcon,
} from '@keyline-icons/react/fill';
import { ActionMenu } from '@ValenceUI/ActionMenu';
import { ConfirmDialog } from '@ValenceUI/ConfirmDialog';
import { CouldNotRead } from '@ValenceUI/CouldNotRead';
import { Button } from '@ValenceUI/Button';
import { Icon } from '@ValenceUI/Icon';
import { Spinner } from '@ValenceUI/Spinner';
import { notify } from '@ValenceUI/notify';
import { profileQueries } from '@ValenceClient/query/profileQueries';
import { sessionQueries } from '@ValenceClient/query/sessionQueries';
import { changeProfiles } from '@ValenceClient/profiles/changeProfiles';
import { addProfile } from '@ValenceClient/profiles/addProfile';
import type { ProfileColour, ViewerProfile } from '@ValenceContracts/schemas/ViewerProfile';
import { ProfileControlsDialog } from './components/ProfileControlsDialog/ProfileControlsDialog';
import { ProfileTitlesDialog } from './components/ProfileTitlesDialog/ProfileTitlesDialog';
import { ProfileScreenTimeDialog } from './components/ProfileScreenTimeDialog/ProfileScreenTimeDialog';
import { NameDialog } from '@ValenceScreens/components/NameDialog/NameDialog';
import { ProfilePinDialog } from '@ValenceScreens/components/ProfilePinDialog/ProfilePinDialog';
import { ProfileRoster } from '@ValenceScreens/components/ProfileRoster/ProfileRoster';
import type { HouseholdProfilesProps } from './HouseholdProfiles.types';
import { say } from '@ValenceI18n/say';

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
  const [titlesEffect, setTitlesEffect] = useState<'allow' | 'deny'>('deny');
  const [removing, setRemoving] = useState<ViewerProfile | null>(null);
  const [handing, setHanding] = useState<ViewerProfile | null>(null);
  const [unpinning, setUnpinning] = useState<ViewerProfile | null>(null);
  const [isBusy, setIsBusy] = useState(false);

  const whose = accountId === undefined ? {} : { accountId };

  const refresh = async () => {
    await cache.invalidateQueries({ queryKey: profileQueries.key });
    await cache.invalidateQueries({ queryKey: sessionQueries.key });
  };

  const act = async (change: Omit<Parameters<typeof changeProfiles>[0], 'accountId'>) => {
    const refused = await changeProfiles({ ...change, ...whose });

    if (refused !== null) {
      notify.failed(refused);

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

    if ('refused' in made) {
      notify.failed(made.refused);

      return false;
    }

    const isMade =
      !isKids ||
      (await act({ path: `/${made.added.id}/controls`, method: 'PATCH', body: { isKids: true } }));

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
      <CouldNotRead
        said={say('screens.householdProfiles.theProfilesCouldNotBeRead')}
        isTryingAgain={list.isFetching}
        onTryAgain={() => {
          void list.refetch();
        }}
      />
    );
  }

  if (list.data === undefined) {
    return <Spinner size="sm" label={say('common.loading')} />;
  }

  const { profiles } = list.data;
  const controlling = profiles.find((profile) => profile.id === controllingId) ?? null;

  const hasAMenu = profiles.some((profile) => !profile.isOwner || profile.hasPin);

  return (
    <div className="flex flex-col gap-4">
      <PanelCard
        title={say('common.profiles')}
        isFlush
        actions={
          <PanelCardInfo
            label={say('common.aboutName', { name: say('common.profiles') })}
            detail={
              accountId === undefined
                ? say('screens.householdProfiles.eachProfileKeepsItsOwn')
                : say('screens.householdProfiles.theProfilesOnThisAccount')
            }
          />
        }
      >
        <ProfileRoster
          profiles={profiles}
          menuFor={(profile) => (
            <span className="ms-auto flex shrink-0 items-center gap-0.5">
              <Button
                isIconOnly
                variant="ghost"
                size="sm"
                label={say('common.renameName', { name: profile.name })}
                onClick={() => {
                  setRenaming(profile);
                }}
              >
                <Icon of={PenFilledIcon} size={16} />
              </Button>
              <Button
                isIconOnly
                variant="ghost"
                size="sm"
                label={say('screens.householdProfiles.pinForName', { name: profile.name })}
                onClick={() => {
                  setLocking(profile);
                }}
              >
                <Icon of={LockFilledIcon} size={16} />
              </Button>
              <Button
                isIconOnly
                variant="ghost"
                size="sm"
                label={say('screens.householdProfiles.parentalControlsForName', {
                  name: profile.name,
                })}
                disabled={profile.isOwner}
                onClick={() => {
                  setControllingId(profile.id);
                }}
              >
                <Icon of={ShieldUserFilledIcon} size={16} />
              </Button>
              <Button
                isIconOnly
                variant="ghost"
                size="sm"
                label={say('common.forgetName', { name: profile.name })}
                disabled={profile.isOwner}
                onClick={() => {
                  setRemoving(profile);
                }}
              >
                <Icon of={BinFilledIcon} size={16} tone="danger" />
              </Button>
              {profile.isOwner && !profile.hasPin ? (
                hasAMenu ? (
                  <span aria-hidden className="size-8 shrink-0" />
                ) : null
              ) : (
                <ActionMenu
                  label={say('common.changeName', { name: profile.name })}
                  align="end"
                  groups={[
                    ...(profile.hasPin
                      ? [
                          {
                            items: [
                              {
                                id: 'unpin',
                                label: say('screens.householdProfiles.removeThePin'),
                                icon: <Icon of={UnlockFilledIcon} size={16} />,
                                onChoose: () => {
                                  setUnpinning(profile);
                                },
                              },
                            ],
                          },
                        ]
                      : []),
                    ...(profile.isOwner
                      ? []
                      : [
                          {
                            items: [
                              {
                                id: 'screenTime',
                                label: say('screens.householdProfiles.screenTime'),
                                icon: <Icon of={HourglassFilledIcon} size={16} />,
                                onChoose: () => {
                                  setIsTimingFromControls(false);
                                  setTiming(profile);
                                },
                              },
                              ...(profile.isKids
                                ? []
                                : [
                                    {
                                      id: 'owner',
                                      label: say('screens.householdProfiles.makeOwner'),
                                      icon: <Icon of={CrownFilledIcon} size={16} />,
                                      onChoose: () => {
                                        setHanding(profile);
                                      },
                                    },
                                  ]),
                            ],
                          },
                        ]),
                  ]}
                />
              )}
            </span>
          )}
          mayMakeKids
          onAdd={add}
        />

        <NameDialog
          longest={NAME_MAX}
          title={say('common.renameName', { name: renaming?.name ?? '' })}
          initialName={renaming?.name ?? ''}
          isOpen={renaming !== null}
          onClose={() => {
            setRenaming(null);
          }}
          onSave={(name) =>
            renaming === null
              ? Promise.resolve(false)
              : act({
                  path: `/${renaming.id}`,
                  method: 'PATCH',
                  body: { name, colour: renaming.colour },
                })
          }
        />

        <ProfilePinDialog
          name={locking?.name ?? ''}
          {...(pinWait === null
            ? {}
            : { why: say('screens.householdProfiles.chooseYourPinFirst') })}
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

            const isKept = await act({ path: `/${locking.id}/pin`, method: 'PUT', body: { pin } });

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

        <ConfirmDialog
          title={say('common.removeName', { name: removing?.name ?? '' })}
          detail={say('screens.householdProfiles.everythingNameWatchedGoes', {
            name: removing?.name ?? '',
          })}
          confirmLabel={say('common.forget')}
          isDestructive
          isBusy={isBusy}
          isOpen={removing !== null}
          onClose={() => {
            setRemoving(null);
          }}
          onConfirm={() => {
            if (removing === null) {
              return;
            }

            setIsBusy(true);
            void act({ path: `/${removing.id}`, method: 'DELETE' }).then(() => {
              setIsBusy(false);
              setRemoving(null);
            });
          }}
        />

        <ConfirmDialog
          title={say('screens.householdProfiles.makeNameTheOwner', { name: handing?.name ?? '' })}
          detail={say(
            handing?.hasPin === false
              ? 'screens.householdProfiles.nameBecomesTheOwnerWithoutAPin'
              : 'screens.householdProfiles.theOwnerCanChangeTheAccount',
            { name: handing?.name ?? '' },
          )}
          confirmLabel={say('screens.householdProfiles.makeOwner')}
          isBusy={isBusy}
          isOpen={handing !== null}
          onClose={() => {
            setHanding(null);
          }}
          onConfirm={() => {
            if (handing === null) {
              return;
            }

            setIsBusy(true);
            void act({ path: `/${handing.id}/owner`, method: 'POST' }).then(() => {
              setIsBusy(false);
              setHanding(null);
            });
          }}
        />

        <ConfirmDialog
          title={say('screens.householdProfiles.removeNamesPin', { name: unpinning?.name ?? '' })}
          detail={say(
            unpinning?.isOwner === true
              ? 'screens.householdProfiles.anybodyCanThenChooseTheOwner'
              : 'screens.householdProfiles.anybodyCanThenChooseName',
            { name: unpinning?.name ?? '' },
          )}
          confirmLabel={say('screens.householdProfiles.removeThePin')}
          isBusy={isBusy}
          isOpen={unpinning !== null}
          onClose={() => {
            setUnpinning(null);
          }}
          onConfirm={() => {
            if (unpinning === null) {
              return;
            }

            setIsBusy(true);
            void act({ path: `/${unpinning.id}/pin`, method: 'PUT', body: { pin: null } }).then(
              () => {
                setIsBusy(false);
                setUnpinning(null);
              },
            );
          }}
        />
      </PanelCard>
    </div>
  );
};

HouseholdProfiles.displayName = 'HouseholdProfiles';

export { HouseholdProfiles };
