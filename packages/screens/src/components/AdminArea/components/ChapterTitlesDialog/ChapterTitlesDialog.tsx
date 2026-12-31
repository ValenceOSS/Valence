import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Button } from "@ValenceLabs/core/components/Button/Button";
import { Dialog } from "@ValenceLabs/core/components/Dialog/Dialog";
import { DialogContent } from "@ValenceLabs/core/components/DialogContent/DialogContent";
import { DialogFooter } from "@ValenceLabs/core/components/DialogFooter/DialogFooter";
import { DialogHeader } from "@ValenceLabs/core/components/DialogHeader/DialogHeader";
import { DialogSubtitle } from "@ValenceLabs/core/components/DialogSubtitle/DialogSubtitle";
import { DialogTitle } from "@ValenceLabs/core/components/DialogTitle/DialogTitle";
import { ErrorState } from "@ValenceLabs/core/components/ErrorState/ErrorState";
import { Field } from "@ValenceLabs/core/components/Field/Field";
import { Input } from "@ValenceLabs/core/components/Input/Input";
import { Spinner } from "@ValenceLabs/core/components/Spinner/Spinner";
import { Toggle } from "@ValenceLabs/core/components/Toggle/Toggle";
import { ToggleGroup } from "@ValenceLabs/core/components/ToggleGroup/ToggleGroup";
import { failed } from "@ValenceLabs/core/components/Toast/failed";
import { worked } from "@ValenceLabs/core/components/Toast/worked";
import { saveChapterTitles } from "@ValenceClient/admin/saveChapterTitles";
import { adminQueries } from "@ValenceClient/query/adminQueries";
import { bookQueries } from "@ValenceClient/query/bookQueries";
import { playbackQueries } from "@ValenceClient/query/playbackQueries";
import { tracksOf } from "@ValenceClient/books/tracksOf";
import { useTrackPreview } from "@ValenceScreens/listening/useTrackPreview";
import { CHAPTER_USES } from "@ValenceContracts/schemas/ChapterTitles";
import type {
  ChapterTitles,
  ChapterUse,
  SaveChapterTitles,
} from "@ValenceContracts/schemas/ChapterTitles";
import { t } from "@ValenceI18n/t";
import type { ChapterDraft } from "@ValenceScreens/components/AdminArea/components/ChapterTitlesDialog/ChapterDraft.types";
import type { ChapterTitlesDialogProps } from "@ValenceScreens/components/AdminArea/components/ChapterTitlesDialog/ChapterTitlesDialog.types";
import { ChapterRow } from "@ValenceScreens/components/AdminArea/components/ChapterTitlesDialog/components/ChapterRow/ChapterRow";
import { draftsOf } from "@ValenceScreens/components/AdminArea/components/ChapterTitlesDialog/draftsOf";
import { isOutOfPlace } from "@ValenceScreens/components/AdminArea/components/ChapterTitlesDialog/isOutOfPlace";
import { movedBy } from "@ValenceScreens/components/AdminArea/components/ChapterTitlesDialog/movedBy";

const USE_LABELS: Record<ChapterUse, string> = {
  automatic: t("common.automatic"),
  files: t("screens.adminArea.chapterTitles.fromTheFiles"),
  found: t("screens.adminArea.chapterTitles.foundByValence"),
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
    case "contents":
      return t("screens.adminArea.chapterTitles.foundInTheEbook");
    case "catalogue":
      return t("screens.adminArea.chapterTitles.foundOnAudible");
    case "heard":
      return t("screens.adminArea.chapterTitles.heardByWhisper");
    case "scenes":
      return t("screens.adminArea.chapterTitles.splitWhereScenesChange");
    case null:
      return t("screens.adminArea.chapterTitles.nothingFoundYet");
    default:
      return t("screens.adminArea.chapterTitles.foundSomeOtherWay");
  }
};

/**
 * Edits the chapters of one audiobook, film or episode: when each starts and what it is called, with
 * ways to add, remove and move them, and, while none are edited by hand, which set of titles it uses.
 * An audiobook's can be played from where each starts. A title left empty goes back to the one the
 * chapter had.
 *
 * @param of - The audiobook, film or episode, or nothing while the dialog is closed.
 * @param name - What it is called.
 * @param onClose - Told to close.
 */
