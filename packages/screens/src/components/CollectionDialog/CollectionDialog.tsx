import { useEffect, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ImagePlus as ImagePlusIcon,
  Layers as LayersIcon,
  MoreHorizontal as MoreHorizontalIcon,
  X as XIcon,
} from '@keyline-icons/react';
import {
  Bin as BinFilledIcon,
  Image as ImageFilledIcon,
  SquarePen as SquarePenFilledIcon,
  ArrowLeft as ArrowLeftFilledIcon,
  ArrowRight as ArrowRightFilledIcon,
  Minus as MinusFilledIcon,
} from '@keyline-icons/react/fill';
import { AlertDialog } from '@ValenceLabs/core/components/AlertDialog/AlertDialog';
import { Button } from '@ValenceLabs/core/components/Button/Button';
import { ButtonMenu } from '@ValenceLabs/core/components/ButtonMenu/ButtonMenu';
import { Dialog } from '@ValenceLabs/core/components/Dialog/Dialog';
import { DialogContent } from '@ValenceLabs/core/components/DialogContent/DialogContent';
import { DropdownItem } from '@ValenceLabs/core/components/DropdownItem/DropdownItem';
import { EmptyState } from '@ValenceLabs/core/components/EmptyState/EmptyState';
import { ErrorState } from '@ValenceLabs/core/components/ErrorState/ErrorState';
import { FileInput } from '@ValenceLabs/core/components/FileInput/FileInput';
import { ReadMore } from '@ValenceLabs/core/components/ReadMore/ReadMore';
import { Skeleton } from '@ValenceLabs/core/components/Skeleton/Skeleton';
import { Toggle } from '@ValenceLabs/core/components/Toggle/Toggle';
import { ToggleGroup } from '@ValenceLabs/core/components/ToggleGroup/ToggleGroup';
import { failed } from '@ValenceLabs/core/components/Toast/failed';
import { worked } from '@ValenceLabs/core/components/Toast/worked';
import {
  dropCollectionArtwork,
  dropFromCollection,
  moveInCollection,
  removeCollection,
  saveCollectionArtwork,
} from '@ValenceClient/collections/fetchCollections';
import { arrangeCollection } from '@ValenceClient/collections/arrangeCollection';
import { whereAnEntryLands } from '@ValenceClient/music/whereAnEntryLands';
import { collectionQueries } from '@ValenceClient/query/collectionQueries';
import { useWhatIMayDo } from '@ValenceClient/session/useWhatIMayDo';
import { CollectionCover } from '@ValenceScreens/components/CollectionCover/CollectionCover';
import { CollectionEditDialog } from '@ValenceScreens/components/CollectionEditDialog/CollectionEditDialog';
import { DialogHeadline } from '@ValenceScreens/components/DialogHeadline/DialogHeadline';
import { DialogHeadlinePart } from '@ValenceScreens/components/DialogHeadlinePart/DialogHeadlinePart';
import { PanelCardAction } from '@ValenceScreens/components/PanelCardAction/PanelCardAction';
import { RailCard } from '@ValenceScreens/components/RailCard/RailCard';
import { PICTURE_LIMITS } from '@ValenceContracts/constants/PICTURE_LIMITS';
import { FramePictureDialog } from '@ValenceScreens/components/FramePictureDialog/FramePictureDialog';
import { PICTURE_ASPECTS } from '@ValenceContracts/constants/PICTURE_ASPECTS';
import { CollectionOrderSchema } from '@ValenceContracts/schemas/Collection';
import type { CollectionOrder } from '@ValenceContracts/schemas/Collection';
import type { CollectionDialogProps } from './CollectionDialog.types';
import { say } from '@ValenceI18n/say';
import { VirtualGrid } from '@ValenceLabs/core/components/VirtualGrid/VirtualGrid';
import { sayCount } from '@ValenceI18n/sayCount';

const PICTURES = 'image/jpeg,image/png,image/webp,image/avif,image/gif';

const CARD_WIDTH = 148;

const ROW_HEIGHT = 280;
/**
 * One collection in full: its cover, what it gathers, and every film and programme in it this viewer
 * may see, laid out as whoever made it placed them, by year, or by name.
 *
 * Somebody who may edit the libraries can also look after it from here — rename it and say what it
 * is, say whether its order matters, give it artwork of its own or take that away, move a title
 * earlier or later while it is laid out as placed, take a title out, and delete it, which leaves
 * everything that was in it where it is. A profile's own smart collection is looked after by that
 * profile instead, and a smart collection holds whatever keeps its rules, so nothing in it is moved
 * or taken out by hand: its rules are changed instead. Somebody who looks after the libraries may
 * still delete a collection another profile shared, though not change it.
 *
 * @param collectionId - Which collection to open, or null while none is open.
 * @param onClose - Told when the dialog was dismissed.
 * @param onPlay - Told to start something in it, and where from.
 * @param onInspect - Told to open the page about a film in it.
 * @param onOpenShow - Told to open a programme in it.
 */
