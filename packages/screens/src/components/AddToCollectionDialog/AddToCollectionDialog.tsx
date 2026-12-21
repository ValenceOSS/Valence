import { useEffect, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus as PlusIcon } from '@keyline-icons/react';
import { Button } from '@ValenceLabs/core/components/Button/Button';
import { Dialog } from '@ValenceLabs/core/components/Dialog/Dialog';
import { DialogContent } from '@ValenceLabs/core/components/DialogContent/DialogContent';
import { DialogFooter } from '@ValenceLabs/core/components/DialogFooter/DialogFooter';
import { DialogHeader } from '@ValenceLabs/core/components/DialogHeader/DialogHeader';
import { DialogTitle } from '@ValenceLabs/core/components/DialogTitle/DialogTitle';
import { Radio } from '@ValenceLabs/core/components/Radio/Radio';
import { RadioGroup } from '@ValenceLabs/core/components/RadioGroup/RadioGroup';
import { Spinner } from '@ValenceLabs/core/components/Spinner/Spinner';
import { failed } from '@ValenceLabs/core/components/Toast/failed';
import { worked } from '@ValenceLabs/core/components/Toast/worked';
import { addToCollection } from '@ValenceClient/collections/fetchCollections';
import { collectionQueries } from '@ValenceClient/query/collectionQueries';
import { CollectionEditDialog } from '@ValenceScreens/components/CollectionEditDialog/CollectionEditDialog';
import type { CollectionSubject } from '@ValenceContracts/schemas/Collection';
import type { AddToCollectionDialogProps } from './AddToCollectionDialog.types';
import { say } from '@ValenceI18n/say';
import { sayCount } from '@ValenceI18n/sayCount';

/**
 * Puts a film or a programme into a collection: one already on the server, including those that
 * hold nothing yet, or a new one made around it. A collection it is already in is shown but cannot
 * be chosen again.
 *
 * @param subject - The film or programme, or several of them, or null while nothing is being added.
 * @param title - What it is called, to say where it went.
 * @param onClose - Closes it.
 */
const AddToCollectionDialog = ({ subject, title, onClose }: AddToCollectionDialogProps) => {
  const cache = useQueryClient();
  const [chosen, setChosen] = useState<string | null>(null);
  const [isAdding, setIsAdding] = useState(false);
  const [isMaking, setIsMaking] = useState(false);
  const isOpen = subject !== null;
  const subjects: readonly CollectionSubject[] =
    subject === null ? [] : 'mediaItemId' in subject || 'seriesId' in subject ? [subject] : subject;
  const [single] = subjects.length === 1 ? subjects : [];
  const every = useQuery({ ...collectionQueries.all(true), enabled: isOpen });
  const holding = useQuery({
    ...collectionQueries.containing(single ?? { mediaItemId: '' }),
    enabled: isOpen && single !== undefined,
  });
  const already = new Set((holding.data ?? []).map((one) => one.id));
  const collections = (every.data ?? []).filter((one) => !one.isSmart);

  useEffect(() => {
    if (isOpen) {
      setChosen(null);
      setIsMaking(false);
    }
  }, [isOpen]);

  const add = async () => {
    const into = collections.find((one) => one.id === chosen);

    if (subjects.length === 0 || into === undefined) {
      return;
    }

    setIsAdding(true);

    const isAdded = await addToCollection(into.id, subjects);

    setIsAdding(false);
    void cache.invalidateQueries({ queryKey: collectionQueries.key });

    if (!isAdded) {
      failed(say('screens.addToCollectionDialog.thatCouldNotBeAdded'), {
        dismissLabel: say('common.dismiss'),
      });

      return;
    }

    worked(say('screens.addToCollectionDialog.titleIsNowInName', { title, name: into.name }), {
      dismissLabel: say('common.dismiss'),
    });
    onClose();
  };

  return (
    <>
      <Dialog
        label={say('screens.addToCollectionDialog.addTitleToACollection', { title })}
        open={isOpen && !isMaking}
        onOpenChange={(open) => {
          if (!open) {
            onClose();
          }
        }}
      >
        <DialogHeader>
          <DialogTitle>
            {say('screens.addToCollectionDialog.addTitleToACollection', { title })}
          </DialogTitle>
        </DialogHeader>

        <DialogContent>
          {every.isPending ? (
            <Spinner size="sm" label={say('screens.addToCollectionDialog.readingTheCollections')} />
          ) : collections.length === 0 ? (
            <p className="text-sm text-text-muted">
              {say('screens.addToCollectionDialog.thereAreNoCollectionsYet')}
            </p>
          ) : (
            <RadioGroup
              label={say('common.collections')}
              hideLabel
              look="rows"
              value={chosen}
              onValueChange={setChosen}
            >
              {collections.map((collection) => (
                <Radio
                  key={collection.id}
                  value={collection.id}
                  label={collection.name}
                  description={sayCount('common.count.titles', collection.entryCount)}
                  {...(already.has(collection.id)
                    ? { disabled: true, aside: say('screens.addToCollectionDialog.alreadyInIt') }
                    : {})}
                />
              ))}
            </RadioGroup>
          )}
        </DialogContent>

        <DialogFooter
          lead={
            <Button
              variant="ghost"
              size="sm"
              icon={PlusIcon}
              onClick={() => {
                setIsMaking(true);
              }}
            >
              {say('common.newCollection')}
            </Button>
          }
          dismiss={{ label: say('common.cancel'), onChoose: onClose }}
          confirm={{
            label: say('common.add'),
            onChoose: () => {
              void add();
            },
            loading: isAdding,
            disabled: chosen === null,
          }}
        />
      </Dialog>

      <CollectionEditDialog
        isOpen={isOpen && isMaking}
        startsWith={subjects}
        onClose={() => {
          setIsMaking(false);
        }}
        onSaved={() => {
          worked(say('screens.addToCollectionDialog.titleIsInANewCollection', { title }), {
            dismissLabel: say('common.dismiss'),
          });
          onClose();
        }}
      />
    </>
  );
};

AddToCollectionDialog.displayName = 'AddToCollectionDialog';

export { AddToCollectionDialog };
