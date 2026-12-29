import { useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotionConfig } from 'motion/react';
import { Headphones as HeadphonesIcon } from '@keyline-icons/react/fill';
import { stepSlide } from '@ValenceLabs/core/animations/stepSlide';
import { revealTransition } from '@ValenceLabs/core/animations/revealTransition';
import { Badge } from '@ValenceLabs/core/components/Badge/Badge';
import { Button } from '@ValenceLabs/core/components/Button/Button';
import { Dialog } from '@ValenceLabs/core/components/Dialog/Dialog';
import { DialogContent } from '@ValenceLabs/core/components/DialogContent/DialogContent';
import { DialogFooter } from '@ValenceLabs/core/components/DialogFooter/DialogFooter';
import { DialogHeader } from '@ValenceLabs/core/components/DialogHeader/DialogHeader';
import { DialogSubtitle } from '@ValenceLabs/core/components/DialogSubtitle/DialogSubtitle';
import { DialogTitle } from '@ValenceLabs/core/components/DialogTitle/DialogTitle';
import { Progress } from '@ValenceLabs/core/components/Progress/Progress';
import { Toggle } from '@ValenceLabs/core/components/Toggle/Toggle';
import { ToggleGroup } from '@ValenceLabs/core/components/ToggleGroup/ToggleGroup';
import { Spinner } from '@ValenceLabs/core/components/Spinner/Spinner';
import { Switch } from '@ValenceLabs/core/components/Switch/Switch';
import {
  applyAudiobookMatch,
  autoMatchAudiobook,
} from '@ValenceClient/admin/fetchAudiobookMatching';
import { bookCoverUrl } from '@ValenceClient/books/fetchBooks';
import { AudiobookMatchDialog } from '@ValenceScreens/components/AdminArea/components/AudiobookMatchDialog/AudiobookMatchDialog';
import { AUDIOBOOK_SOURCE_NAMES } from '@ValenceScreens/components/AdminArea/components/AudiobookMatchDialog/AUDIOBOOK_SOURCE_NAMES';
import { IconTile } from '@ValenceScreens/components/IconTile/IconTile';
import { LIBRARY_KIND_NAMES } from '@ValenceScreens/components/AdminArea/LIBRARY_KIND_NAMES';
import { SwitchList } from '@ValenceScreens/components/AdminArea/components/SwitchList/SwitchList';
import { ReviewOne } from './components/ReviewOne/ReviewOne';
import { AUDIOBOOK_FIELDS } from '@ValenceContracts/schemas/AudiobookMatch';
import type { AudiobookMatch } from '@ValenceContracts/schemas/AudiobookMatch';
import type { Book } from '@ValenceContracts/schemas/Book';
import type { AudiobookAutoMatchDialogProps } from './AudiobookAutoMatchDialog.types';
import { say } from '@ValenceI18n/say';
import { sayCount } from '@ValenceI18n/sayCount';

type Outcome =
  | { kind: 'looking' }
  | { kind: 'matched'; match: AudiobookMatch | null }
  | {
      kind: 'review';
      candidates: readonly AudiobookMatch[];
      filesSeconds: number | null;
      files: readonly string[];
    }
  | {
      kind: 'none';
      candidates: readonly AudiobookMatch[];
      filesSeconds: number | null;
      files: readonly string[];
    };

type Showing = 'all' | 'matched' | 'review' | 'none';

/**
 * What to say under an audiobook's title: who read the recording it was matched to, and where that
 * came from, once it is matched to one; who wrote it otherwise.
 *
 * @param book - The audiobook.
 * @param outcome - How matching it went, if it has been tried.
 * @returns The line, or nothing.
 */
const lineUnder = (book: Book, outcome: Outcome | undefined): string | null => {
  const match = outcome?.kind === 'matched' ? outcome.match : null;

  if (match !== null) {
    return [
      match.narrators.length === 0
        ? null
        : say('screens.adminArea.audiobookMatchDialog.readByNames', {
            names: match.narrators.join(', '),
          }),
      AUDIOBOOK_SOURCE_NAMES[match.source](),
    ]
      .filter((part) => part !== null)
      .join(' · ');
  }

  return book.authors === null || book.authors.length === 0 ? null : book.authors.join(', ');
};

