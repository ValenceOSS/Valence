import { useState } from 'react';
import { failed } from '@ValenceLabs/core/components/Toast/failed';
import { worked } from '@ValenceLabs/core/components/Toast/worked';
import { useQueryClient } from '@tanstack/react-query';
import { refreshTitle } from '@ValenceClient/admin/refreshTitle';
import { adminQueries } from '@ValenceClient/query/adminQueries';
import { Checkbox } from '@ValenceLabs/core/components/Checkbox/Checkbox';
import { Radio } from '@ValenceLabs/core/components/Radio/Radio';
import { RadioGroup } from '@ValenceLabs/core/components/RadioGroup/RadioGroup';
import { Dialog } from '@ValenceLabs/core/components/Dialog/Dialog';
import { DialogContent } from '@ValenceLabs/core/components/DialogContent/DialogContent';
import { DialogFooter } from '@ValenceLabs/core/components/DialogFooter/DialogFooter';
import { DialogHeader } from '@ValenceLabs/core/components/DialogHeader/DialogHeader';
import { DialogTitle } from '@ValenceLabs/core/components/DialogTitle/DialogTitle';
import { labelOfField } from '@ValenceScreens/components/AdminArea/components/MediaPanel/components/MediaTitlePage/components/TitleDetails/labelOfField';
import { fieldsToRefresh } from './fieldsToRefresh';
import type { RefreshMode } from '@ValenceClient/admin/refreshTitle';
import type { TitleField } from '@ValenceContracts/schemas/TitleEdit';
import type { RefreshTitleDialogProps } from './RefreshTitleDialog.types';
import { say } from '@ValenceI18n/say';

/**
 * Asks the catalogue again about one title, in whichever of four ways is wanted: its details,
 * keeping its match and edits; only the fields ticked; a new match from its file names; or its
 * artwork fetched afresh.
 *
 * @param mediaId - A file of the title.
 * @param name - What the title is called.
 * @param kind - Whether it is a film or a programme.
 * @param isMatched - Whether it is matched, without which it has no fields to ask for again.
 * @param isOpen - Whether the dialog is open.
 * @param onClose - Closes it.
 * @param onStarted - Told the refresh is under way, with the job doing it where there is one.
 */
const RefreshTitleDialog = ({
  mediaId,
  name,
  kind,
  isMatched,
  isOpen,
  onClose,
  onStarted,
}: RefreshTitleDialogProps) => {
  const queries = useQueryClient();
  const offered = fieldsToRefresh(kind);
  const [mode, setMode] = useState<RefreshMode>('details');
  const [ticked, setTicked] = useState<ReadonlySet<TitleField>>(new Set(['rating']));
  const [isSending, setIsSending] = useState(false);

  const refresh = async () => {
    setIsSending(true);

    const answer = await refreshTitle(
      mediaId,
      mode,
      mode === 'fields' ? offered.filter((field) => ticked.has(field)) : [],
    );

    setIsSending(false);

    if (answer.kind === 'refused') {
      failed(answer.reason);

      return;
    }

    worked(say('screens.adminArea.refreshTitleDialog.askedTmdbAgain'));
    void queries.invalidateQueries({
      queryKey: adminQueries.titleMetadata(mediaId, 'title').queryKey,
    });
    void queries.invalidateQueries({
      queryKey: adminQueries.titleHistory(mediaId, 'title').queryKey,
    });
    onStarted(answer.jobId);
    onClose();
  };

  return (
    <Dialog
      label={say('screens.adminArea.refreshTitleDialog.refreshName', { name })}
      open={isOpen}
      onOpenChange={(open) => {
        if (!open) {
          onClose();
        }
      }}
    >
      <DialogHeader compact close closeLabel={say('common.close')}>
        <DialogTitle>
          {say('screens.adminArea.refreshTitleDialog.refreshName', { name })}
        </DialogTitle>
      </DialogHeader>

      <DialogContent>
        <div className="flex flex-col gap-5">
          <RadioGroup
            label={say('screens.adminArea.refreshTitleDialog.whatToAskAgain')}
            look="rows"
            value={mode}
            onValueChange={(id) => {
              if (
                id === 'details' ||
                id === 'fields' ||
                id === 'matchAgain' ||
                id === 'artwork' ||
                id === 'files'
              ) {
                setMode(id);
              }
            }}
          >
            <Radio
              value="details"
              label={say('screens.adminArea.refreshTitleDialog.updateDetails')}
              description={say('screens.adminArea.refreshTitleDialog.updateDetailsDetail')}
            />
            <Radio
              value="fields"
              label={say('screens.adminArea.refreshTitleDialog.updateSomeFields')}
              description={say('screens.adminArea.refreshTitleDialog.updateSomeFieldsDetail')}
              disabled={!isMatched}
              {...(isMatched
                ? {}
                : { aside: say('screens.adminArea.refreshTitleDialog.onlyAMatchedTitle') })}
            />
            <Radio
              value="matchAgain"
              label={say('screens.adminArea.refreshTitleDialog.matchAgain')}
              description={say('screens.adminArea.refreshTitleDialog.matchAgainDetail')}
            />
            <Radio
              value="files"
              label={say('screens.adminArea.refreshTitleDialog.readTheFilesAgain')}
              description={say('screens.adminArea.refreshTitleDialog.readTheFilesAgainDetail')}
            />
            <Radio
              value="artwork"
              label={say('screens.adminArea.refreshTitleDialog.fetchArtwork')}
              description={say('screens.adminArea.refreshTitleDialog.fetchArtworkDetail')}
            />
          </RadioGroup>

          {mode === 'fields' ? (
            <fieldset className="flex flex-col gap-3">
              <legend className="mb-3 text-sm font-medium text-text">
                {say('screens.adminArea.refreshTitleDialog.fieldsToUpdate')}
              </legend>
              <div className="grid gap-3 sm:grid-cols-3">
                {offered.map((field) => (
                  <Checkbox
                    key={field}
                    label={labelOfField(field, kind)}
                    checked={ticked.has(field)}
                    onCheckedChange={(isTicked) => {
                      setTicked((before) => {
                        const next = new Set(before);

                        if (isTicked) {
                          next.add(field);
                        } else {
                          next.delete(field);
                        }

                        return next;
                      });
                    }}
                  />
                ))}
              </div>
            </fieldset>
          ) : null}
        </div>
      </DialogContent>

      <DialogFooter
        dismiss={{ label: say('common.cancel'), onChoose: onClose }}
        confirm={{
          label: say('screens.adminArea.refreshTitleDialog.refresh'),
          onChoose: () => {
            void refresh();
          },
          loading: isSending,
          disabled: mode === 'fields' && !offered.some((field) => ticked.has(field)),
        }}
      />
    </Dialog>
  );
};

RefreshTitleDialog.displayName = 'RefreshTitleDialog';

export { RefreshTitleDialog };
