import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Button } from '@ValenceUI/Button';
import { SettingRow } from '@ValenceUI/SettingRow';
import { notify } from '@ValenceUI/notify';
import { profileQueries } from '@ValenceClient/query/profileQueries';
import { sessionQueries } from '@ValenceClient/query/sessionQueries';
import { changeProfiles } from '@ValenceClient/profiles/changeProfiles';
import { ConfirmDialog } from '@ValenceUI/ConfirmDialog';
import { ProfilePinDialog } from '@ValenceScreens/components/ProfilePinDialog/ProfilePinDialog';
import { say } from '@ValenceI18n/say';

/**
 * The PIN on the profile watching, which it sets, changes or takes off for itself here rather than
 * from the account's list of profiles. Taking it off asks first, since anybody on the account can
 * then choose the profile.
 */
const ProfileLockRow = () => {
  const cache = useQueryClient();
  const profile = useQuery(profileQueries.watching()).data ?? null;
  const [isSetting, setIsSetting] = useState(false);
  const [isRemoving, setIsRemoving] = useState(false);
  const [isBusy, setIsBusy] = useState(false);

  const keepPin = async (pin: string | null) => {
    if (profile === null) {
      return false;
    }

    const refused = await changeProfiles({
      path: `/${profile.id}/pin`,
      method: 'PUT',
      body: { pin },
    });

    if (refused !== null) {
      notify.failed(refused);

      return false;
    }

    await cache.invalidateQueries({ queryKey: profileQueries.key });
    await cache.invalidateQueries({ queryKey: sessionQueries.key });

    return true;
  };

  const name = profile?.name ?? '';

  return (
    <SettingRow
      title={say('screens.accountArea.profilePin')}
      description={say('screens.accountArea.askedForBeforeAnybodyCanWatchAsYou')}
    >
      <div className="flex flex-wrap justify-end gap-2">
        <Button
          variant="secondary"
          size="sm"
          disabled={profile === null}
          onClick={() => {
            setIsSetting(true);
          }}
        >
          {profile?.hasPin === true
            ? say('screens.householdProfiles.changeThePin')
            : say('screens.householdProfiles.setAPin')}
        </Button>

        {profile?.hasPin === true ? (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              setIsRemoving(true);
            }}
          >
            {say('screens.householdProfiles.removeThePin')}
          </Button>
        ) : null}
      </div>

      <ProfilePinDialog
        name={name}
        isOpen={isSetting}
        onClose={() => {
          setIsSetting(false);
        }}
        onSave={(pin) => keepPin(pin)}
      />

      <ConfirmDialog
        title={say('screens.householdProfiles.removeNamesPin', { name })}
        detail={say('screens.householdProfiles.anybodyCanThenChooseName', { name })}
        confirmLabel={say('screens.householdProfiles.removeThePin')}
        isBusy={isBusy}
        isOpen={isRemoving}
        onClose={() => {
          setIsRemoving(false);
        }}
        onConfirm={() => {
          setIsBusy(true);
          void keepPin(null).then(() => {
            setIsBusy(false);
            setIsRemoving(false);
          });
        }}
      />
    </SettingRow>
  );
};

ProfileLockRow.displayName = 'ProfileLockRow';

export { ProfileLockRow };
