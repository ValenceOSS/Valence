import { ArrowLeft as ArrowLeftIcon } from '@keyline-icons/react';
import { Button } from '@ValenceUI/Button';
import { DialogCompanion } from '@ValenceUI/DialogCompanion';
import { DialogContent } from '@ValenceUI/DialogContent';
import { DialogFooter } from '@ValenceUI/DialogFooter';
import { DialogTitle } from '@ValenceUI/DialogTitle';
import { Icon } from '@ValenceUI/Icon';
import { ProfileTitles } from './components/ProfileTitles/ProfileTitles';
import type { ProfileTitlesDialogProps } from './ProfileTitlesDialog.types';
import { say } from '@ValenceI18n/say';

/**
 * The films and shows one profile is blocked from, or allowed past its age limits, as a sheet of its
 * own, opened from the profile's parental controls and going back to them when put away.
 *
 * @param profile - Whose titles, or nobody while it is closed.
 * @param effect - Whether it holds what is blocked or what is allowed.
 * @param accountId - Whose account, where an administrator is looking at somebody else's.
 * @param onChanging - Handed each change before it is made, to make it once anything it needs first,
 *   such as the owner's PIN, is in place.
 * @param onClose - Told to put it away, back to the parental controls.
 */
const ProfileTitlesDialog = ({
  profile,
  effect,
  accountId,
  onChanging,
  onClose,
}: ProfileTitlesDialogProps) => {
  const name = profile?.name ?? '';
  const isBlocking = effect === 'deny';
  const title = say(
    isBlocking
      ? 'phone.theAccount.parentalControls.blockedTitles'
      : 'phone.theAccount.parentalControls.allowedTitles',
  );

  return (
    <DialogCompanion label={title} isOpen={profile !== null} onClose={onClose}>
      <DialogTitle
        size="compact"
        icon={
          <Button variant="ghost" size="sm" isIconOnly label={say('common.back')} onClick={onClose}>
            <Icon of={ArrowLeftIcon} size={16} />
          </Button>
        }
        title={title}
        detail={say(
          isBlocking
            ? 'screens.householdProfiles.nameCannotWatchThese'
            : 'screens.householdProfiles.nameCanWatchThese',
          { name },
        )}
        isDetailWrapped
      />

      {profile === null ? null : (
        <DialogContent className="flex flex-col gap-4">
          <ProfileTitles
            profile={profile}
            {...(accountId === undefined ? {} : { accountId })}
            effect={effect}
            {...(onChanging === undefined ? {} : { onChanging })}
          />
        </DialogContent>
      )}

      <DialogFooter dismiss={{ label: say('common.done'), onChoose: onClose }} />
    </DialogCompanion>
  );
};

ProfileTitlesDialog.displayName = 'ProfileTitlesDialog';

export { ProfileTitlesDialog };
