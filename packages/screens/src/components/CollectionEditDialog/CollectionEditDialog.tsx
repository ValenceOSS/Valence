import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Dialog } from '@ValenceLabs/core/components/Dialog/Dialog';
import { DialogContent } from '@ValenceLabs/core/components/DialogContent/DialogContent';
import { DialogFooter } from '@ValenceLabs/core/components/DialogFooter/DialogFooter';
import { DialogHeader } from '@ValenceLabs/core/components/DialogHeader/DialogHeader';
import { DialogTitle } from '@ValenceLabs/core/components/DialogTitle/DialogTitle';
import { Field } from '@ValenceLabs/core/components/Field/Field';
import { Input } from '@ValenceLabs/core/components/Input/Input';
import { List } from '@ValenceLabs/core/components/List/List';
import { ListRow } from '@ValenceLabs/core/components/ListRow/ListRow';
import { Switch } from '@ValenceLabs/core/components/Switch/Switch';
import { Toggle } from '@ValenceLabs/core/components/Toggle/Toggle';
import { ToggleGroup } from '@ValenceLabs/core/components/ToggleGroup/ToggleGroup';
import { createCollection, updateCollection } from '@ValenceClient/collections/fetchCollections';
import { collectionQueries } from '@ValenceClient/query/collectionQueries';
import { useWhatIMayDo } from '@ValenceClient/session/useWhatIMayDo';
import { draftOfTitleRules } from '@ValenceClient/smart/draftOfTitleRules';
import { titleRulesOf } from '@ValenceClient/smart/titleRulesOf';
import { SmartRulesEditor } from '@ValenceScreens/components/SmartRulesEditor/SmartRulesEditor';
import type { CollectionEditDialogProps } from './CollectionEditDialog.types';
import { say } from '@ValenceI18n/say';

/**
 * Makes a collection, or changes one: its name, what it gathers, and whether the order it is in
 * means something — a saga watched in release order, rather than a director's films in any order.
 * A smart collection is asked for its rules instead. Somebody who looks after the libraries says
 * whether a new one is for everyone or for themselves; anybody else's is their own, and their own
 * may be shared with everyone.
 *
 * @param isOpen - Whether it is showing.
 * @param onClose - Closes it.
 * @param collection - The collection being changed, or nothing to make a new one.
 * @param startsWith - What a new one holds from the start, such as the title it was made from.
 * @param onSaved - Called with the collection once it has been made or changed.
 * @param isSmart - Whether a new one fills itself from rules.
 * @param letsChooseSmart - Whether a new one may be either kind, smart to begin with.
 * @param startsWithRules - The rules a new smart one starts from, such as the filters it was made
 *   from.
 */
