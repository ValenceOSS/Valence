import { useState } from 'react';
import { useChoosingAPin } from '@ValenceClient/profiles/useChoosingAPin';
import { PIN_DIGITS } from '@ValenceContracts/constants/PIN_DIGITS';
import { Dialog } from '@ValenceUI/Dialog';
import { DialogContent } from '@ValenceUI/DialogContent';
import { DialogFooter } from '@ValenceUI/DialogFooter';
import { DialogTitle } from '@ValenceUI/DialogTitle';
import { PinField } from '@ValenceUI/PinField';
import type { ProfilePinDialogProps } from './ProfilePinDialog.types';
import { say } from '@ValenceI18n/say';

/**
 * Asks for a new PIN for a profile, twice, so a slip of the finger does not lock somebody out, and
 * keeps it the moment the second matches the first.
 *
 * @param name - Whose PIN it is.
 * @param why - Why the PIN is asked for, where it is asked for before something else.
 * @param isOpen - Whether it is shown.
 * @param onClose - Told to put it away.
 * @param onSave - Told the new PIN, answering whether it was kept.
 */
const ProfilePinDialog = ({ name, why, isOpen, onClose, onSave }: ProfilePinDialogProps) => {
  const choosing = useChoosingAPin();
  const [isSaving, setIsSaving] = useState(false);
  const [refusals, setRefusals] = useState(0);

  const close = () => {
    choosing.startAfresh();
    setRefusals(0);
    onClose();
  };

  const title = say('screens.householdProfiles.pinForName', { name });

  return (
    <Dialog label={title} isOpen={isOpen} onClose={close}>
      <DialogTitle
        size="compact"
        title={title}
        {...(why === undefined ? {} : { detail: why, isDetailWrapped: true })}
      />

      <DialogContent>
        <PinField
          label={
            choosing.isAgain
              ? say('screens.whoIsWatching.typeThePinAgain')
              : say('screens.whoIsWatching.newPin')
          }
          digits={PIN_DIGITS}
          isNew
          value={choosing.typed}
          onValueChange={choosing.type}
          onFull={(typed) => {
            const pin = choosing.full(typed);

            if (pin === null) {
              return;
            }

            setIsSaving(true);
            void onSave(pin).then((isKept) => {
              setIsSaving(false);

              if (isKept) {
                close();

                return;
              }

              choosing.reset();
              setRefusals((made) => made + 1);
            });
          }}
          {...(choosing.isMismatched
            ? { error: say('screens.whoIsWatching.thosePinsDoNotMatch') }
            : {})}
          wrongs={refusals + choosing.misses}
          isDisabled={isSaving}
          hasFocusOnMount
        />
      </DialogContent>

      <DialogFooter dismiss={{ label: say('common.cancel'), onChoose: close }} />
    </Dialog>
  );
};

ProfilePinDialog.displayName = 'ProfilePinDialog';

export { ProfilePinDialog };
