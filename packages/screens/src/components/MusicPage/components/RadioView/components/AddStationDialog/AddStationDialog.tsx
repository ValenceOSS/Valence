import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Dialog } from '@ValenceUI/Dialog';
import { DialogContent } from '@ValenceUI/DialogContent';
import { DialogFooter } from '@ValenceUI/DialogFooter';
import { DialogTitle } from '@ValenceUI/DialogTitle';
import { FilePicker } from '@ValenceUI/FilePicker';
import { TextField } from '@ValenceUI/TextField';
import { notify } from '@ValenceUI/notify';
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
    <Dialog label={say('screens.radio.addAStation')} isOpen={isOpen} onClose={onClose}>
      <DialogTitle
        title={say('screens.radio.addAStation')}
        detail={say('screens.radio.addAStationDetail')}
      />

      <DialogContent className="flex flex-col gap-4">
        <TextField label={say('common.name')} value={name} onValueChange={setName} />
        <TextField
          label={say('screens.adminArea.liveTvPanel.streamAddress')}
          type="url"
          value={streamUrl}
          onValueChange={setStreamUrl}
          placeholder="https://"
        />
        <TextField
          label={say('screens.adminArea.liveTvPanel.logoAddressOptional')}
          type="url"
          value={logoUrl}
          onValueChange={setLogoUrl}
          placeholder="https://"
        />
        <TextField
          label={say('screens.radio.genres')}
          description={say('screens.radio.genresDetail')}
          value={tags}
          onValueChange={setTags}
        />
      </DialogContent>

      <DialogFooter
        lead={
          <FilePicker
            label={say('screens.radio.importAFile')}
            accept=".m3u,.m3u8,.pls,audio/x-mpegurl,audio/x-scpls"
            variant="ghost"
            size="sm"
            onPick={(file) => {
              if (file.size > MOST_FILE_BYTES) {
                notify.say(say('screens.radio.thatFileIsTooBig'));

                return;
              }

              void file.text().then(async (text) => {
                const added = await importStations(text);

                notify.say(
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
          </FilePicker>
        }
        dismiss={{ onChoose: onClose }}
        confirm={{
          label: say('screens.radio.addStation'),
          isDisabled: !isReady,
          isLoading: isSaving,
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
                notify.say(say('common.thatCouldNotBeSavedTryAgain'));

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
