import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Dialog } from '@ValenceLabs/core/components/Dialog/Dialog';
import { DialogContent } from '@ValenceLabs/core/components/DialogContent/DialogContent';
import { DialogFooter } from '@ValenceLabs/core/components/DialogFooter/DialogFooter';
import { DialogHeader } from '@ValenceLabs/core/components/DialogHeader/DialogHeader';
import { DialogSubtitle } from '@ValenceLabs/core/components/DialogSubtitle/DialogSubtitle';
import { DialogTitle } from '@ValenceLabs/core/components/DialogTitle/DialogTitle';
import { Field } from '@ValenceLabs/core/components/Field/Field';
import { FileInput } from '@ValenceLabs/core/components/FileInput/FileInput';
import { Input } from '@ValenceLabs/core/components/Input/Input';
import { failed } from '@ValenceLabs/core/components/Toast/failed';
import { say as toast } from '@ValenceLabs/core/components/Toast/say';
import { radioQueries } from '@ValenceClient/query/radioQueries';
import { addOwnStation, importStations } from '@ValenceClient/radio/fetchRadio';
import type { AddStationDialogProps } from './AddStationDialog.types';
import { say } from '@ValenceI18n/say';
import { sayCount } from '@ValenceI18n/sayCount';

const MOST_FILE_BYTES = 512 * 1024;

/**
 * Adds a radio station of this profile's own: by its name and the address of its stream, with a
 * picture and genres if wanted, or every station in an M3U or PLS file at once.
 *
 * @param isOpen - Whether it is open.
 * @param onClose - Told to close.
 */
const AddStationDialog = ({ isOpen, onClose }: AddStationDialogProps) => {
  const cache = useQueryClient();
  const [name, setName] = useState('');
  const [streamUrl, setStreamUrl] = useState('');
  const [logoUrl, setLogoUrl] = useState('');
  const [tags, setTags] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  const finish = () => {
    setName('');
    setStreamUrl('');
    setLogoUrl('');
    setTags('');
    void cache.invalidateQueries({ queryKey: radioQueries.key });
    onClose();
  };

  const isWeb = (address: string) => /^https?:\/\/\S+$/iu.test(address.trim());
  const isReady = name.trim() !== '' && isWeb(streamUrl) && (logoUrl === '' || isWeb(logoUrl));

  return (
    <Dialog
      label={say('screens.radio.addAStation')}
      open={isOpen}
      onOpenChange={(open) => {
        if (!open) {
          onClose();
        }
      }}
      focusFirst
    >
      <DialogHeader>
        <DialogTitle>{say('screens.radio.addAStation')}</DialogTitle>
        <DialogSubtitle>{say('screens.radio.addAStationDetail')}</DialogSubtitle>
      </DialogHeader>

      <DialogContent>
        <div className="flex flex-col gap-5">
          <Field label={say('common.name')}>
            <Input value={name} onValueChange={setName} />
          </Field>
          <Field label={say('screens.adminArea.liveTvPanel.streamAddress')}>
            <Input
              type="url"
              value={streamUrl}
              onValueChange={setStreamUrl}
              placeholder="https://"
            />
          </Field>
          <Field label={say('screens.adminArea.liveTvPanel.logoAddressOptional')}>
            <Input type="url" value={logoUrl} onValueChange={setLogoUrl} placeholder="https://" />
          </Field>
          <Field
            label={say('screens.radio.genres')}
            description={say('screens.radio.genresDetail')}
          >
            <Input value={tags} onValueChange={setTags} />
          </Field>
        </div>
      </DialogContent>

      <DialogFooter
        lead={
          <FileInput
            look="button"
            accept=".m3u,.m3u8,.pls,audio/x-mpegurl,audio/x-scpls"
            variant="ghost"
            size="sm"
            value={[]}
            onFilesChange={(files) => {
              const file = files[0];

              if (file === undefined) {
                return;
              }

              if (file.size > MOST_FILE_BYTES) {
                failed(say('screens.radio.thatFileIsTooBig'));

                return;
              }

              void file.text().then(async (text) => {
                const added = await importStations(text);

                toast(
                  added === null || added === 0
                    ? say('screens.radio.noStationsWereFoundInIt')
                    : sayCount('screens.radio.count.stationsAdded', added),
                );

                if (added !== null && added > 0) {
                  finish();
                }
              });
            }}
          >
            {say('screens.radio.importAFile')}
          </FileInput>
        }
        dismiss={{ label: say('common.cancel'), onChoose: onClose }}
        confirm={{
          label: say('screens.radio.addStation'),
          disabled: !isReady,
          loading: isSaving,
          onChoose: () => {
            setIsSaving(true);
            void addOwnStation({
              name: name.trim(),
              streamUrl: streamUrl.trim(),
              logoUrl: logoUrl.trim() === '' ? null : logoUrl.trim(),
              tags: tags
                .split(',')
                .map((tag) => tag.trim())
                .filter((tag) => tag !== ''),
            }).then((added) => {
              setIsSaving(false);

              if (added === null) {
                failed(say('common.thatCouldNotBeSavedTryAgain'));

                return;
              }

              finish();
            });
          },
        }}
      />
    </Dialog>
  );
};

AddStationDialog.displayName = 'AddStationDialog';

export { AddStationDialog };