const CollectionDialog = ({
  collectionId,
  onClose,
  onPlay,
  onInspect,
  onOpenShow,
}: CollectionDialogProps) => {
  const cache = useQueryClient();
  const { may } = useWhatIMayDo();
  const mayManage = may('library.edit');
  const [lastOpened, setLastOpened] = useState<string | null>(null);
  const [order, setOrder] = useState<CollectionOrder | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [isRemoving, setIsRemoving] = useState(false);
  const [isSendingArtwork, setIsSendingArtwork] = useState(false);
  const [framing, setFraming] = useState<File | null>(null);

  const shown = collectionId ?? lastOpened;
  const asked = useQuery({ ...collectionQueries.one(shown ?? ''), enabled: shown !== null });

  useEffect(() => {
    if (collectionId !== null) {
      setLastOpened(collectionId);
      setOrder(null);
    }
  }, [collectionId]);

  if (shown === null) {
    return null;
  }

  const refresh = () => {
    void cache.invalidateQueries({ queryKey: collectionQueries.key });
  };

  const detail = asked.data;
  const collection = detail?.collection ?? null;
  const arrangement = order ?? (collection?.isOrdered === true ? 'position' : 'year');
  const entries = detail === undefined ? [] : arrangeCollection(detail.entries, arrangement);
  const placed = detail?.entries.map((entry) => entry.id) ?? [];
  const mayLookAfter =
    collection !== null && (collection.owner === null ? mayManage : collection.isMine);
  const isSmart = collection?.isSmart === true;
  const mayChangeEntries = mayLookAfter && !isSmart;
  const mayRemove =
    mayLookAfter ||
    (collection !== null && collection.owner !== null && collection.isShared && mayManage);
  const mayReorder = mayChangeEntries && arrangement === 'position' && collection.isOrdered;
  const label = collection?.name ?? say('common.collection');

  const move = (from: number, to: number) => {
    const entry = detail?.entries[from];

    if (collection !== null && entry !== undefined) {
      void moveInCollection(collection.id, entry.id, whereAnEntryLands(placed, from, to)).then(
        refresh,
      );
    }
  };

  return (
    <Dialog
      label={label}
      open={collectionId !== null}
      onOpenChange={(open) => {
        if (!open) {
          onClose();
        }
      }}
      size="stage"
      className="data-[size=stage]:h-auto"
    >
      {collection === null ? null : (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-80 overflow-hidden opacity-60 [mask-image:linear-gradient(to_bottom,var(--color-black)_30%,transparent)] [transition:opacity_0.6s_var(--ease-out)] starting:opacity-0 motion-reduce:transition-none"
        >
          <CollectionCover
            collection={collection}
            className="absolute inset-0 aspect-auto size-full scale-125 rounded-none ring-0 blur-3xl"
          />
        </div>
      )}

      <DialogContent>
        <div className="absolute end-4 top-4 z-10">
          <Button variant="glass" icon={XIcon} label={say('common.close')} onClick={onClose} />
        </div>

        <div key={shown} className="relative flex flex-col gap-8 pb-6">
          {asked.isError ? (
            <ErrorState
              size="compact"
              title={say('common.thisCollectionCouldNotBeRead')}
              detail={say('ui.couldNotRead.theServerMayBeUnreachable')}
              tryAgainLabel={say('common.tryAgain')}
              tryingAgain={asked.isFetching}
              onTryAgain={() => {
                void asked.refetch();
              }}
            />
          ) : null}

          {collection === null ? (
            asked.isError ? null : (
              <div aria-hidden className="flex items-center gap-6 pt-4">
                <Skeleton shape="card" className="aspect-[2/3] w-36" />
                <span className="flex flex-1 flex-col gap-3">
                  <Skeleton shape="soft" className="h-8 w-2/3" />
                  <Skeleton shape="soft" className="h-4 w-1/3" />
                </span>
              </div>
            )
          ) : (
            <DialogHeadline className="flex flex-col gap-6 pt-4 pe-12 sm:flex-row sm:items-center">
              <DialogHeadlinePart
                as="span"
                className="block w-32 shrink-0 [box-shadow:var(--rail-card-picture-shadow)] sm:w-40"
              >
                <CollectionCover collection={collection} className="w-full" />
              </DialogHeadlinePart>

              <span className="flex min-w-0 flex-1 flex-col gap-1.5">
                <DialogHeadlinePart as="span" className="text-xs font-semibold text-muted">
                  {collection.isSmart ? say('common.smartCollection') : say('common.collection')}
                </DialogHeadlinePart>

                <DialogHeadlinePart
                  as="h2"
                  isTitle
                  className="text-3xl font-semibold tracking-[-0.02em] text-balance text-text"
                >
                  {collection.name}
                </DialogHeadlinePart>

                <DialogHeadlinePart as="span" className="text-sm text-muted">
                  {collection.isSmart
                    ? `${sayCount('common.count.titles', collection.entryCount)} · ${say('common.fillsItselfFromItsRules')}`
                    : collection.isOrdered
                      ? say('common.countTitlesInOrder', {
                          count: sayCount('common.count.titles', collection.entryCount),
                        })
                      : sayCount('common.count.titles', collection.entryCount)}
                </DialogHeadlinePart>

                {collection.description === null ? null : (
                  <DialogHeadlinePart
                    as="span"
                    className="block max-w-prose pt-1 text-sm text-text"
                  >
                    <ReadMore
                      lines={3}
                      moreLabel={say('common.readMore')}
                      lessLabel={say('common.readLess')}
                    >
                      {collection.description}
                    </ReadMore>
                  </DialogHeadlinePart>
                )}

                {mayLookAfter ? (
                  <DialogHeadlinePart as="span" className="flex flex-wrap items-center gap-2 pt-2">
                    <FileInput
                      look="button"
                      accept={PICTURES}
                      variant="secondary"
                      size="sm"
                      icon={ImagePlusIcon}
                      loading={isSendingArtwork}
                      uploadingText={say('common.working')}
                      value={[]}
                      onFilesChange={(files) => {
                        setFraming(files[0] ?? null);
                      }}
                    >
                      {say('screens.collectionDialog.chooseArtwork')}
                    </FileInput>

                    <FramePictureDialog
                      file={framing}
                      limits={PICTURE_LIMITS.artwork}
                      aspect={PICTURE_ASPECTS.poster}
                      onClose={() => {
                        setFraming(null);
                      }}
                      onUse={(file, frame) => {
                        setFraming(null);
                        setIsSendingArtwork(true);
                        void saveCollectionArtwork(collection.id, file, frame).then((wrong) => {
                          setIsSendingArtwork(false);
                          refresh();

                          if (wrong === null) {
                            worked(
                              say('screens.collectionDialog.nameHasNewArtwork', {
                                name: collection.name,
                              }),
                              { dismissLabel: say('common.dismiss') },
                            );
                          } else {
                            failed(wrong, { dismissLabel: say('common.dismiss') });
                          }
                        });
                      }}
                    />

                    <Button
                      variant="secondary"
                      size="sm"
                      icon={MoreHorizontalIcon}
                      label={say('common.moreForName', { name: collection.name })}
                    >
                      <ButtonMenu>
                        <DropdownItem
                          icon={SquarePenFilledIcon}
                          onClick={() => {
                            setIsEditing(true);
                          }}
                        >
                          {collection.isSmart
                            ? say('common.editSmartCollection')
                            : say('common.editDetails')}
                        </DropdownItem>
                        {collection.hasOwnArtwork ? (
                          <DropdownItem
                            icon={ImageFilledIcon}
                            onClick={() => {
                              void dropCollectionArtwork(collection.id).then(refresh);
                            }}
                          >
                            {say('screens.collectionDialog.useThePostersInIt')}
                          </DropdownItem>
                        ) : null}
                        <DropdownItem
                          icon={BinFilledIcon}
                          tone="error"
                          onClick={() => {
                            setIsRemoving(true);
                          }}
                        >
                          {say('screens.collectionDialog.deleteCollection')}
                        </DropdownItem>
                      </ButtonMenu>
                    </Button>
                  </DialogHeadlinePart>
                ) : mayRemove ? (
                  <DialogHeadlinePart as="span" className="flex flex-wrap items-center gap-2 pt-2">
                    <Button
                      variant="secondary"
                      size="sm"
                      icon={MoreHorizontalIcon}
                      label={say('common.moreForName', { name: collection.name })}
                    >
                      <ButtonMenu>
                        <DropdownItem
                          icon={BinFilledIcon}
                          tone="error"
                          onClick={() => {
                            setIsRemoving(true);
                          }}
                        >
                          {say('screens.collectionDialog.deleteCollection')}
                        </DropdownItem>
                      </ButtonMenu>
                    </Button>
                  </DialogHeadlinePart>
                ) : null}
              </span>
            </DialogHeadline>
          )}

          {detail === undefined || detail.entries.length === 0 ? null : (
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-5">
              <h3 className="text-sm font-medium text-text">
                {sayCount('common.count.titles', detail.entries.length)}
              </h3>
              <ToggleGroup
                label={say('common.arrangeIt')}
                size="sm"
                value={arrangement}
                onValueChange={(id) => {
                  const chosen = CollectionOrderSchema.safeParse(id);

                  if (chosen.success) {
                    setOrder(chosen.data);
                  }
                }}
              >
                {collection?.isOrdered === true ? (
                  <Toggle value="position">{say('common.itsOwnOrder')}</Toggle>
                ) : null}
                <Toggle value="year">{say('common.byYear')}</Toggle>
                <Toggle value="title">{say('common.byName')}</Toggle>
              </ToggleGroup>
            </div>
          )}

          {detail !== undefined && detail.entries.length === 0 ? (
            <EmptyState
              icon={LayersIcon}
              size="section"
              title={say('common.nothingInThisCollectionYet')}
              {...(isSmart
                ? { detail: say('common.noTitleKeepsItsRulesYet') }
                : mayLookAfter
                  ? { detail: say('screens.collectionDialog.addFilmsAndProgrammesFromTheir') }
                  : {})}
            />
          ) : null}

          {entries.length === 0 ? null : (
            <VirtualGrid
              label={label}
              isList
              count={entries.length}
              leastCardWidth={CARD_WIDTH}
              rowHeight={ROW_HEIGHT}
              gap={20}
            >
              {(at) => {
                const entry = entries[at];

                return entry === undefined ? null : (
                  <div key={entry.id} role="listitem" className="flex min-w-0 flex-col gap-1">
                    <RailCard
                      growsOnHover={false}
                      media={entry.media}
                      shape="poster"
                      isSeries={entry.kind === 'series'}
                      onPlay={onPlay}
                      onInspect={onInspect}
                      onOpenShow={onOpenShow}
                    />

                    {mayChangeEntries ? (
                      <span className="flex flex-wrap items-center gap-1">
                        {mayReorder && at > 0 ? (
                          <PanelCardAction
                            icon={ArrowLeftFilledIcon}
                            onClick={() => {
                              move(at, at - 1);
                            }}
                          >
                            {say('screens.collectionDialog.earlier')}
                          </PanelCardAction>
                        ) : null}

                        {mayReorder && at < entries.length - 1 ? (
                          <PanelCardAction
                            icon={ArrowRightFilledIcon}
                            onClick={() => {
                              move(at, at + 1);
                            }}
                          >
                            {say('screens.collectionDialog.later')}
                          </PanelCardAction>
                        ) : null}

                        <PanelCardAction
                          icon={MinusFilledIcon}
                          onClick={() => {
                            void dropFromCollection(collection.id, entry.id).then(refresh);
                          }}
                        >
                          {say('common.forget')}
                        </PanelCardAction>
                      </span>
                    ) : null}
                  </div>
                );
              }}
            </VirtualGrid>
          )}
        </div>
      </DialogContent>

      {mayLookAfter ? (
        <CollectionEditDialog
          isOpen={isEditing}
          collection={collection}
          onClose={() => {
            setIsEditing(false);
          }}
        />
      ) : null}

      {mayRemove ? (
        <>
          <AlertDialog
            open={isRemoving}
            title={say('common.deleteName', { name: collection.name })}
            detail={say('screens.collectionDialog.theFilmsAndProgrammesInIt')}
            confirmLabel={say('common.delete')}
            dismissLabel={say('common.cancel')}
            destructive
            onOpenChange={(open) => {
              if (!open) {
                setIsRemoving(false);
              }
            }}
            onConfirm={() => {
              void removeCollection(collection.id).then((removed) => {
                setIsRemoving(false);
                refresh();

                if (removed) {
                  onClose();
                } else {
                  failed(say('screens.collectionDialog.thatCollectionCouldNotBeDeleted'), {
                    dismissLabel: say('common.dismiss'),
                  });
                }
              });
            }}
          />
        </>
      ) : null}
    </Dialog>
  );
};

CollectionDialog.displayName = 'CollectionDialog';

export { CollectionDialog };
