import { ArrowLeft as ArrowLeftIcon } from "@keyline-icons/react";
import { Button } from "@ValenceLabs/core/components/Button/Button";
import { Dialog } from "@ValenceLabs/core/components/Dialog/Dialog";
import { DialogContent } from "@ValenceLabs/core/components/DialogContent/DialogContent";
import { DialogFooter } from "@ValenceLabs/core/components/DialogFooter/DialogFooter";
import { DialogHeader } from "@ValenceLabs/core/components/DialogHeader/DialogHeader";
import { DialogSubtitle } from "@ValenceLabs/core/components/DialogSubtitle/DialogSubtitle";
import { DialogTitle } from "@ValenceLabs/core/components/DialogTitle/DialogTitle";
import { ProfileTitles } from "@ValenceScreens/components/HouseholdProfiles/components/ProfileTitlesDialog/components/ProfileTitles/ProfileTitles";
import type { ProfileTitlesDialogProps } from "@ValenceScreens/components/HouseholdProfiles/components/ProfileTitlesDialog/ProfileTitlesDialog.types";
import { t } from "@ValenceI18n/t";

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
  const name = profile?.name ?? "";
  const isBlocking = effect === "deny";
  const title = t(
    isBlocking
      ? "phone.theAccount.parentalControls.blockedTitles"
      : "phone.theAccount.parentalControls.allowedTitles",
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
      <DialogHeader
        compact
        actions={
          <Button
            variant="ghost"
            size="sm"
            icon={ArrowLeftIcon}
            label={t("common.back")}
            tooltip={false}
            onClick={onClose}
          />
        }
      >
        <DialogTitle>{title}</DialogTitle>
        <DialogSubtitle>
          {t(
            isBlocking
              ? "screens.householdProfiles.nameCannotWatchThese"
              : "screens.householdProfiles.nameCanWatchThese",
            { name },
          )}
        </DialogSubtitle>
      </DialogHeader>

      {profile === null ? null : (
        <DialogContent>
          <div className="flex flex-col gap-4">
            <ProfileTitles
              profile={profile}
              {...(accountId === undefined ? {} : { accountId })}
              effect={effect}
              {...(onChanging === undefined ? {} : { onChanging })}
            />
          </div>
        </DialogContent>
      )}

      <DialogFooter dismiss={{ label: t("common.done"), onChoose: onClose }} />
    </Dialog>
  );
};

ProfileTitlesDialog.displayName = "ProfileTitlesDialog";

export { ProfileTitlesDialog };
