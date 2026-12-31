import { titleFolderOf } from "@ValenceCore/functions/titleFolderOf";
import { folderOf } from "@ValenceCore/functions/folderOf";
import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowUTurnLeft as ArrowUTurnLeftIcon,
  Search as SearchIcon,
} from "@keyline-icons/react/fill";
import { ChevronLeft as ChevronLeftIcon } from "@keyline-icons/react";
import { fetchTitleCandidates } from "@ValenceClient/admin/fetchTitleCandidates";
import { scoreOfMatch } from "@ValenceClient/admin/scoreOfMatch";
import { correctMatch, forgetCorrection } from "@ValenceClient/library/fetchLibrary";
import { adminQueries } from "@ValenceClient/query/adminQueries";
import { isSameTitleValue } from "@ValenceCore/functions/isSameTitleValue";
import { Button } from "@ValenceLabs/core/components/Button/Button";
import { ErrorState } from "@ValenceLabs/core/components/ErrorState/ErrorState";
import { Dialog } from "@ValenceLabs/core/components/Dialog/Dialog";
import { DialogContent } from "@ValenceLabs/core/components/DialogContent/DialogContent";
import { DialogFooter } from "@ValenceLabs/core/components/DialogFooter/DialogFooter";
import { DialogHeader } from "@ValenceLabs/core/components/DialogHeader/DialogHeader";
import { DialogSubtitle } from "@ValenceLabs/core/components/DialogSubtitle/DialogSubtitle";
import { DialogTitle } from "@ValenceLabs/core/components/DialogTitle/DialogTitle";
import { Input } from "@ValenceLabs/core/components/Input/Input";
import { Select } from "@ValenceLabs/core/components/Select/Select";
import { SelectItem } from "@ValenceLabs/core/components/SelectItem/SelectItem";
import { Spinner } from "@ValenceLabs/core/components/Spinner/Spinner";
import { failed } from "@ValenceLabs/core/components/Toast/failed";
import { worked } from "@ValenceLabs/core/components/Toast/worked";
import { CatalogueMatchList } from "@ValenceScreens/components/AdminArea/components/CatalogueMatchList/CatalogueMatchList";
import { MatchCompare } from "@ValenceScreens/components/AdminArea/components/FixMatchDialog/components/MatchCompare/MatchCompare";
import type { CatalogueMatch } from "@ValenceClient/admin/fetchAdmin";
import type { TitleField } from "@ValenceContracts/schemas/TitleEdit";
import type { TitleCandidates } from "@ValenceContracts/schemas/TitleList";
import type { FixMatchDialogProps } from "@ValenceScreens/components/AdminArea/components/FixMatchDialog/FixMatchDialog.types";
import { t } from "@ValenceI18n/t";

const YEAR = /\b(?:19|20)\d{2}\b/gu;

/**
 * Where the title being matched is on the disk, to name in the dialog: a film's one file, or the
 * folder holding a film's versions or a programme's episodes.
 *
 * @param paths - Its files.
 * @param isShow - Whether it is a programme.
 * @returns The file or folder, or nothing before its files are read.
 */
const placeOfFiles = (paths: readonly string[], isShow: boolean): string | null => {
  const [only] = paths;

  return only === undefined
    ? null
    : isShow
      ? titleFolderOf(paths)
      : paths.length === 1
        ? only
        : folderOf(only);
};

/**
 * Fixes what a film or a programme is matched to, in two steps: find the right catalogue entry,
 * searched for under the title's name as soon as it opens, then compare the title with it field by
 * field and tick what to take from it. Fields left unticked keep what they say now, and so do edits
 * to fields the catalogue does not fill.
 *
 * @param media - A file of the title, or nothing while it is closed.
 * @param isInShows - Whether it sits in a library of shows, so is a programme however it is matched.
 * @param onClose - Closes it.
 * @param onCorrected - Told once the match is fixed, with the job reading the title again.
 */
