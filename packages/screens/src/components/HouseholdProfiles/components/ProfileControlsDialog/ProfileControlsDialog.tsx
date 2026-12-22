import { PanelCardInfo } from '@ValenceScreens/components/PanelCardInfo/PanelCardInfo';
import { PanelCard } from '@ValenceUI/PanelCard';
import { useState } from 'react';
import type { ReactNode } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Hourglass as HourglassFilledIcon } from '@keyline-icons/react/fill';
import { Button } from '@ValenceUI/Button';
import { DialogCompanion } from '@ValenceUI/DialogCompanion';
import { DialogContent } from '@ValenceUI/DialogContent';
import { DialogFooter } from '@ValenceUI/DialogFooter';
import { DialogTitle } from '@ValenceUI/DialogTitle';
import { Icon } from '@ValenceUI/Icon';
import { SettingList } from '@ValenceUI/SettingList';
import { SettingRow } from '@ValenceUI/SettingRow';
import { Spinner } from '@ValenceUI/Spinner';
import { Switch } from '@ValenceUI/Switch';
import { notify } from '@ValenceUI/notify';
import { profileQueries } from '@ValenceClient/query/profileQueries';
import { screenTimeQueries } from '@ValenceClient/query/screenTimeQueries';
import { changeProfiles } from '@ValenceClient/profiles/changeProfiles';
import { agesFor } from '@ValenceClient/profiles/agesFor';
import type { ProfileControls } from '@ValenceContracts/schemas/ProfileControls';
import type { ProfileLibrary } from '@ValenceContracts/schemas/ProfileLibraries';
import type { LibraryReach } from '@ValenceContracts/schemas/LibraryAccess';
import { libraryLookOf } from '@ValenceScreens/components/AdminArea/libraryLookOf';
import { linkingQueries } from '@ValenceClient/query/linkingQueries';
import { serverPictureUrl } from '@ValenceClient/linking/serverPictureUrl';
import { ServerFace } from '@ValenceScreens/components/ServerFace/ServerFace';
import { LibraryReachList } from '@ValenceScreens/components/LibraryReachList/LibraryReachList';
import { ChildPlugins } from './components/ChildPlugins/ChildPlugins';
import { TitlesRow } from './components/TitlesRow/TitlesRow';
import { clockTimeOf } from '@ValenceClient/screenTime/clockTimeOf';
import { hoursInWords } from '@ValenceCore/functions/hoursInWords';
import type { ProfileControlsDialogProps } from './ProfileControlsDialog.types';
import { say } from '@ValenceI18n/say';
import { sayCount } from '@ValenceI18n/sayCount';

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
    ...profileQueries.libraries(profile?.id ?? '', accountId),
    enabled: profile !== null,
  });
  const isNamedTwice = (shelf: ProfileLibrary) =>
    (shelves.data ?? []).filter(
      (other) =>
        other.name === shelf.name &&
        (other.linkedServerId ?? null) === (shelf.linkedServerId ?? null),
    ).length > 1;
  const titles = useQuery({
    ...profileQueries.titles(profile?.id ?? '', accountId),
    enabled: profile !== null,
  });
  const countOf = (effect: 'allow' | 'deny') =>
    titles.data === undefined ? null : titles.data.filter((one) => one.effect === effect).length;

  const timed = useQuery({
    ...screenTimeQueries.ofProfile(profile?.id ?? '', accountId),
    enabled: profile !== null,
  });

  const change = async (
    shelf: ProfileLibrary,
    path: string,
    method: 'PUT' | 'DELETE',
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
      notify.failed(refused);

      return false;
    }

    await cache.invalidateQueries({ queryKey: profileQueries.key });

    return true;
  };

  const keep = async (shelf: ProfileLibrary, changes: Partial<LibraryReach>) => {
    if (changes.mayView !== undefined && changes.mayView !== shelf.mayView) {
      const isKept = await change(shelf, '', changes.mayView ? 'PUT' : 'DELETE');

      if (!isKept || !changes.mayView || changes.maximumAge === undefined) {
        return isKept;
      }
    }

    const maximumAge = changes.maximumAge === undefined ? shelf.maximumAge : changes.maximumAge;

    return maximumAge === null
      ? change(shelf, '/ceiling', 'DELETE')
      : change(shelf, '/ceiling', 'PUT', {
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
      method: 'PATCH',
      body: { [key]: isOn },
      ...whose,
    });

    if (refused !== null) {
      setSaving(null);
      letGoOf(key);
      notify.failed(refused);

      return;
    }

    await Promise.all([
      cache.invalidateQueries({ queryKey: profileQueries.key }),
      key === 'isKids' ? cache.invalidateQueries({ queryKey: screenTimeQueries.key }) : null,
    ]);

    setSaving(null);
    letGoOf(key);

    if (key === 'isKids' && isOn) {
      notify.worked(say('screens.householdProfiles.nameIsNowAKidsProfile', { name: profile.name }));
    }
  };

  const name = profile?.name ?? '';
  const title = say('screens.householdProfiles.parentalControls');

  const allowanceOf = (minutes: number | null) =>
    minutes === null ? say('common.noLimit') : hoursInWords(minutes / 60);

  const toggle = (
    key: keyof ProfileControls,
    heading: string,
    description: ReactNode,
    label: string,
  ) =>
    profile === null ? null : (
      <SettingRow title={heading} description={description}>
        <Switch
          label={label}
          isLabelHidden
          isOn={shown[key] ?? profile[key]}
          onToggle={() => {
            const isOn = !(shown[key] ?? profile[key]);

            onChanging(() => {
              void control(key, isOn);
            });
          }}
        />
      </SettingRow>
    );

  return (
    <DialogCompanion label={title} isOpen={profile !== null} onClose={onClose}>
      <DialogTitle
        size="compact"
        title={title}
        detail={say('screens.householdProfiles.whatNameMayWatchAndDo', { name })}
        isDetailWrapped
      />

      {profile === null ? null : (
        <DialogContent className="flex flex-col gap-4">
          <PanelCard isFlush>
            <SettingList isInset>
              {toggle(
                'isKids',
                say('screens.profileFace.kidsProfile'),
                say(
                  profile.isKids
                    ? 'screens.householdProfiles.turningItOffLiftsEveryLimit'
                    : 'screens.householdProfiles.aSimplerHomeForChildren',
                ),
                say('screens.householdProfiles.makeNameAKidsProfile', { name }),
              )}
            </SettingList>
          </PanelCard>

          <PanelCard
            title={say('screens.householdProfiles.whatNameCanWatch', { name })}
            isFlush
            actions={
              <PanelCardInfo
                label={say('common.aboutName', {
                  name: say('screens.householdProfiles.whatNameCanWatch', { name }),
                })}
                detail={say('screens.householdProfiles.theAccountsOwnLimitsStillApply')}
              />
            }
          >
            {shelves.data === undefined ? (
              <div className="flex justify-center p-4">
                <Spinner size="sm" label={say('common.loading')} />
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
                  const serverName = face?.name ?? shelf.from ?? '';

                  return {
                    id: shelf.linkedServerId ?? '',
                    name: serverName,
                    face: (
                      <ServerFace
                        name={serverName}
                        colour={face?.colour ?? 'var(--surface-active)'}
                        picture={
                          face === undefined ? null : serverPictureUrl(face.id, face.pictureAt)
                        }
                        className="size-5 text-[0.625rem]"
                      />
                    ),
                  };
                }}
                isInset
                shelves={shelves.data}
                whose={name}
                agesFor={(shelf) => agesFor(shelf, profile.isKids)}
                describe={(shelf) =>
                  isNamedTwice(shelf) && shelf.itemCount !== undefined
                    ? sayCount('common.count.items', shelf.itemCount)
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
          </PanelCard>

          <PanelCard title={say('common.music')} isFlush>
            <SettingList isInset>
              {toggle(
                'hidesExplicitMusic',
                say('screens.householdProfiles.hideExplicitSongs'),
                say('screens.householdProfiles.songsMarkedExplicitStayHidden'),
                say('screens.householdProfiles.hideExplicitSongsFromName', { name }),
              )}
            </SettingList>
          </PanelCard>

          <PanelCard
            title={say('screens.householdProfiles.singleTitles')}
            actions={
              <PanelCardInfo
                label={say('common.aboutName', {
                  name: say('screens.householdProfiles.singleTitles'),
                })}
                detail={say('screens.householdProfiles.blockOrAllowOneTitle', { name })}
              />
            }
            isFlush
          >
            <SettingList isInset>
              <TitlesRow
                title={say('phone.theAccount.parentalControls.blockedTitles')}
                count={countOf('deny')}
                onOpen={() => {
                  onTitles(profile, 'deny');
                }}
              />
              <TitlesRow
                title={say('phone.theAccount.parentalControls.allowedTitles')}
                count={countOf('allow')}
                onOpen={() => {
                  onTitles(profile, 'allow');
                }}
              />
            </SettingList>
          </PanelCard>

          <PanelCard title={say('screens.householdProfiles.whatNameCanDo', { name })} isFlush>
            <SettingList isInset>
              {toggle(
                'mayRequest',
                say('common.requests'),
                say('screens.householdProfiles.askForThingsToBeAdded'),
                say('screens.householdProfiles.letNameAskForThings', { name }),
              )}

              {toggle(
                'mayJoinParties',
                say('screens.householdProfiles.watchParties'),
                say('screens.householdProfiles.joinAWatchParty'),
                say('screens.householdProfiles.letNameJoinWatchParties', { name }),
              )}

              {toggle(
                'mayChangeSettings',
                say('common.settings'),
                say('screens.householdProfiles.changeTheirOwnSettings'),
                say('screens.householdProfiles.letNameChangeTheirOwnSettings', { name }),
              )}
            </SettingList>
          </PanelCard>

          {profile.isKids ? (
            <ChildPlugins profile={profile} accountId={accountId} onChanging={onChanging} />
          ) : null}

          <PanelCard
            title={say('screens.householdProfiles.screenTime')}
            isFlush
            {...(timed.data === undefined
              ? {}
              : {
                  actions: (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        onScreenTime(profile);
                      }}
                    >
                      {say(timed.data.rules === null ? 'common.setUp' : 'common.change')}
                      <Icon of={HourglassFilledIcon} size={14} />
                    </Button>
                  ),
                })}
          >
            {timed.data === undefined ? null : timed.data.rules === null ? (
              <p className="px-4 py-3 text-sm text-text-muted">
                {say('screens.householdProfiles.noDailyLimitOrBedtime')}
              </p>
            ) : (
              <SettingList isInset>
                <SettingRow title={say('screens.householdProfiles.weekdays')}>
                  <span className="text-sm text-text-muted">
                    {allowanceOf(timed.data.rules.weekdayMinutes)}
                  </span>
                </SettingRow>

                <SettingRow title={say('screens.householdProfiles.weekends')}>
                  <span className="text-sm text-text-muted">
                    {allowanceOf(timed.data.rules.weekendMinutes)}
                  </span>
                </SettingRow>

                <SettingRow title={say('screens.householdProfiles.bedtime')}>
                  <span className="text-sm text-text-muted">
                    {timed.data.rules.bedtime === null
                      ? say('common.none')
                      : say('screens.householdProfiles.bedtimeFromUntil', {
                          from: clockTimeOf(timed.data.rules.bedtime.from),
                          until: clockTimeOf(timed.data.rules.bedtime.until),
                        })}
                  </span>
                </SettingRow>
              </SettingList>
            )}
          </PanelCard>
        </DialogContent>
      )}

      <DialogFooter dismiss={{ label: say('common.done'), onChoose: onClose }} />
    </DialogCompanion>
  );
};

ProfileControlsDialog.displayName = 'ProfileControlsDialog';

export { ProfileControlsDialog };
