import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Button } from '@ValenceUI/Button';
import { CouldNotRead } from '@ValenceUI/CouldNotRead';
import { Dialog } from '@ValenceUI/Dialog';
import { DialogContent } from '@ValenceUI/DialogContent';
import { DialogFooter } from '@ValenceUI/DialogFooter';
import { DialogTitle } from '@ValenceUI/DialogTitle';
import { SegmentedRow } from '@ValenceUI/SegmentedRow';
import { Spinner } from '@ValenceUI/Spinner';
import { TextField } from '@ValenceUI/TextField';
import { notify } from '@ValenceUI/notify';
import { saveChapterTitles } from '@ValenceClient/admin/saveChapterTitles';
import { adminQueries } from '@ValenceClient/query/adminQueries';
import { bookQueries } from '@ValenceClient/query/bookQueries';
import { playbackQueries } from '@ValenceClient/query/playbackQueries';
import { clockToTheTenth } from '@ValenceScreens/admin/clockToTheTenth';
import { CHAPTER_USES } from '@ValenceContracts/schemas/ChapterTitles';
import type {
  ChapterTitles,
  ChapterUse,
  SaveChapterTitles,
} from '@ValenceContracts/schemas/ChapterTitles';
import { say } from '@ValenceI18n/say';
import type { ChapterTitlesDialogProps } from './ChapterTitlesDialog.types';

const USE_LABELS: Record<ChapterUse, string> = {
  automatic: say('common.automatic'),
  files: say('screens.adminArea.chapterTitles.fromTheFiles'),
  found: say('screens.adminArea.chapterTitles.foundByValence'),
};

const USES = CHAPTER_USES.map((id) => ({ id, label: USE_LABELS[id] }));

/**
 * Says which titles Valence has found for something, and how.
 *
 * @param foundBy - How they were found, or nothing where none were.
 * @returns What to say.
 */
const wordsForFound = (foundBy: string | null): string => {
  switch (foundBy) {
    case 'contents':
      return say('screens.adminArea.chapterTitles.foundInTheEbook');
    case 'catalogue':
      return say('screens.adminArea.chapterTitles.foundOnAudible');
    case 'heard':
      return say('screens.adminArea.chapterTitles.heardByWhisper');
    case 'scenes':
      return say('screens.adminArea.chapterTitles.splitWhereScenesChange');
    case null:
      return say('screens.adminArea.chapterTitles.nothingFoundYet');
    default:
      return say('screens.adminArea.chapterTitles.foundSomeOtherWay');
  }
};

/**
 * Edits the chapter titles of one audiobook, film or episode: a field for each chapter, and, while
 * none are typed by hand, which set of titles it uses. A field left empty keeps the title the chapter
 * had.
 *
 * @param of - The audiobook, film or episode, or nothing while the dialog is closed.
 * @param name - What it is called.
 * @param onClose - Told to close.
 */
