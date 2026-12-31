import { useEffect, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { AnimatePresence, motion, useReducedMotionConfig } from "motion/react";
import {
  BookOpen as BookOpenIcon,
  Headphones as HeadphonesIcon,
  Layers as LayersIcon,
  Search as SearchIcon,
} from "@keyline-icons/react/fill";
import { AnimatedHeight } from "@ValenceLabs/core/components/AnimatedHeight/AnimatedHeight";
import { stepSlide } from "@ValenceLabs/core/animations/stepSlide";
import { revealTransition } from "@ValenceLabs/core/animations/revealTransition";
import { Button } from "@ValenceLabs/core/components/Button/Button";
import { Dialog } from "@ValenceLabs/core/components/Dialog/Dialog";
import { DialogContent } from "@ValenceLabs/core/components/DialogContent/DialogContent";
import { DialogFooter } from "@ValenceLabs/core/components/DialogFooter/DialogFooter";
import { DialogHeader } from "@ValenceLabs/core/components/DialogHeader/DialogHeader";
import { DialogSubtitle } from "@ValenceLabs/core/components/DialogSubtitle/DialogSubtitle";
import { DialogTitle } from "@ValenceLabs/core/components/DialogTitle/DialogTitle";
import { Form } from "@ValenceLabs/core/components/Form/Form";
import { Spinner } from "@ValenceLabs/core/components/Spinner/Spinner";
import { Field } from "@ValenceLabs/core/components/Field/Field";
import { Input } from "@ValenceLabs/core/components/Input/Input";
import {
  applyAudiobookMatch,
  previewAudiobookMatch,
  searchAudiobookMatches,
} from "@ValenceClient/admin/fetchAudiobookMatching";
import { forgetBookCorrection } from "@ValenceClient/admin/fetchCorrections";
import { adminQueries } from "@ValenceClient/query/adminQueries";
import { ChoiceRow } from "@ValenceScreens/components/ChoiceRow/ChoiceRow";
import { IconTile } from "@ValenceScreens/components/IconTile/IconTile";
import { RecordingCompare } from "@ValenceScreens/components/AdminArea/components/AudiobookMatchDialog/components/RecordingCompare/RecordingCompare";
import { RecordingList } from "@ValenceScreens/components/AdminArea/components/AudiobookMatchDialog/components/RecordingList/RecordingList";
import type { IconGlyph } from "@ValenceLabs/core/components/Icon/Icon.types";
import type {
  AudiobookField,
  AudiobookMatch,
  AudiobookMatchList,
  AudiobookMatchPreview,
  AudiobookSource,
} from "@ValenceContracts/schemas/AudiobookMatch";
import type { AudiobookMatchDialogProps } from "@ValenceScreens/components/AdminArea/components/AudiobookMatchDialog/AudiobookMatchDialog.types";
import { t } from "@ValenceI18n/t";

type Where = AudiobookSource | "all";

const PLACES: readonly {
  id: Where;
  label: () => string;
  about: () => string;
  icon: IconGlyph;
}[] = [
  {
    id: "all",
    label: () => t("screens.adminArea.audiobookMatchDialog.allSources"),
    about: () => t("screens.adminArea.audiobookMatchDialog.allSourcesAbout"),
    icon: LayersIcon,
  },
  {
    id: "audible",
    label: () => t("screens.adminArea.audiobookMatchDialog.audible"),
    about: () => t("screens.adminArea.audiobookMatchDialog.audibleAbout"),
    icon: HeadphonesIcon,
  },
  {
    id: "hardcover",
    label: () => t("screens.adminArea.onlineServicesCard.hardcover"),
    about: () => t("screens.adminArea.audiobookMatchDialog.hardcoverAbout"),
    icon: BookOpenIcon,
  },
];

/**
 * The fields a comparison takes unless somebody says otherwise: each the recording would change.
 *
 * @param preview - The comparison.
 * @returns The fields.
 */
const takenAtFirst = (preview: AudiobookMatchPreview): Set<AudiobookField> =>
  new Set(
    preview.rows
      .filter((row) => row.next !== null && row.next !== row.current)
      .map((row) => row.field),
  );

/**
 * Matches an audiobook to the recording it is, in three steps, as the admin area's other dialogs
 * start: where to look — every catalogue set up, Audible, or Hardcover where a key for it is set —
 * then the recordings found there, searched for as soon as it is chosen under the book's own title
 * and author, or the Audible id its folder names, and again by whatever is typed in the one search
 * field — any of title, author and narrator, or an ASIN or a link pasted on its own — then the book beside the one chosen, field by field, taking what is ticked, with the
 * cover chosen and, where the recording lasts as long as the files, its chapter names. A book matched
 * to a recording can be unmatched from the first step, going back to what its files say.
 *
 * @param book - The audiobook, or nothing while it is closed.
 * @param onClose - Closes it.
 * @param onMatched - Told once it is matched or unmatched.
 * @param startsIn - Where to look, where that is already chosen, so it opens on the recordings found
 *   there rather than asking.
 */
const AudiobookMatchDialog = ({
  book,
  onClose,
  onMatched,
  startsIn,
}: AudiobookMatchDialogProps) => {
  const prefersReducedMotion = useReducedMotionConfig();
  const overview = useQuery({ ...adminQueries.overview(), enabled: book !== null });
  const hasHardcover = overview.data?.settings.hasHardcoverKey ?? false;
  const [shownFor, setShownFor] = useState<string | null>(null);
  const [where, setWhere] = useState<Where | null>(null);
  const [words, setWords] = useState("");
  const [found, setFound] = useState<AudiobookMatchList | null>(null);
  const [isSearching, setIsSearching] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const [preview, setPreview] = useState<AudiobookMatchPreview | null>(null);
  const [taken, setTaken] = useState<ReadonlySet<AudiobookField>>(new Set());
  const [coverFrom, setCoverFrom] = useState<{ source: AudiobookSource; id: string } | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [direction, setDirection] = useState(1);
  const searches = useRef(0);

  if (book !== null && shownFor !== book.id) {
    setShownFor(book.id);
    setWhere(startsIn ?? null);
    setWords([book.title, book.authors?.[0] ?? ""].join(" ").trim());
    setFound(null);
    setPreview(null);
    setProblem(null);
  }

  const search = (from: Where, ask: Parameters<typeof searchAudiobookMatches>[1]) => {
    if (book === null) {
      return;
    }

    searches.current += 1;

    const asked = searches.current;

    setIsSearching(true);
    setProblem(null);
    void searchAudiobookMatches(book.id, {
      ...ask,
      ...(from === "all" ? {} : { source: from }),
    }).then((answer) => {
      if (searches.current !== asked) {
        return;
      }

      setIsSearching(false);

      if (answer.kind === "answered") {
        setFound(answer.value);
      } else {
        setFound(null);
        setProblem(answer.refusal?.message ?? t("common.thatCouldNotBeSaved"));
      }
    });
  };

  useEffect(() => {
    if (book !== null && startsIn !== undefined) {
      search(startsIn, {});
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- searched once as it opens on a book where to look is already chosen; typing searches again from the form
  }, [book?.id, startsIn]);

  const close = () => {
    searches.current += 1;
    setIsSearching(false);
    setShownFor(null);
    onClose();
  };

  const lookIn = (chosen: Where) => {
    setWhere(chosen);
    setFound(null);
    setDirection(1);
    search(chosen, {});
  };

  const choose = (match: AudiobookMatch) => {
    if (book === null) {
      return;
    }

    setProblem(null);
    void previewAudiobookMatch(book.id, match.source, match.id).then((answer) => {
      if (answer.kind === "refused") {
        setProblem(answer.refusal?.message ?? t("common.thatCouldNotBeSaved"));

        return;
      }

      const first = takenAtFirst(answer.value);

      setPreview(answer.value);
      setTaken(first);
      setCoverFrom(first.has("cover") ? { source: match.source, id: match.id } : null);
      setDirection(1);
    });
  };

  const back = () => {
    setDirection(-1);
    setProblem(null);

    if (preview === null) {
      setWhere(null);
    } else {
      setPreview(null);
    }
  };

  const apply = () => {
    if (book === null || preview === null) {
      return;
    }

    setIsSaving(true);
    void applyAudiobookMatch(book.id, {
      source: preview.match.source,
      id: preview.match.id,
      fields: [...taken],
      ...(coverFrom === null ? {} : { coverFrom }),
    }).then((refused) => {
      setIsSaving(false);

      if (refused === null) {
        onMatched();
        close();
      } else {
        setProblem(refused);
      }
    });
  };

  const unmatch = () => {
    if (book === null) {
      return;
    }

    setIsSaving(true);
    void forgetBookCorrection(book.id).then((refused) => {
      setIsSaving(false);

      if (refused === null) {
        onMatched();
        close();
      } else {
        setProblem(refused);
      }
    });
  };

  const isMatched = book?.match?.state === "matched";
  const place = PLACES.find((one) => one.id === where);
  const step = where === null ? "where" : preview === null ? "search" : "compare";
  const covers = (found?.matches ?? []).flatMap((match) =>
    match.coverUrl === null
      ? []
      : [
          {
            source: match.source,
            id: match.id,
            title: match.title,
            narrators: match.narrators,
            coverUrl: match.coverUrl,
          },
        ],
  );

  return (
    <Dialog
      label={book?.title ?? ""}
      open={book !== null}
      onOpenChange={(open) => {
        if (!open) {
          close();
        }
      }}
      holdsOutsideClicks={isSaving}
      {...(step === "compare" ? { size: "stage" as const } : {})}
    >
      <DialogHeader close closeLabel={t("common.close")}>
        <DialogTitle>{book?.title ?? ""}</DialogTitle>
        <DialogSubtitle>
          {step === "search" && place !== undefined
            ? place.id === "all"
              ? t("screens.adminArea.audiobookMatchDialog.searchingEverySource")
              : t("screens.requestDetailDialog.requestHistoryTab.searchingName", {
                  name: place.label(),
                })
            : t("screens.adminArea.audiobookMatchDialog.chooseTheRecording")}
        </DialogSubtitle>
      </DialogHeader>

      <Form
        aria-label={book?.title ?? ""}
        onSubmit={(event) => {
          event.preventDefault();

          if (step === "search" && where !== null) {
            search(where, { keywords: words });
          } else if (step === "compare") {
            apply();
          }
        }}
        noValidate
        className="flex min-h-0 max-w-none flex-1 flex-col"
      >
        <DialogContent>
          <AnimatedHeight>
            <AnimatePresence mode="popLayout" custom={direction} initial={false}>
              <motion.div
                key={step}
                custom={direction}
                variants={stepSlide(prefersReducedMotion)}
                initial="enter"
                animate="center"
                exit="exit"
                transition={revealTransition(prefersReducedMotion)}
                className="flex flex-col gap-4"
              >
                {step === "where" ? (
                  <div
                    role="group"
                    aria-label={t("screens.adminArea.audiobookMatchDialog.whereToLook")}
                    className="flex flex-col gap-1"
                  >
                    {PLACES.map((one) => (
                      <ChoiceRow
                        key={one.id}
                        label={one.label()}
                        about={
                          one.id === "hardcover" && !hasHardcover
                            ? t("screens.adminArea.audiobookMatchDialog.hardcoverNeedsAKey")
                            : one.about()
                        }
                        lead={<IconTile of={one.icon} colour={null} />}
                        isDisabled={one.id === "hardcover" && !hasHardcover}
                        onChoose={() => {
                          lookIn(one.id);
                        }}
                      />
                    ))}
                  </div>
                ) : step === "search" ? (
                  <>
                    <div className="flex items-center gap-2">
                      <Field label={t("common.search")} hideLabel className="min-w-0 flex-1">
                        <Input
                          type="search"
                          placeholder={t("screens.adminArea.audiobookMatchDialog.searchWords")}
                          icon={SearchIcon}
                          value={words}
                          onValueChange={setWords}
                        />
                      </Field>
                      <Button type="submit" variant="secondary" loading={isSearching}>
                        {t("common.search")}
                      </Button>
                    </div>

                    {isSearching && found === null ? (
                      <Spinner center="area" size="sm" label={t("common.search")} />
                    ) : found !== null && found.matches.length === 0 ? (
                      <div className="flex flex-col gap-2">
                        <RecordingList
                          matches={[]}
                          filesSeconds={found.filesSeconds}
                          files={found.files}
                          onChoose={choose}
                        />
                        <p className="text-sm text-muted">
                          {t("screens.adminArea.audiobookMatchDialog.noRecordings")}
                        </p>
                      </div>
                    ) : found === null ? null : (
                      <RecordingList
                        matches={found.matches}
                        filesSeconds={found.filesSeconds}
                        files={found.files}
                        onChoose={choose}
                      />
                    )}
                  </>
                ) : book === null || preview === null ? null : (
                  <RecordingCompare
                    bookId={book.id}
                    preview={preview}
                    covers={covers}
                    taken={taken}
                    onTake={(field, isTaken) => {
                      setTaken((was) => {
                        const next = new Set(was);

                        if (isTaken) {
                          next.add(field);
                        } else {
                          next.delete(field);
                        }

                        return next;
                      });
                    }}
                    coverFrom={coverFrom}
                    onCover={setCoverFrom}
                  />
                )}
              </motion.div>
            </AnimatePresence>
          </AnimatedHeight>
        </DialogContent>

        <DialogFooter
          note={problem ?? undefined}
          {...(step === "where"
            ? isMatched
              ? {
                  dismiss: {
                    label: t("screens.adminArea.correctionPicker.useWhatTheFilesSay"),
                    onChoose: unmatch,
                    disabled: isSaving,
                  },
                }
              : {}
            : step === "search"
              ? { dismiss: { label: t("common.back"), onChoose: back } }
              : {
                  dismiss: { label: t("common.back"), onChoose: back, disabled: isSaving },
                  confirm: {
                    label: t("screens.adminArea.fixMatchDialog.apply"),
                    submit: true,
                    loading: isSaving,
                    disabled: taken.size === 0,
                  },
                })}
        />
      </Form>
    </Dialog>
  );
};

AudiobookMatchDialog.displayName = "AudiobookMatchDialog";

export { AudiobookMatchDialog };