/**
 * Matches the audiobooks given where one recording clearly fits each, one after another — by the
 * Audible id a folder names, or by title, author and narrator at about the same length — and leaves
 * the rest for a person. It lists them as the admin area's other choices of several are, in a well
 * of switches, each with its cover and author, all on to begin with so some can be switched off and
 * left out, with how many are on and a switch for all of them; only those on are tried. Once one
 * has been tried its switch gives way to how it went: a spinner while it is looked at, then that it
 * is matched, with who read the recording and where it came from, needs a look, or was not found,
 * those two with a way to match it by hand. A bar says how far through it is, it can be stopped
 * part way, and once it has run, tabs as the Media page's show those of one outcome. Those it could
 * not match are reviewed in place, one at a time — all of them, or the one whose Match is pressed —
 * each beside the recordings that came closest, any of which matches it with a press and goes on
 * to the next; one can be skipped, or searched for in full where none of those is right.
 *
 * @param books - The audiobooks, or nothing while it is closed.
 * @param onClose - Closes it.
 * @param onMatched - Told it matched at least one, once it is done.
 */
const AudiobookAutoMatchDialog = ({ books, onClose, onMatched }: AudiobookAutoMatchDialogProps) => {
  const [outcomes, setOutcomes] = useState<ReadonlyMap<string, Outcome>>(new Map());
  const [isRunning, setIsRunning] = useState(false);
  const [showing, setShowing] = useState<Showing>('all');
  const [searching, setSearching] = useState<Book | null>(null);
  const [queue, setQueue] = useState<readonly string[]>([]);
  const [at, setAt] = useState(0);
  const [isPicking, setIsPicking] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const [direction, setDirection] = useState(1);
  const prefersReducedMotion = useReducedMotionConfig();
  const [skipped, setSkipped] = useState<ReadonlySet<string>>(new Set());
  const isStopping = useRef(false);
  const opening = useRef(0);
  const list = books ?? [];
  const tried = [...outcomes.values()].filter((one) => one.kind !== 'looking').length;
  const untried = list.filter((book) => !outcomes.has(book.id));
  const chosen = untried.filter((book) => !skipped.has(book.id));
  const count = (kind: Outcome['kind']) =>
    [...outcomes.values()].filter((one) => one.kind === kind).length;
  const left = list.filter((book) => {
    const outcome = outcomes.get(book.id)?.kind;

    return outcome === 'review' || outcome === 'none';
  });
  const shown =
    showing === 'all' ? list : list.filter((book) => outcomes.get(book.id)?.kind === showing);
  const hasRun = !isRunning && tried > 0;

  const hasBeenStopped = () => isStopping.current;

  const run = async () => {
    setIsRunning(true);
    isStopping.current = false;

    const openedAs = opening.current;
    let held = new Map(outcomes);
    const tell = (bookId: string, outcome: Outcome) => {
      held = new Map(held).set(bookId, outcome);

      if (opening.current === openedAs) {
        setOutcomes(held);
      }
    };

    for (const book of chosen) {
      if (hasBeenStopped()) {
        break;
      }

      tell(book.id, { kind: 'looking' });

      const answer = await autoMatchAudiobook(book.id);

      tell(
        book.id,
        answer.kind === 'refused'
          ? { kind: 'none', candidates: [], filesSeconds: null, files: [] }
          : answer.value.outcome === 'matched'
            ? { kind: 'matched', match: answer.value.match }
            : {
                kind: answer.value.outcome === 'review' ? 'review' : 'none',
                candidates: answer.value.candidates,
                filesSeconds: answer.value.filesSeconds,
                files: answer.value.files,
              },
      );
    }

    setIsRunning(false);

    if ([...held.values()].some((one) => one.kind === 'matched')) {
      onMatched();
    }
  };

  const close = () => {
    isStopping.current = true;
    opening.current += 1;
    setOutcomes(new Map());
    setShowing('all');
    setSearching(null);
    setQueue([]);
    setSkipped(new Set());
    setProblem(null);
    onClose();
  };

  const review = (ids: readonly string[]) => {
    setQueue(ids);
    setAt(0);
    setProblem(null);
    setDirection(1);
  };

  const leave = () => {
    setQueue([]);
    setProblem(null);
    setDirection(-1);
  };

  const next = () => {
    setProblem(null);
    setDirection(1);

    if (at + 1 < queue.length) {
      setAt(at + 1);
    } else {
      leave();
    }
  };

  const reviewing = list.find((book) => book.id === queue[at]) ?? null;
  const reviewed = reviewing === null ? undefined : outcomes.get(reviewing.id);

  const pick = (match: AudiobookMatch) => {
    if (reviewing === null) {
      return;
    }

    setIsPicking(true);
    void applyAudiobookMatch(reviewing.id, {
      source: match.source,
      id: match.id,
      fields: [...AUDIOBOOK_FIELDS],
    }).then((refused) => {
      setIsPicking(false);

      if (refused === null) {
        setOutcomes((held) => new Map(held).set(reviewing.id, { kind: 'matched', match }));
        onMatched();
        next();
      } else {
        setProblem(refused);
      }
    });
  };

  const title = sayCount(
    'screens.adminArea.audiobookMatchDialog.count.matchAudiobooks',
    list.length,
  );

  return (
    <Dialog
      label={title}
      open={books !== null}
      onOpenChange={(open) => {
        if (!open) {
          close();
        }
      }}
      holdsOutsideClicks={isRunning}
    >
      <DialogHeader close closeLabel={say('common.close')}>
        <div className="flex items-center gap-3">
          <IconTile of={HeadphonesIcon} colour={LIBRARY_KIND_NAMES.books.colour} />
          <div className="flex min-w-0 flex-col">
            <DialogTitle>{title}</DialogTitle>
            <DialogSubtitle>
              {reviewing === null
                ? say('screens.adminArea.audiobookMatchDialog.howItDecides')
                : say('screens.adminArea.audiobookMatchDialog.reviewDetail')}
            </DialogSubtitle>
          </div>
        </div>
      </DialogHeader>

      <DialogContent>
        <AnimatePresence mode="popLayout" custom={direction} initial={false}>
          <motion.div
            key={reviewing === null ? 'list' : `review:${reviewing.id}`}
            custom={direction}
            variants={stepSlide(prefersReducedMotion)}
            initial="enter"
            animate="center"
            exit="exit"
            transition={revealTransition(prefersReducedMotion)}
            className="flex flex-col gap-4"
          >
            {reviewing === null ? (
              <>
                {outcomes.size === 0 ? null : (
                  <Progress
                    label={title}
                    value={tried}
                    max={list.length}
                    full
                    detail={
                      <span className="text-xs whitespace-nowrap text-muted tabular-nums">
                        {say('common.doneOfTotal', {
                          done: tried.toLocaleString(),
                          total: list.length.toLocaleString(),
                        })}
                      </span>
                    }
                  />
                )}

                {hasRun ? (
                  <ToggleGroup
                    label={title}
                    size="sm"
                    value={showing}
                    onValueChange={(next) => {
                      if (next !== '') {
                        ((id) => {
                          setShowing(
                            id === 'matched' || id === 'review' || id === 'none' ? id : 'all',
                          );
                        })(next);
                      }
                    }}
                  >
                    {[
                      {
                        id: 'all',
                        label: sayCount(
                          'screens.adminArea.mediaPanel.count.allTitles',
                          list.length,
                        ),
                      },
                      {
                        id: 'matched',
                        label: sayCount(
                          'screens.adminArea.mediaPanel.count.matched',
                          count('matched'),
                        ),
                      },
                      {
                        id: 'review',
                        label: sayCount(
                          'screens.adminArea.mediaPanel.count.needsALook',
                          count('review'),
                        ),
                      },
                      {
                        id: 'none',
                        label: sayCount(
                          'screens.adminArea.audiobookMatchDialog.count.notFound',
                          count('none'),
                        ),
                      },
                    ].map((item) => (
                      <Toggle key={item.id} value={item.id}>
                        {item.label}
                      </Toggle>
                    ))}
                  </ToggleGroup>
                ) : null}

                <div className="flex flex-col gap-1">
                  <div className="flex items-center gap-3">
                    <span className="text-sm font-medium text-text">
                      {say('screens.adminArea.cataloguePanel.audiobooks')}
                    </span>
                    <span className="text-xs text-muted tabular-nums">
                      {sayCount('common.count.selected', chosen.length)}
                    </span>
                    {untried.length === 0 ? null : (
                      <span className="ms-auto flex items-center gap-2.5">
                        <span aria-hidden className="text-sm text-muted">
                          {say('screens.adminArea.libraryPicker.selectAll')}
                        </span>
                        <Switch
                          label={say('screens.adminArea.libraryPicker.selectAll')}
                          hideLabel
                          checked={chosen.length === untried.length}
                          disabled={isRunning}
                          onCheckedChange={() => {
                            setSkipped(
                              chosen.length === untried.length
                                ? new Set(untried.map((book) => book.id))
                                : new Set(),
                            );
                          }}
                        />
                      </span>
                    )}
                  </div>

                  <SwitchList
                    label={title}
                    items={shown.map((book) => {
                      const under = lineUnder(book, outcomes.get(book.id));

                      return {
                        id: book.id,
                        name: book.title,
                        ...(under === null ? {} : { detail: under }),
                        face: book.hasCover ? (
                          <img
                            src={bookCoverUrl(book.id)}
                            alt=""
                            className="size-11 shrink-0 rounded-md object-cover shadow-sm"
                            loading="lazy"
                          />
                        ) : (
                          <IconTile of={HeadphonesIcon} colour={null} />
                        ),
                      };
                    })}
                    isOn={(id) => !skipped.has(id)}
                    isLocked={() => isRunning}
                    onToggle={(id) => {
                      setSkipped((was) => {
                        const next = new Set(was);

                        if (next.has(id)) {
                          next.delete(id);
                        } else {
                          next.add(id);
                        }

                        return next;
                      });
                    }}
                    endOf={(id) => {
                      const outcome = outcomes.get(id);
                      const book = list.find((one) => one.id === id);

                      return outcome === undefined || book === undefined ? null : outcome.kind ===
                        'looking' ? (
                        <Spinner size="sm" label={say('screens.adminArea.quickMatch.lookingNow')} />
                      ) : outcome.kind === 'matched' ? (
                        <Badge size="sm" tone="success">
                          {say('screens.importWizard.importReportView.matched')}
                        </Badge>
                      ) : (
                        <span className="flex shrink-0 items-center gap-2">
                          <Badge size="sm" tone={outcome.kind === 'review' ? 'warning' : 'quiet'}>
                            {outcome.kind === 'review'
                              ? say('screens.adminArea.quickMatch.needsALook')
                              : say('common.notFound')}
                          </Badge>
                          <Button
                            variant="secondary"
                            size="sm"
                            aria-label={say('screens.adminArea.quickMatch.fixMatchFor', {
                              name: book.title,
                            })}
                            tooltip={false}
                            disabled={isRunning}
                            onClick={() => {
                              review([book.id]);
                            }}
                          >
                            {say('screens.adminArea.audiobookMatchDialog.matchByHand')}
                          </Button>
                        </span>
                      );
                    }}
                  />
                </div>
              </>
            ) : (
              <ReviewOne
                book={reviewing}
                at={at + 1}
                of={queue.length}
                candidates={
                  reviewed?.kind === 'review' || reviewed?.kind === 'none'
                    ? reviewed.candidates
                    : []
                }
                filesSeconds={
                  reviewed?.kind === 'review' || reviewed?.kind === 'none'
                    ? reviewed.filesSeconds
                    : null
                }
                files={
                  reviewed?.kind === 'review' || reviewed?.kind === 'none' ? reviewed.files : []
                }
                onPick={(match) => {
                  if (!isPicking) {
                    pick(match);
                  }
                }}
              />
            )}
          </motion.div>
        </AnimatePresence>
      </DialogContent>

      <DialogFooter
        note={problem ?? undefined}
        {...(reviewing !== null
          ? {
              lead: (
                <Button variant="ghost" size="sm" onClick={leave}>
                  {say('screens.adminArea.audiobookMatchDialog.backToTheList')}
                </Button>
              ),
              dismiss: {
                label: say('screens.adminArea.audiobookMatchDialog.searchByHand'),
                onChoose: () => {
                  setSearching(reviewing);
                },
                disabled: isPicking,
              },
              confirm: { label: say('common.skip'), onChoose: next, disabled: isPicking },
            }
          : isRunning
            ? {
                dismiss: {
                  label: say('common.stop'),
                  onChoose: () => {
                    isStopping.current = true;
                  },
                },
              }
            : chosen.length > 0 || (untried.length > 0 && tried === 0)
              ? {
                  ...(tried > 0 ? { dismiss: { label: say('common.done'), onChoose: close } } : {}),
                  confirm: {
                    label: sayCount(
                      'screens.adminArea.audiobookMatchDialog.count.matchAudiobooks',
                      chosen.length,
                    ),
                    onChoose: () => {
                      void run();
                    },
                    disabled: chosen.length === 0,
                  },
                }
              : left.length > 0
                ? {
                    dismiss: { label: say('common.done'), onChoose: close },
                    confirm: {
                      label: say('screens.adminArea.quickMatch.reviewTheRestOneByOne'),
                      onChoose: () => {
                        review(left.map((book) => book.id));
                      },
                    },
                  }
                : { confirm: { label: say('common.done'), onChoose: close } })}
      />

      <AudiobookMatchDialog
        book={searching}
        startsIn="all"
        onClose={() => {
          setSearching(null);
        }}
        onMatched={() => {
          if (searching !== null) {
            setOutcomes((held) =>
              new Map(held).set(searching.id, { kind: 'matched', match: null }),
            );

            if (searching.id === reviewing?.id) {
              next();
            }
          }

          onMatched();
        }}
      />
    </Dialog>
  );
};

AudiobookAutoMatchDialog.displayName = 'AudiobookAutoMatchDialog';

export { AudiobookAutoMatchDialog };