const ChapterTitlesDialog = ({ of, name, onClose }: ChapterTitlesDialogProps) => {
  const cache = useQueryClient();
  const asked = useQuery({
    ...adminQueries.chapterTitles(of ?? { kind: 'media', id: '' }),
    enabled: of !== null,
  });
  const [typed, setTyped] = useState<ReadonlyMap<number, string>>(new Map());
  const [isSaving, setIsSaving] = useState(false);
  const held = asked.data;
  const heading = say('screens.adminArea.chapterTitles.chapterTitles');

  const close = () => {
    if (isSaving) {
      return;
    }

    setTyped(new Map());
    onClose();
  };

  const save = async (change: SaveChapterTitles): Promise<ChapterTitles | null> => {
    if (of === null) {
      return null;
    }

    setIsSaving(true);

    try {
      const answer = await saveChapterTitles(of, change);

      cache.setQueryData(adminQueries.chapterTitles(of).queryKey, answer);
      setTyped(new Map());
      void cache.invalidateQueries({
        queryKey: of.kind === 'books' ? bookQueries.key : playbackQueries.chapters(of.id).queryKey,
      });
      notify.worked(say('screens.adminArea.chapterTitles.chapterTitlesSaved'));

      return answer;
    } catch (error) {
      notify.failed(
        error instanceof Error
          ? error.message
          : say('client.admin.saveChapterTitles.theChapterTitlesCouldNotBeSaved'),
      );

      void cache.invalidateQueries({ queryKey: adminQueries.chapterTitles(of).queryKey });

      return null;
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Dialog label={heading} isOpen={of !== null} onClose={close}>
      <DialogTitle title={heading} detail={name} size="compact" />

      <DialogContent>
        {asked.isError ? (
          <CouldNotRead
            said={say('screens.adminArea.chapterTitles.theChapterTitlesCouldNotBeRead')}
            isTryingAgain={asked.isFetching}
            onTryAgain={() => {
              void asked.refetch();
            }}
          />
        ) : held === undefined ? (
          <Spinner
            isCentered
            size="sm"
            label={say('screens.adminArea.chapterTitles.readingTheChapterTitles')}
          />
        ) : (
          <div className="flex flex-col gap-4">
            {held.isEdited ? (
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-sm text-text-muted">
                  {say('screens.adminArea.chapterTitles.someWereTypedByHand')}
                </p>
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={isSaving}
                  onClick={() => {
                    void save({ use: held.use, titles: null });
                  }}
                >
                  {say('screens.adminArea.chapterTitles.forgetTypedTitles')}
                </Button>
              </div>
            ) : (
              <div className="flex flex-col gap-2">
                <SegmentedRow
                  label={say('screens.adminArea.chapterTitles.titlesToUse')}
                  size="sm"
                  items={USES}
                  value={held.use}
                  isDisabled={isSaving || typed.size > 0}
                  onSelect={(id) => {
                    const use = CHAPTER_USES.find((one) => one === id);

                    if (use !== undefined && use !== held.use) {
                      void save({ use, titles: null });
                    }
                  }}
                />
                <p className="text-xs text-text-muted">
                  {held.use === 'found' && held.foundBy === null
                    ? say('screens.adminArea.chapterTitles.lookingForTitles')
                    : wordsForFound(held.foundBy)}
                </p>
              </div>
            )}

            {held.chapters.length === 0 ? (
              <p className="text-sm text-text-muted">
                {say('screens.adminArea.chapterTitles.noChapters')}
              </p>
            ) : (
              <ol className="flex flex-col gap-2">
                {held.chapters.map((chapter, at) => {
                  const number = (at + 1).toString();

                  return (
                    <li key={number} className="flex items-center gap-3">
                      <span className="w-20 shrink-0 text-end text-xs tabular-nums text-text-muted">
                        {clockToTheTenth(chapter.startSeconds)}
                      </span>
                      <TextField
                        label={say('screens.adminArea.chapterTitles.titleOfChapterNumber', {
                          number,
                        })}
                        isLabelHidden
                        size="sm"
                        className="min-w-0 flex-1"
                        placeholder={
                          (held.isEdited ? null : chapter.title) ??
                          say('server.books.chapterNumbered', { number })
                        }
                        value={typed.get(at) ?? chapter.title ?? ''}
                        onValueChange={(value) => {
                          setTyped((before) => new Map(before).set(at, value));
                        }}
                      />
                    </li>
                  );
                })}
              </ol>
            )}
          </div>
        )}
      </DialogContent>

      <DialogFooter
        dismiss={{ onChoose: close, isDisabled: isSaving }}
        confirm={{
          label: say('common.save'),
          isLoading: isSaving,
          isDisabled: held === undefined || typed.size === 0,
          onChoose: () => {
            if (held === undefined) {
              return;
            }

            void save({
              use: held.use,
              titles: held.chapters.map((_chapter, at) => typed.get(at) ?? null),
            }).then((answer) => {
              if (answer !== null) {
                onClose();
              }
            });
          },
        }}
      />
    </Dialog>
  );
};

ChapterTitlesDialog.displayName = 'ChapterTitlesDialog';

export { ChapterTitlesDialog };