const CollectionEditDialog = ({
  isOpen,
  onClose,
  collection,
  startsWith = [],
  onSaved,
  isSmart: isNewSmart = false,
  letsChooseSmart = false,
  startsWithRules,
}: CollectionEditDialogProps) => {
  const cache = useQueryClient();
  const { may } = useWhatIMayDo();
  const mayManage = may('library.edit');
  const [name, setName] = useState(collection?.name ?? '');
  const [description, setDescription] = useState(collection?.description ?? '');
  const [isOrdered, setIsOrdered] = useState(collection?.isOrdered ?? false);
  const [rules, setRules] = useState(() =>
    draftOfTitleRules(collection?.rules ?? startsWithRules ?? null),
  );
  const [isForEveryone, setIsForEveryone] = useState(false);
  const [isSmartChosen, setIsSmartChosen] = useState(true);
  const [isShared, setIsShared] = useState(collection?.isShared ?? false);
  const [isSaving, setIsSaving] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const [isChecked, setIsChecked] = useState(false);
  const isNew = collection === undefined;
  const isSmart = collection?.isSmart ?? (letsChooseSmart ? isSmartChosen : isNewSmart);
  const isMine = collection?.isMine === true;
  const hasRulesItReads = collection === undefined || collection.rules !== null;
  const title = isSmart
    ? isNew
      ? say('common.newSmartCollection')
      : say('common.editSmartCollection')
    : isNew
      ? say('common.newCollection')
      : say('screens.collectionEditDialog.editCollection');

  const [wasOpen, setWasOpen] = useState(isOpen);

  if (wasOpen !== isOpen) {
    setWasOpen(isOpen);

    if (isOpen) {
      setName(collection?.name ?? '');
      setDescription(collection?.description ?? '');
      setIsOrdered(collection?.isOrdered ?? false);
      setRules(draftOfTitleRules(collection?.rules ?? startsWithRules ?? null));
      setIsForEveryone(false);
      setIsSmartChosen(true);
      setIsShared(collection?.isShared ?? false);
      setProblem(null);
      setIsChecked(false);
    }
  }

  const save = async () => {
    const trimmed = name.trim();
    const described = description.trim() === '' ? null : description.trim();

    if (trimmed === '') {
      setProblem(say('screens.collectionEditDialog.aCollectionNeedsAName'));

      return;
    }

    const smartRules = isSmart && hasRulesItReads ? titleRulesOf(rules) : null;

    if (isSmart && hasRulesItReads && smartRules === null) {
      setIsChecked(true);

      return;
    }

    setIsSaving(true);

    const saved = isNew
      ? ((
          await createCollection({
            name: trimmed,
            description: described,
            isOrdered,
            ...(smartRules === null
              ? startsWith.length === 0
                ? {}
                : { entries: [...startsWith] }
              : { rules: smartRules, isPersonal: !(mayManage && isForEveryone) }),
          })
        )?.id ?? null)
      : (await updateCollection(collection.id, {
            name: trimmed,
            description: described,
            isOrdered,
            ...(smartRules === null ? {} : { rules: smartRules }),
            ...(isMine ? { isShared } : {}),
          }))
        ? collection.id
        : null;

    setIsSaving(false);

    if (saved === null) {
      setProblem(
        isNew
          ? say('screens.collectionEditDialog.thatCollectionCouldNotBeMade')
          : say('common.thatCouldNotBeSaved'),
      );

      return;
    }

    void cache.invalidateQueries({ queryKey: collectionQueries.key });
    onSaved?.(saved);
    onClose();
  };

  const settings = (
    <>
      {isNew && letsChooseSmart ? (
        <ListRow
          title={say('common.smartCollection')}
          description={say('common.fillsItselfFromItsRules')}
        >
          <Switch
            label={say('common.smartCollection')}
            hideLabel
            checked={isSmartChosen}
            onCheckedChange={setIsSmartChosen}
          />
        </ListRow>
      ) : null}

      {isSmart && isNew && mayManage ? (
        <ListRow title={say('screens.smartRules.whoSeesIt')}>
          <ToggleGroup
            label={say('screens.smartRules.whoSeesIt')}
            size="sm"
            value={isForEveryone ? 'everyone' : 'me'}
            onValueChange={(next) => {
              setIsForEveryone(next === 'everyone');
            }}
          >
            <Toggle value="me">{say('screens.smartRules.justMe')}</Toggle>
            <Toggle value="everyone">{say('common.everyone')}</Toggle>
          </ToggleGroup>
        </ListRow>
      ) : null}

      {isMine ? (
        <ListRow title={say('screens.smartRules.shareItWithEveryone')}>
          <Switch
            label={say('screens.smartRules.shareItWithEveryone')}
            hideLabel
            checked={isShared}
            onCheckedChange={setIsShared}
          />
        </ListRow>
      ) : null}
    </>
  );

  return (
    <Dialog
      label={title}
      open={isOpen}
      onOpenChange={(open) => {
        if (!open) {
          onClose();
        }
      }}
      focusFirst
    >
      <DialogHeader>
        <DialogTitle>{title}</DialogTitle>
      </DialogHeader>

      <DialogContent>
        <div className="flex flex-col gap-5">
          <Field label={say('common.name')} {...(problem === null ? {} : { error: problem })}>
            <Input
              value={name}
              onValueChange={(next) => {
                setName(next);
                setProblem(null);
              }}
            />
          </Field>

          <Field label={say('common.description')}>
            <Input
              value={description}
              placeholder={say('screens.collectionEditDialog.whatTheseHaveInCommon')}
              onValueChange={setDescription}
            />
          </Field>

          {isSmart && !hasRulesItReads ? (
            <>
              <List>{settings}</List>
              <p className="text-[0.8125rem] text-muted">
                {say('common.theseRulesComeFromANewerValence')}
              </p>
            </>
          ) : isSmart ? (
            <SmartRulesEditor of="titles" draft={rules} isChecked={isChecked} onChange={setRules}>
              {settings}
            </SmartRulesEditor>
          ) : (
            <List>
              {settings}
              <ListRow
                title={say('common.theOrderMatters')}
                description={say('screens.collectionEditDialog.forASagaWatchedInOrder')}
              >
                <Switch
                  label={say('common.theOrderMatters')}
                  hideLabel
                  checked={isOrdered}
                  onCheckedChange={setIsOrdered}
                />
              </ListRow>
            </List>
          )}
        </div>
      </DialogContent>

      <DialogFooter
        dismiss={{ label: say('common.cancel'), onChoose: onClose }}
        confirm={{
          label: isNew ? say('common.create') : say('common.save'),
          onChoose: () => {
            void save();
          },
          loading: isSaving,
        }}
      />
    </Dialog>
  );
};

CollectionEditDialog.displayName = 'CollectionEditDialog';

export { CollectionEditDialog };
