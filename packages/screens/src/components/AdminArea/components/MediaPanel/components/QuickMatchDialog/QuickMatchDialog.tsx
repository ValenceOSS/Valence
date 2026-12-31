import { useState } from "react";
import { Badge } from "@ValenceLabs/core/components/Badge/Badge";
import { Button } from "@ValenceLabs/core/components/Button/Button";
import { Dialog } from "@ValenceLabs/core/components/Dialog/Dialog";
import { DialogContent } from "@ValenceLabs/core/components/DialogContent/DialogContent";
import { DialogFooter } from "@ValenceLabs/core/components/DialogFooter/DialogFooter";
import { DialogHeader } from "@ValenceLabs/core/components/DialogHeader/DialogHeader";
import { DialogTitle } from "@ValenceLabs/core/components/DialogTitle/DialogTitle";
import { bestMatchOf } from "@ValenceClient/admin/bestMatchOf";
import { fetchTitleCandidates } from "@ValenceClient/admin/fetchTitleCandidates";
import { correctMatch } from "@ValenceClient/library/fetchLibrary";
import { MatchReview } from "@ValenceScreens/components/AdminArea/components/MediaPanel/components/QuickMatchDialog/components/MatchReview/MatchReview";
import type {
  QuickMatchDialogProps,
  QuickMatchTitle,
} from "@ValenceScreens/components/AdminArea/components/MediaPanel/components/QuickMatchDialog/QuickMatchDialog.types";
import { t } from "@ValenceI18n/t";

type Outcome = { kind: "looking" } | { kind: "matched"; to: string } | { kind: "left" };

/**
 * Matches the unmatched titles chosen to TMDB where one entry clearly fits each, one after another,
 * and leaves the rest for a person, each with Fix match beside it. Nothing is matched until it is
 * started, and it says how each went as it goes.
 *
 * @param titles - The unmatched titles, or nothing while it is closed.
 * @param onClose - Closes it.
 * @param onFixMatch - Opens Fix match for a title it left alone.
 * @param onMatched - Told it matched at least one, once it is done.
 */
