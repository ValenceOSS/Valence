import { useState } from 'react';
import { TriangleAlert as TriangleAlertIcon, X as XIcon } from '@keyline-icons/react/fill';
import { Button } from '@ValenceUI/Button';
import { Callout } from '@ValenceUI/Callout';
import { Dialog } from '@ValenceUI/Dialog';
import { DialogContent } from '@ValenceUI/DialogContent';
import { DialogFooter } from '@ValenceUI/DialogFooter';
import { DialogTitle } from '@ValenceUI/DialogTitle';
import { Icon } from '@ValenceUI/Icon';
import { saveTrustedOrigins } from '@ValenceClient/admin/fetchAdmin';
import { tellOutcome } from '@ValenceScreens/admin/tellOutcome';
import { OriginList } from '@ValenceScreens/components/OriginList/OriginList';
import { say } from '@ValenceI18n/say';
import type { TrustedOriginsDialogProps } from './TrustedOriginsDialog.types';

/**
 * Changes the addresses this server accepts sign-ins from, starting afresh from what is saved each
 * time it opens, offering this browser's own address where it is not yet trusted, and warning before
 * the address this browser is on stops being one.
 *
 * @param isOpen - Whether the dialog is showing.
 * @param onClose - Called to close it.
 * @param onSaved - Told once the addresses are saved.
 * @param origins - The addresses saved now.
 * @param configuredOrigins - The addresses the environment names, which cannot be removed here.
 * @param browserOrigin - The address this browser reached Valence on, where it is a web address.
 */
const TrustedOriginsDialog = ({
  isOpen,
  onClose,
  onSaved,
  origins,
  configuredOrigins,
  browserOrigin,
}: TrustedOriginsDialogProps) => {
  const [draft, setDraft] = useState<readonly string[]>(origins);
  const [wasOpen, setWasOpen] = useState(isOpen);
  const [isSaving, setIsSaving] = useState(false);

  if (isOpen !== wasOpen) {
    setWasOpen(isOpen);

    if (isOpen) {
      setDraft(origins);
    }
  }

  const isTrusted = (held: readonly string[]) =>
    browserOrigin !== null &&
    (held.includes(browserOrigin) || configuredOrigins.includes(browserOrigin));
  const isLosingThisBrowser = isTrusted(origins) && !isTrusted(draft);

  const save = () => {
    setIsSaving(true);

    void saveTrustedOrigins(draft).then((saved) => {
      setIsSaving(false);
      tellOutcome(
        say('screens.adminArea.trustedOriginsDialog.addressesSaved'),
        saved ? null : say('screens.adminArea.trustedOriginsDialog.theAddressesCouldNotBeSaved'),
      );

      if (saved) {
        onSaved();
        onClose();
      }
    });
  };

  return (
    <Dialog
      label={say('screens.adminArea.trustedOriginsDialog.addressesValenceTrusts')}
      isOpen={isOpen}
      onClose={onClose}
      className="sm:w-[min(36rem,92vw)]"
    >
      <DialogTitle
        title={say('screens.adminArea.trustedOriginsDialog.addressesValenceTrusts')}
        detail={say('screens.adminArea.trustedOriginsDialog.signingInFromAnyOtherIsRefused')}
      >
        <Button isIconOnly variant="ghost" label={say('common.close')} size="sm" onClick={onClose}>
          <Icon of={XIcon} size={16} />
        </Button>
      </DialogTitle>

      <DialogContent>
        <div className="flex flex-col gap-4">
          <OriginList
            origins={draft}
            onOriginsChange={setDraft}
            suggestedOrigins={browserOrigin === null ? [] : [browserOrigin]}
            configuredOrigins={configuredOrigins}
            isDisabled={isSaving}
          />

          {isLosingThisBrowser && browserOrigin !== null ? (
            <Callout
              tone="warning"
              icon={TriangleAlertIcon}
              title={say('screens.adminArea.trustedOriginsDialog.thisBrowserWillBeRefused')}
            >
              {say('screens.adminArea.trustedOriginsDialog.thisBrowserWillBeRefusedDetail', {
                origin: browserOrigin,
              })}
            </Callout>
          ) : null}
        </div>
      </DialogContent>

      <DialogFooter
        dismiss={{ onChoose: onClose }}
        confirm={{
          label: say('common.save'),
          onChoose: save,
          isLoading: isSaving,
          isDisabled: draft.length === 0 && configuredOrigins.length === 0,
        }}
      />
    </Dialog>
  );
};

TrustedOriginsDialog.displayName = 'TrustedOriginsDialog';

export { TrustedOriginsDialog };