const ChapterTitlesDialog = ({ of, name, onClose }: ChapterTitlesDialogProps) => {
  const cache = useQueryClient();
  const asked = useQuery({
    ...adminQueries.chapterTitles(of ?? { kind: "media", id: "" }),
    enabled: of !== null,
  });
  const [drafted, setDrafted] = useState<ChapterDraft[] | null>(null);
  const [addedKey, setAddedKey] = useState<string | null>(null);
  const [moveBy, setMoveBy] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const held = asked.data;
  const heading = t("screens.adminArea.chapterTitles.editTitles");
  const bookId = of?.kind === "books" ? of.id : "";
  const book = useQuery({ ...bookQueries.one(bookId), enabled: bookId !== "" });
  const tracks = tracksOf(book.data?.chapters ?? []);
  const preview = useTrackPreview(bookId, tracks);
  const rows = drafted ?? draftsOf(held?.chapters ?? []);
  const lastsSeconds = held?.lastsSeconds ?? 0;
  const areInPlace = rows.every((_row, at) => !isOutOfPlace(rows, at, lastsSeconds));
  const seconds = moveBy.trim() === "" ? 0 : Number(moveBy);

  const forgetDrafts = () => {
    setDrafted(null);
    setAddedKey(null);
    setMoveBy("");
    preview.stop();
  };

  const close = () => {
    if (isSaving) {
      return;
    }

    forgetDrafts();
    onClose();
  };

  const addAt = (at: number) => {
    const key = crypto.randomUUID();
    const added: ChapterDraft =
      at === 0
        ? { key, title: "", clock: "0:00", startSeconds: 0 }
        : { key, title: "", clock: "", startSeconds: null };

    setDrafted([...rows.slice(0, at), added, ...rows.slice(at)]);
    setAddedKey(key);
  };

  const removeAt = (at: number) => {
    setDrafted(
      rows
        .filter((_row, one) => one !== at)
        .map((row, one) => (one === 0 ? { ...row, clock: "0:00", startSeconds: 0 } : row)),
    );
    preview.stop();
  };

  const save = async (change: SaveChapterTitles): Promise<ChapterTitles | null> => {
    if (of === null) {
      return null;
    }

    setIsSaving(true);

    try {
      const answer = await saveChapterTitles(of, change);

      cache.setQueryData(adminQueries.chapterTitles(of).queryKey, answer);
      forgetDrafts();
      void cache.invalidateQueries({
        queryKey: of.kind === "books" ? bookQueries.key : playbackQueries.chapters(of.id).queryKey,
      });
      worked(t("screens.adminArea.chapterTitles.chapterTitlesSaved"));

      return answer;
    } catch (error) {
      failed(
        error instanceof Error
          ? error.message
          : t("client.admin.saveChapterTitles.theChapterTitlesCouldNotBeSaved"),
      );

      void cache.invalidateQueries({ queryKey: adminQueries.chapterTitles(of).queryKey });

      return null;
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Dialog
      label={heading}
      open={of !== null}
      onOpenChange={(open) => {
        if (!open) {
          close();
        }
      }}
    >
      <DialogHeader compact close closeLabel={t("common.close")}>
        <DialogTitle>{heading}</DialogTitle>
        <DialogSubtitle>{name}</DialogSubtitle>
      </DialogHeader>

      <DialogContent>
        {asked.isError ? (
          <ErrorState
            size="compact"
            title={t("screens.adminArea.chapterTitles.theChapterTitlesCouldNotBeRead")}
            tryAgainLabel={t("common.tryAgain")}
            tryingAgain={asked.isFetching}
            onTryAgain={() => {
              void asked.refetch();
            }}
          />
        ) : held === undefined ? (
          <Spinner
            center="area"
            size="sm"
            label={t("screens.adminArea.chapterTitles.readingTheChapterTitles")}
          />
        ) : (
          <div className="flex flex-col gap-4">
            {held.isEdited ? (
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-sm text-muted">
                  {t("screens.adminArea.chapterTitles.someWereTypedByHand")}
                </p>
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={isSaving}
                  onClick={() => {
                    void save({ use: held.use, chapters: null });
                  }}
                >
                  {t("screens.adminArea.chapterTitles.forgetTypedTitles")}
                </Button>
              </div>
            ) : (
              <div className="flex flex-col gap-2">
                <ToggleGroup
                  label={t("screens.adminArea.chapterTitles.titlesToUse")}
                  size="sm"
                  value={held.use}
                  disabled={isSaving || drafted !== null}
                  onValueChange={(id) => {
                    const use = CHAPTER_USES.find((one) => one === id);

                    if (use !== undefined && use !== held.use) {
                      void save({ use, chapters: null });
                    }
                  }}
                >
                  {USES.map((one) => (
                    <Toggle key={one.id} value={one.id}>
                      {one.label}
                    </Toggle>
                  ))}
                </ToggleGroup>
                <p className="text-xs text-muted">
                  {held.use === "found" && held.foundBy === null
                    ? t("screens.adminArea.chapterTitles.lookingForTitles")
                    : wordsForFound(held.foundBy)}
                </p>
              </div>
            )}

            {rows.length === 0 ? (
              <p className="text-sm text-muted">
                {t("screens.adminArea.chapterTitles.noChapters")}
              </p>
            ) : (
              <>
                {rows.length < 2 ? null : (
                  <div className="flex items-end gap-2">
                    <Field
                      label={t("screens.adminArea.chapterTitles.moveEveryChapterBy")}
                      className="w-56"
                    >
                      <Input
                        size="sm"
                        inputMode="text"
                        placeholder="0"
                        unit={t("screens.adminArea.chapterTitles.seconds")}
                        disabled={isSaving}
                        value={moveBy}
                        onValueChange={setMoveBy}
                      />
                    </Field>
                    <Button
                      variant="secondary"
                      size="sm"
                      disabled={isSaving || !Number.isFinite(seconds) || seconds === 0}
                      onClick={() => {
                        setDrafted(movedBy(rows, seconds));
                        setMoveBy("");
                        preview.stop();
                      }}
                    >
                      {t("common.move")}
                    </Button>
                  </div>
                )}
                <ol className="flex flex-col gap-2">
                  {rows.map((row, at) => {
                    const { startSeconds } = row;

                    return (
                      <ChapterRow
                        key={row.key}
                        chapter={row}
                        number={at + 1}
                        isWrong={isOutOfPlace(rows, at, lastsSeconds)}
                        isNew={row.key === addedKey}
                        isPlaying={preview.playing === row.key}
                        isDisabled={isSaving}
                        onChange={(change) => {
                          setDrafted(
                            rows.map((one) => (one.key === row.key ? { ...one, ...change } : one)),
                          );
                        }}
                        onPlay={
                          tracks.length === 0
                            ? null
                            : () => {
                                if (preview.playing === row.key) {
                                  preview.stop();
                                } else if (startSeconds !== null) {
                                  preview.play(row.key, startSeconds);
                                }
                              }
                        }
                        onAddAfter={() => {
                          addAt(at + 1);
                        }}
                        onRemove={
                          rows.length < 2
                            ? null
                            : () => {
                                removeAt(at);
                              }
                        }
                      />
                    );
                  })}
                </ol>
              </>
            )}

            <Button
              variant="secondary"
              size="sm"
              className="self-start"
              disabled={isSaving}
              onClick={() => {
                addAt(rows.length);
              }}
            >
              {t("screens.adminArea.chapterTitles.addAChapter")}
            </Button>
          </div>
        )}
      </DialogContent>

      <DialogFooter
        dismiss={{ label: t("common.cancel"), onChoose: close, disabled: isSaving }}
        confirm={{
          label: t("common.save"),
          loading: isSaving,
          disabled: drafted === null || !areInPlace,
          onChoose: () => {
            if (held === undefined || drafted === null) {
              return;
            }

            void save({
              use: held.use,
              chapters: drafted.map((row) => ({
                title: row.title,
                startSeconds: row.startSeconds ?? 0,
              })),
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

ChapterTitlesDialog.displayName = "ChapterTitlesDialog";

export { ChapterTitlesDialog };