const QuickMatchDialog = ({ titles, onClose, onFixMatch, onMatched }: QuickMatchDialogProps) => {
  const [outcomes, setOutcomes] = useState<ReadonlyMap<string, Outcome>>(new Map());
  const [isRunning, setIsRunning] = useState(false);
  const [reviewing, setReviewing] = useState<readonly QuickMatchTitle[] | null>(null);
  const [hasReviewMatched, setHasReviewMatched] = useState(false);
  const list = titles ?? [];
  const isDone = !isRunning && outcomes.size === list.length && list.length > 0;
  const matched = [...outcomes.values()].filter((one) => one.kind === "matched").length;
  const left = list.filter((title) => outcomes.get(title.mediaId)?.kind === "left");

  const run = async () => {
    setIsRunning(true);

    let held = new Map<string, Outcome>();
    const tell = (mediaId: string, outcome: Outcome) => {
      held = new Map(held).set(mediaId, outcome);
      setOutcomes(held);
    };

    for (const title of list) {
      tell(title.mediaId, { kind: "looking" });

      const found = await fetchTitleCandidates(title.name, title.kind, 1);
      const best =
        "problem" in found
          ? null
          : bestMatchOf({ title: title.name, year: title.year }, found.matches);
      const corrected =
        best === null ? null : await correctMatch(title.mediaId, best.entry.externalId, title.kind);

      tell(
        title.mediaId,
        best !== null && corrected !== null && !("problem" in corrected)
          ? {
              kind: "matched",
              to:
                best.entry.year === null
                  ? best.entry.title
                  : `${best.entry.title} (${best.entry.year.toString()})`,
            }
          : { kind: "left" },
      );
    }

    setIsRunning(false);

    if ([...held.values()].some((one) => one.kind === "matched")) {
      onMatched();
    }
  };

  const close = () => {
    setOutcomes(new Map());
    setReviewing(null);
    onClose();
  };

  const endReview = () => {
    setReviewing(null);

    if (hasReviewMatched) {
      setHasReviewMatched(false);
      onMatched();
    }
  };

  return (
    <Dialog
      label={t("screens.adminArea.quickMatch.count.matchTitles", { count: list.length })}
      open={titles !== null}
      onOpenChange={(open) => {
        if (!open) {
          close();
        }
      }}
      holdsOutsideClicks={isRunning || reviewing !== null}
      {...(reviewing === null ? {} : { size: "stage" as const })}
    >
      <DialogHeader compact close closeLabel={t("common.close")}>
        <DialogTitle>
          {t("screens.adminArea.quickMatch.count.matchTitles", { count: list.length })}
        </DialogTitle>
      </DialogHeader>
      <DialogContent>
        <div className="flex flex-col gap-3">
          {reviewing !== null ? (
            <MatchReview
              titles={reviewing}
              onMatched={(mediaId, to) => {
                setOutcomes((held) => new Map(held).set(mediaId, { kind: "matched", to }));
                setHasReviewMatched(true);
              }}
              onDone={endReview}
            />
          ) : (
            <>
              <p className="font-body text-sm text-muted">
                {t("screens.adminArea.quickMatch.howItDecides")}
              </p>
              <ul className="flex flex-col divide-y divide-line">
                {list.map((title) => {
                  const outcome = outcomes.get(title.mediaId);

                  return (
                    <li key={title.mediaId} className="flex flex-wrap items-center gap-3 py-2">
                      <span className="min-w-0 flex-1 truncate font-body text-sm text-text">
                        {title.year === null
                          ? title.name
                          : `${title.name} (${title.year.toString()})`}
                      </span>
                      {outcome === undefined ? (
                        <Badge size="sm">{t("common.waiting")}</Badge>
                      ) : outcome.kind === "looking" ? (
                        <Badge size="sm" tone="working">
                          {t("screens.adminArea.quickMatch.lookingNow")}
                        </Badge>
                      ) : outcome.kind === "matched" ? (
                        <Badge size="sm" tone="success">
                          {t("screens.adminArea.quickMatch.matchedToName", { name: outcome.to })}
                        </Badge>
                      ) : (
                        <span className="flex items-center gap-2">
                          <Badge size="sm" tone="warning">
                            {t("screens.adminArea.quickMatch.needsALook")}
                          </Badge>
                          <Button
                            variant="secondary"
                            size="sm"
                            aria-label={t("screens.adminArea.quickMatch.fixMatchFor", {
                              name: title.name,
                            })}
                            onClick={() => {
                              onFixMatch(title.mediaId);
                            }}
                          >
                            {t("screens.adminArea.mediaTitlePage.fixMatch")}
                          </Button>
                        </span>
                      )}
                    </li>
                  );
                })}
              </ul>
            </>
          )}
        </div>
      </DialogContent>
      <DialogFooter
        lead={
          isDone ? (
            <span className="text-sm text-muted">
              {t("screens.adminArea.quickMatch.matchedCountOfTotal", {
                matched: matched.toLocaleString(),
                total: list.length.toLocaleString(),
              })}
            </span>
          ) : null
        }
        dismiss={{ label: t("common.cancel"), onChoose: close }}
        {...(reviewing !== null
          ? {}
          : isDone
            ? left.length === 0
              ? {}
              : {
                  confirm: {
                    label: t("screens.adminArea.quickMatch.reviewTheRestOneByOne"),
                    onChoose: () => {
                      setReviewing(left);
                    },
                  },
                }
            : {
                confirm: {
                  label: t("screens.adminArea.quickMatch.count.matchTitles", {
                    count: list.length,
                  }),
                  onChoose: () => {
                    void run();
                  },
                  loading: isRunning,
                  disabled: list.length === 0,
                },
              })}
      />
    </Dialog>
  );
};

QuickMatchDialog.displayName = "QuickMatchDialog";

export { QuickMatchDialog };