const FixMatchDialog = ({
  media,
  isInShows = false,
  onClose,
  onCorrected,
}: FixMatchDialogProps) => {
  const isShow = isInShows || (media?.seriesTitle !== null && media?.seriesTitle !== undefined);
  const name = media === null ? "" : (media.seriesTitle ?? media.title);
  const mediaId = media?.id ?? null;
  const files = useQuery(adminQueries.titleFiles(mediaId));
  const where = placeOfFiles(Object.values(files.data?.paths ?? {}), isShow);
  const [kind, setKind] = useState<"tv" | "movie">(isShow ? "tv" : "movie");
  const [query, setQuery] = useState("");
  const [found, setFound] = useState<
    (TitleCandidates & { query: string; page: number }) | { problem: string } | null
  >(null);
  const [isSearching, setIsSearching] = useState(false);
  const [isShowingMore, setIsShowingMore] = useState(false);
  const [chosen, setChosen] = useState<CatalogueMatch | null>(null);
  const [taken, setTaken] = useState<ReadonlySet<TitleField>>(new Set());
  const [isApplying, setIsApplying] = useState(false);
  const [isForgetting, setIsForgetting] = useState(false);
  const preview = useQuery({
    ...adminQueries.matchPreview(media?.id ?? "", chosen?.externalId ?? "", chosen?.kind ?? kind),
    enabled: media !== null && chosen !== null,
  });

  /**
   * Asks the catalogue what it holds under a name or a pasted id, from its first page.
   *
   * @param asked - The name or id.
   * @param as - Whether to look for films or programmes.
   */
  const look = async (asked: string, as: "tv" | "movie") => {
    setIsSearching(true);

    const answer = await fetchTitleCandidates(asked, as);

    setFound("problem" in answer ? answer : { ...answer, query: asked, page: 1 });
    setIsSearching(false);
  };

  /**
   * Lists the next page of what the last search found.
   */
  const lookFurther = async () => {
    if (found === null || "problem" in found) {
      return;
    }

    setIsShowingMore(true);

    const answer = await fetchTitleCandidates(found.query, kind, found.page + 1);

    setIsShowingMore(false);

    if ("problem" in answer) {
      failed(answer.problem);

      return;
    }

    setFound({
      ...answer,
      matches: [...found.matches, ...answer.matches],
      query: found.query,
      page: found.page + 1,
    });
  };

  const withoutYear = query.replace(YEAR, " ").replace(/\s+/gu, " ").trim();

  useEffect(() => {
    if (mediaId === null) {
      return;
    }

    const as = isShow ? "tv" : "movie";

    setKind(as);
    setQuery(name);
    setChosen(null);
    setFound(null);

    if (name.trim() !== "") {
      void look(name, as);
    }
  }, [mediaId, name, isShow]);

  useEffect(() => {
    if (preview.data === undefined) {
      return;
    }

    setTaken(
      new Set(
        preview.data.rows
          .filter(
            (row) =>
              !isSameTitleValue(row.current.value, row.next) &&
              row.current.source !== "edited" &&
              row.current.source !== "locked",
          )
          .map((row) => row.field),
      ),
    );
  }, [preview.data]);

  const apply = async () => {
    if (media === null || chosen === null || preview.data === undefined) {
      return;
    }

    setIsApplying(true);

    const keep = preview.data.rows
      .filter((row) => !taken.has(row.field) && !isSameTitleValue(row.current.value, row.next))
      .map((row) => row.field);
    const outcome = await correctMatch(media.id, chosen.externalId, chosen.kind, keep);

    setIsApplying(false);

    if ("problem" in outcome) {
      failed(outcome.problem);

      return;
    }

    worked(t("common.correctedTheMatch"));
    onCorrected(outcome.jobId);
    onClose();
  };

  const forget = async () => {
    if (media === null) {
      return;
    }

    setIsForgetting(true);

    const outcome = await forgetCorrection(media.id);

    setIsForgetting(false);

    if (outcome === null) {
      failed(t("common.thatCouldNotBePutBack"));

      return;
    }

    worked(t("screens.adminArea.correctionPicker.itWillSayWhatItsFiles"));
    onCorrected(outcome.jobId);
    onClose();
  };

  const isComparing = chosen !== null;

  return (
    <Dialog
      label={t("screens.adminArea.mediaTitlePage.fixMatch")}
      open={media !== null}
      onOpenChange={(open) => {
        if (!open) {
          onClose();
        }
      }}
      size="stage"
      holdsOutsideClicks={chosen !== null}
    >
      <DialogHeader compact close closeLabel={t("common.close")}>
        <DialogTitle>{t("screens.adminArea.mediaTitlePage.fixMatch")}</DialogTitle>
        <DialogSubtitle>
          <span className="flex min-w-0 flex-col gap-0.5">
            <span>
              {[
                isComparing ? `${name} → ${chosen.title}` : name,
                isComparing
                  ? t("screens.adminArea.fixMatchDialog.stepCompare")
                  : t("screens.adminArea.fixMatchDialog.stepFind"),
              ].join(" · ")}
            </span>
            {where === null ? null : (
              <span className="truncate font-mono text-[0.6875rem] text-muted" title={where}>
                {where}
              </span>
            )}
          </span>
        </DialogSubtitle>
      </DialogHeader>

      <DialogContent>
        <div className="flex flex-col gap-5">
          {isComparing ? (
            preview.isPending ? (
              <Spinner center="area" size="sm" label={t("common.askingTheCatalogue")} />
            ) : preview.isError ? (
              <ErrorState
                size="compact"
                title={t("error.common.theCatalogueDoesNotKnowThat")}
                detail={preview.error.message}
                onTryAgain={() => {
                  void preview.refetch();
                }}
                tryingAgain={preview.isFetching}
                tryAgainLabel={t("common.tryAgain")}
              />
            ) : media === null ? null : (
              <MatchCompare
                mediaId={media.id}
                preview={preview.data}
                taken={taken}
                onTake={(field, isTaken) => {
                  setTaken((before) => {
                    const next = new Set(before);

                    if (isTaken) {
                      next.add(field);
                    } else {
                      next.delete(field);
                    }

                    return next;
                  });
                }}
              />
            )
          ) : (
            <>
              <form
                onSubmit={(event) => {
                  event.preventDefault();

                  if (query.trim() !== "") {
                    void look(query, kind);
                  }
                }}
              >
                <div className="flex flex-wrap items-center gap-2">
                  <Input
                    icon={SearchIcon}
                    type="search"
                    aria-label={
                      kind === "tv"
                        ? t("screens.adminArea.matchPicker.searchForASeries")
                        : t("screens.adminArea.matchPicker.searchForAFilm")
                    }
                    placeholder={
                      kind === "tv"
                        ? t("screens.adminArea.matchPicker.searchForASeries")
                        : t("screens.adminArea.matchPicker.searchForAFilm")
                    }
                    value={query}
                    onValueChange={setQuery}
                    autoFocus
                    className="min-w-56 flex-1"
                  />
                  <Select
                    aria-label={t("common.kind")}
                    value={kind}
                    onValueChange={(value) => {
                      if (value !== null) {
                        const as = value === "tv" ? "tv" : "movie";

                        setKind(as);

                        if (query.trim() !== "") {
                          void look(query, as);
                        }
                      }
                    }}
                  >
                    <SelectItem value="movie">{t("common.film")}</SelectItem>
                    <SelectItem value="tv">{t("common.show")}</SelectItem>
                  </Select>
                  <Button
                    type="submit"
                    variant="secondary"
                    disabled={query.trim() === ""}
                    loading={isSearching}
                    icon={SearchIcon}
                  >
                    {t("common.search")}
                  </Button>
                </div>
              </form>

              {isSearching ? (
                <Spinner size="sm" label={t("common.askingTheCatalogue")} />
              ) : found === null ? null : "problem" in found ? (
                <p role="alert" className="font-body text-sm text-muted">
                  {found.problem}
                </p>
              ) : found.matches.length === 0 ? (
                <div className="flex flex-wrap items-center gap-3">
                  <p className="font-body text-sm text-muted">
                    {t("screens.adminArea.fixMatchDialog.nothingCameBackForQuery", {
                      query: found.query,
                    })}
                  </p>
                  {withoutYear === query.trim() || withoutYear === "" ? null : (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        setQuery(withoutYear);
                        void look(withoutYear, kind);
                      }}
                    >
                      {t("screens.adminArea.fixMatchDialog.tryWithoutTheYear")}
                    </Button>
                  )}
                </div>
              ) : (
                <div className="flex flex-col gap-3">
                  <CatalogueMatchList
                    matches={found.matches}
                    onChoose={setChosen}
                    scoreOf={(match) =>
                      scoreOfMatch(
                        { title: name, year: isShow ? null : (media?.year ?? null) },
                        match,
                      )
                    }
                  />
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-xs tabular-nums text-muted">
                      {t("screens.observabilityPage.logExplorer.showingShownOfTotal", {
                        shown: found.matches.length.toLocaleString(),
                        total: Math.max(found.total, found.matches.length).toLocaleString(),
                      })}
                    </span>
                    {found.hasMore ? (
                      <Button
                        variant="secondary"
                        size="sm"
                        loading={isShowingMore}
                        onClick={() => {
                          void lookFurther();
                        }}
                      >
                        {t("common.showMore")}
                      </Button>
                    ) : null}
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </DialogContent>

      <DialogFooter
        lead={
          isComparing ? (
            <Button
              variant="ghost"
              size="sm"
              icon={ChevronLeftIcon}
              onClick={() => {
                setChosen(null);
              }}
            >
              {t("common.back")}
            </Button>
          ) : (
            <Button
              variant="ghost"
              size="sm"
              loading={isForgetting}
              icon={ArrowUTurnLeftIcon}
              onClick={() => {
                void forget();
              }}
            >
              {t("screens.adminArea.matchPicker.forgetTheCorrection")}
            </Button>
          )
        }
        dismiss={{ onChoose: onClose, label: t("common.cancel") }}
        confirm={
          isComparing
            ? {
                label: t("screens.adminArea.fixMatchDialog.apply"),
                onChoose: () => {
                  void apply();
                },
                loading: isApplying,
                disabled: preview.data === undefined,
              }
            : undefined
        }
      />
    </Dialog>
  );
};

FixMatchDialog.displayName = "FixMatchDialog";

export { FixMatchDialog };
