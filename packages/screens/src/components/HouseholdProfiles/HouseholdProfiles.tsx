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
  FolderLock as FolderLockFilledIcon,
  Unlock as UnlockFilledIcon,
  Inbox as InboxFilledIcon,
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
import type { ViewerProfile } from '@ValenceContracts/schemas/ViewerProfile';
import { AccountFaceCard } from './components/AccountFaceCard/AccountFaceCard';
import { ProfileLimitsDialog } from './components/ProfileLimitsDialog/ProfileLimitsDialog';
import { NameDialog } from '@ValenceScreens/components/NameDialog/NameDialog';
import { ProfilePinDialog } from '@ValenceScreens/components/ProfilePinDialog/ProfilePinDialog';
import { ProfileRoster } from '@ValenceScreens/components/ProfileRoster/ProfileRoster';
import type { HouseholdProfilesProps } from './HouseholdProfiles.types';
import { say } from '@ValenceI18n/say';

/**
 * The profiles on an account, each with what is done to it most — rename, PIN, what they may watch
 * and removing them — a press away at the end of its row, and the rest in a menu beside them, left
 * out where there is nothing else to do. The owner's row keeps the remove button, dimmed, so every
 * row lines up and it is plain the owner’s profile cannot be removed, and keeps room for a menu
 * where another row has one to line up with.
 * Everything its owner — or an administrator — may do to them:
 * add, rename and remove them, give each a PIN, stop one asking for things, narrow what one may
 * watch, and hand the account to another. The owner's own profile can be neither removed nor
 * limited, only handed on. Once more than one person watches, the owner may also give the account a
 * name and picture of its own.
 *
 * @param accountId - Whose account, where an administrator is managing somebody else's.
 */
const HouseholdProfiles = ({ accountId }: HouseholdProfilesProps) => {
  const cache = useQueryClient();
  const list = useQuery(profileQueries.list(accountId));
  const [renaming, setRenaming] = useState<ViewerProfile | null>(null);
  const [locking, setLocking] = useState<ViewerProfile | null>(null);
  const [limiting, setLimiting] = useState<ViewerProfile | null>(null);
  const [removing, setRemoving] = useState<ViewerProfile | null>(null);
  const [handing, setHanding] = useState<ViewerProfile | null>(null);
  const [unpinning, setUnpinning] = useState<ViewerProfile | null>(null);
  const [stopping, setStopping] = useState<ViewerProfile | null>(null);
  const [isBusy, setIsBusy] = useState(false);

  const act = async (change: Omit<Parameters<typeof changeProfiles>[0], 'accountId'>) => {
    const refused = await changeProfiles({
      ...change,
      ...(accountId === undefined ? {} : { accountId }),
    });

    if (refused !== null) {
      notify.failed(refused);

      return false;
    }

    await cache.invalidateQueries({ queryKey: profileQueries.key });
    await cache.invalidateQueries({ queryKey: sessionQueries.key });

    return true;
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
  const owner = profiles.find((profile) => profile.isOwner);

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
                label={say('screens.householdProfiles.whatNameCanWatch', { name: profile.name })}
                disabled={profile.isOwner}
                onClick={() => {
                  setLimiting(profile);
                }}
              >
                <Icon of={FolderLockFilledIcon} size={16} />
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
                                id: 'requests',
                                label: profile.mayRequest
                                  ? say('screens.householdProfiles.stopRequests')
                                  : say('screens.householdProfiles.allowRequests'),
                                icon: <Icon of={InboxFilledIcon} size={16} />,
                                onChoose: () => {
                                  if (profile.mayRequest) {
                                    setStopping(profile);

                                    return;
                                  }

                                  void act({
                                    path: `/${profile.id}/may-request`,
                                    method: 'PUT',
                                    body: { mayRequest: true },
                                  });
                                },
                              },
                              {
                                id: 'owner',
                                label: say('screens.householdProfiles.makeOwner'),
                                icon: <Icon of={CrownFilledIcon} size={16} />,
                                onChoose: () => {
                                  setHanding(profile);
                                },
                              },
                            ],
                          },
                        ]),
                  ]}
                />
              )}
            </span>
          )}
          onAdd={(name, colour) => act({ path: '', method: 'POST', body: { name, colour } })}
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
          isOpen={locking !== null}
          onClose={() => {
            setLocking(null);
          }}
          onSave={(pin) =>
            locking === null
              ? Promise.resolve(false)
              : act({ path: `/${locking.id}/pin`, method: 'PUT', body: { pin } })
          }
        />

        <ProfileLimitsDialog
          profile={limiting}
          {...(accountId === undefined ? {} : { accountId })}
          onClose={() => {
            setLimiting(null);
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
          detail={say('screens.householdProfiles.theOwnerCanChangeTheAccount', {
            name: handing?.name ?? '',
          })}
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
          detail={say('screens.householdProfiles.anybodyCanThenChooseName', {
            name: unpinning?.name ?? '',
          })}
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

        <ConfirmDialog
          title={say('screens.householdProfiles.stopNameRequesting', {
            name: stopping?.name ?? '',
          })}
          detail={say('screens.householdProfiles.nameCanNoLongerAsk', {
            name: stopping?.name ?? '',
          })}
          confirmLabel={say('screens.householdProfiles.stopRequests')}
          isBusy={isBusy}
          isOpen={stopping !== null}
          onClose={() => {
            setStopping(null);
          }}
          onConfirm={() => {
            if (stopping === null) {
              return;
            }

            setIsBusy(true);
            void act({
              path: `/${stopping.id}/may-request`,
              method: 'PUT',
              body: { mayRequest: false },
            }).then(() => {
              setIsBusy(false);
              setStopping(null);
            });
          }}
        />
      </PanelCard>

      {accountId === undefined && owner !== undefined && profiles.length > 1 ? (
        <AccountFaceCard ownerId={owner.id} ownerName={owner.name} />
      ) : null}
    </div>
  );
};

HouseholdProfiles.displayName = 'HouseholdProfiles';

export { HouseholdProfiles };
