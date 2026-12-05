import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { X as XIcon } from '@keyline-icons/react/fill';
import { Button } from '@ValenceUI/Button';
import { CouldNotRead } from '@ValenceUI/CouldNotRead';
import { Dialog } from '@ValenceUI/Dialog';
import { DialogContent } from '@ValenceUI/DialogContent';
import { DialogFooter } from '@ValenceUI/DialogFooter';
import { DialogTitle } from '@ValenceUI/DialogTitle';
import { Form } from '@ValenceUI/Form';
import { Icon } from '@ValenceUI/Icon';
import { Spinner } from '@ValenceUI/Spinner';
import { changeLiveSource } from '@ValenceClient/live/changeLiveSource';
import { describeXtreamAccount } from '@ValenceClient/live/describeXtreamAccount';
import { readXtreamSourceCategories } from '@ValenceClient/live/readXtreamSourceCategories';
import { liveQueries } from '@ValenceClient/query/liveQueries';
import { XtreamCategoryPicker } from '@ValenceScreens/components/AdminArea/components/LiveTvPanel/components/XtreamCategoryPicker/XtreamCategoryPicker';
import { tellOutcome } from '@ValenceScreens/admin/tellOutcome';
import { failureOfRefusal } from '@ValenceScreens/admin/failureOf';
import { say } from '@ValenceI18n/say';
import type { XtreamCategoriesDialogProps } from './XtreamCategoriesDialog.types';

/**
 * Changes which of an Xtream provider's categories a source brings in, from the provider's list as
 * it stands now, with the ones the source keeps ticked. A source that kept every channel starts with
 * every category ticked. Saving reads the source again with the new choice.
 *
 * @param source - The source, or nothing while the dialog is lowered.
 * @param onClose - Told to lower it.
 * @param onChanged - Told once the choice is saved.
 */
const XtreamCategoriesDialog = ({ source, onClose, onChanged }: XtreamCategoriesDialogProps) => {
  const [shownFor, setShownFor] = useState<string | null>(null);
  const [chosen, setChosen] = useState<ReadonlySet<string>>(new Set());
  const [problem, setProblem] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const read = useQuery({
    queryKey: [...liveQueries.key, 'xtreamCategories', source?.id ?? ''],
    queryFn: async () => {
      const sent = await readXtreamSourceCategories(source?.id ?? '');

      if (sent.refusal !== null || sent.value === null) {
        throw new Error(failureOfRefusal(sent.refusal) ?? say('common.thatCouldNotBeRead'));
      }

      return sent.value;
    },
    enabled: source !== null,
    staleTime: 0,
    retry: false,
  });

  if (source !== null && read.data !== undefined && shownFor !== source.id) {
    setShownFor(source.id);
    setChosen(new Set(read.data.chosen ?? read.data.categories.map((category) => category.id)));
    setProblem(null);
  }

  const close = () => {
    setShownFor(null);
    setProblem(null);
    onClose();
  };

  const save = () => {
    if (source === null || read.data === undefined) {
      return;
    }

    if (chosen.size === 0) {
      setProblem(say('screens.adminArea.liveTvPanel.chooseAtLeastOneCategory'));

      return;
    }

    setIsSaving(true);
    setProblem(null);

    void changeLiveSource(source.id, { categoryIds: [...chosen] })
      .then((sent) => {
        if (sent.refusal !== null) {
          setProblem(failureOfRefusal(sent.refusal));

          return;
        }

        if (
          tellOutcome(
            say('screens.adminArea.liveTvPanel.readNameCountChannels', {
              name: sent.value?.name ?? source.name,
              count: String(sent.value?.channelCount ?? 0),
            }),
            null,
          )
        ) {
          onChanged();
          close();
        }
      })
      .finally(() => {
        setIsSaving(false);
      });
  };

  return (
    <Dialog
      label={say('screens.adminArea.liveTvPanel.chooseCategories')}
      isOpen={source !== null}
      onClose={close}
    >
      <DialogTitle title={say('screens.adminArea.liveTvPanel.chooseCategories')}>
        <Button isIconOnly variant="ghost" label={say('common.close')} size="sm" onClick={close}>
          <Icon of={XIcon} size={16} />
        </Button>
      </DialogTitle>

      <Form
        label={say('screens.adminArea.liveTvPanel.chooseCategories')}
        onSubmit={(event) => {
          event.preventDefault();
          save();
        }}
        isDialog
      >
        <DialogContent>
          {read.isError ? (
            <CouldNotRead
              said={say('common.thatCouldNotBeRead')}
              why={read.error.message}
              isTryingAgain={read.isFetching}
              onTryAgain={() => {
                void read.refetch();
              }}
            />
          ) : read.data === undefined ? (
            <Spinner isCentered size="sm" label={say('common.reading')} />
          ) : (
            <div className="flex flex-col gap-4">
              <p className="text-xs text-text-muted">{describeXtreamAccount(read.data.account)}</p>
              <XtreamCategoryPicker
                categories={read.data.categories}
                chosen={chosen}
                onChange={(next) => {
                  setChosen(next);
                  setProblem(null);
                }}
                isDisabled={isSaving}
              />
              {problem === null ? null : (
                <p role="alert" className="text-sm text-danger">
                  {problem}
                </p>
              )}
            </div>
          )}
        </DialogContent>

        <DialogFooter
          dismiss={{ onChoose: close }}
          confirm={{
            label: say('common.save'),
            isSubmit: true,
            isLoading: isSaving,
            isDisabled: read.data === undefined,
          }}
        />
      </Form>
    </Dialog>
  );
};

XtreamCategoriesDialog.displayName = 'XtreamCategoriesDialog';

export { XtreamCategoriesDialog };
