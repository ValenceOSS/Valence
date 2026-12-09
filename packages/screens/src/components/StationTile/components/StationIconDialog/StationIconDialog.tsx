import { useEffect, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { ImagePlus as ImagePlusIcon } from '@keyline-icons/react';
import { PICTURE_ASPECTS } from '@ValenceContracts/constants/PICTURE_ASPECTS';
import { PICTURE_LIMITS } from '@ValenceContracts/constants/PICTURE_LIMITS';
import type { RadioIconScope } from '@ValenceContracts/schemas/RadioStation';
import type { PhotoFrame } from '@ValenceContracts/schemas/ViewerProfile';
import { Button } from '@ValenceUI/Button';
import { MonogramArt } from '@ValenceUI/MonogramArt';
import { Dialog } from '@ValenceUI/Dialog';
import { DialogContent } from '@ValenceUI/DialogContent';
import { DialogFooter } from '@ValenceUI/DialogFooter';
import { DialogTitle } from '@ValenceUI/DialogTitle';
import { FilePicker } from '@ValenceUI/FilePicker';
import { Icon } from '@ValenceUI/Icon';
import { SegmentedRow } from '@ValenceUI/SegmentedRow';
import { TextField } from '@ValenceUI/TextField';
import { notify } from '@ValenceUI/notify';
import { radioQueries } from '@ValenceClient/query/radioQueries';
import {
  giveStationIconAddress,
  resetStationIcon,
  uploadStationIcon,
} from '@ValenceClient/radio/fetchRadio';
import { useWhatIMayDo } from '@ValenceClient/session/useWhatIMayDo';
import { FramePictureDialog } from '@ValenceScreens/components/FramePictureDialog/FramePictureDialog';
import type { StationIconDialogProps } from './StationIconDialog.types';
import { say } from '@ValenceI18n/say';

const PICTURES = 'image/jpeg,image/png,image/webp,image/avif,image/gif';

/**
 * Changes the icon a radio station is drawn with: a picture uploaded and framed in its square, or
 * an image address, previewed in the square and the circle it is shown in, and put back to the logo
 * the station came with. An administrator changes it for everyone, anybody else for themselves.
 *
 * @param station - The station.
 * @param isOpen - Whether it is open.
 * @param onClose - Told to close.
 */
const StationIconDialog = ({ station, isOpen, onClose }: StationIconDialogProps) => {
  const cache = useQueryClient();
  const { may } = useWhatIMayDo();
  const isAdmin = may('library.edit');
  const [scope, setScope] = useState<RadioIconScope>(isAdmin ? 'everyone' : 'mine');
  const [address, setAddress] = useState('');
  const [framing, setFraming] = useState<File | null>(null);
  const [picked, setPicked] = useState<{ file: File; frame: PhotoFrame; url: string } | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const isWeb = /^https?:\/\/\S+$/iu.test(address.trim());
  const preview =
    picked?.url ?? (isWeb && address.trim() !== '' ? address.trim() : station.logoUrl);
  const mayReset = station.iconScope !== null && (station.iconScope === 'mine' || isAdmin);

  useEffect(
    () => () => {
      if (picked !== null) {
        URL.revokeObjectURL(picked.url);
      }
    },
    [picked],
  );

  const finish = (isDone: boolean) => {
    setIsSaving(false);

    if (!isDone) {
      return;
    }

    setAddress('');
    setPicked(null);
    void cache.invalidateQueries({ queryKey: radioQueries.key });
    notify.worked(say('screens.radio.nameHasANewIcon', { name: station.name }));
    onClose();
  };

  return (
    <>
      <Dialog label={say('screens.radio.changeIcon')} isOpen={isOpen} onClose={onClose}>
        <DialogTitle
          title={say('screens.radio.changeIcon')}
          detail={say('screens.radio.changeIconDetail', { name: station.name })}
        />

        <DialogContent className="flex flex-col gap-5">
          <div className="flex items-center justify-center gap-6">
            {(['rounded-md', 'rounded-full'] as const).map((shape) => (
              <span
                key={shape}
                className={`relative flex size-24 items-center justify-center overflow-hidden bg-surface-raised ${shape}`}
              >
                {preview === null ? (
                  <MonogramArt title={station.name} />
                ) : (
                  <img src={preview} alt="" className="h-full w-full object-contain" />
                )}
              </span>
            ))}
          </div>

          {isAdmin ? (
            <SegmentedRow
              label={say('screens.radio.whoTheIconIsFor')}
              items={[
                { id: 'everyone', label: say('screens.adminArea.contentRatingField.forEveryone') },
                { id: 'mine', label: say('screens.radio.justForMe') },
              ]}
              value={scope}
              onSelect={(id) => {
                setScope(id === 'mine' ? 'mine' : 'everyone');
              }}
              fills
            />
          ) : null}

          <FilePicker
            label={say('screens.accountsPanel.accountAvatarPicker.uploadAPicture')}
            accept={PICTURES}
            variant="secondary"
            size="md"
            onPick={setFraming}
          >
            <Icon of={ImagePlusIcon} size={16} />
            {say('screens.accountsPanel.accountAvatarPicker.uploadAPicture')}
          </FilePicker>

          <TextField
            label={say('screens.radio.imageAddress')}
            type="url"
            value={address}
            onValueChange={(value) => {
              setAddress(value);
              setPicked(null);
            }}
            placeholder="https://"
          />
        </DialogContent>

        <DialogFooter
          lead={
            mayReset ? (
              <Button
                variant="ghost"
                size="sm"
                isLoading={isSaving}
                onClick={() => {
                  setIsSaving(true);
                  void resetStationIcon(station.key, station.iconScope ?? scope).then(finish);
                }}
              >
                {say('screens.adminArea.customMessageCard.resetToDefault')}
              </Button>
            ) : undefined
          }
          dismiss={{ onChoose: onClose }}
          confirm={{
            label: say('screens.radio.saveIcon'),
            isDisabled: picked === null && !isWeb,
            isLoading: isSaving,
            onChoose: () => {
              setIsSaving(true);

              if (picked !== null) {
                void uploadStationIcon(station.key, picked.file, picked.frame, scope).then(
                  (wrong) => {
                    if (wrong !== null) {
                      notify.failed(wrong);
                    }

                    finish(wrong === null);
                  },
                );

                return;
              }

              void giveStationIconAddress(station.key, address.trim(), scope).then((isGiven) => {
                if (!isGiven) {
                  notify.failed(say('common.thatCouldNotBeSavedTryAgain'));
                }

                finish(isGiven);
              });
            },
          }}
        />
      </Dialog>

      <FramePictureDialog
        file={framing}
        limits={PICTURE_LIMITS.artwork}
        aspect={PICTURE_ASPECTS.cover}
        onClose={() => {
          setFraming(null);
        }}
        onUse={(file, frame) => {
          setFraming(null);
          setAddress('');
          setPicked({ file, frame, url: URL.createObjectURL(file) });
        }}
      />
    </>
  );
};

StationIconDialog.displayName = 'StationIconDialog';

export { StationIconDialog };
