import { useState } from "react";
import { failed } from "@ValenceLabs/core/components/Toast/failed";
import { worked } from "@ValenceLabs/core/components/Toast/worked";
import { Badge } from "@ValenceLabs/core/components/Badge/Badge";
import { Button } from "@ValenceLabs/core/components/Button/Button";
import { Dialog } from "@ValenceLabs/core/components/Dialog/Dialog";
import { DialogContent } from "@ValenceLabs/core/components/DialogContent/DialogContent";
import { DialogFooter } from "@ValenceLabs/core/components/DialogFooter/DialogFooter";
import { DialogHeader } from "@ValenceLabs/core/components/DialogHeader/DialogHeader";
import { DialogTitle } from "@ValenceLabs/core/components/DialogTitle/DialogTitle";
import { correctMatch } from "@ValenceClient/library/fetchLibrary";
import type { MergeTitlesDialogProps } from "@ValenceScreens/components/AdminArea/components/MediaPanel/components/MergeTitlesDialog/MergeTitlesDialog.types";
import { t } from "@ValenceI18n/t";

/**
 * Merges films chosen that are really one film, such as two cuts matched to different entries:
 * one is chosen as the film they all are, and every other is matched to it, so each becomes one of
 * its versions.
 *
 * @param films - The films chosen, or nothing while it is closed.
 * @param onClose - Closes it.
 * @param onMerged - Told the films were merged.
 */
const MergeTitlesDialog = ({ films, onClose, onMerged }: MergeTitlesDialogProps) => {
  const list = films ?? [];
  const [chosen, setChosen] = useState<string | null>(
    list.find((film) => film.externalId !== null)?.mediaId ?? null,
  );
  const [isBusy, setIsBusy] = useState(false);
  const target = list.find((film) => film.mediaId === chosen);

  const merge = async () => {
    const externalId = target?.externalId ?? null;

    if (target === undefined || externalId === null) {
      return;
    }

    setIsBusy(true);

    const problems = [];

    for (const film of list) {
      if (film.mediaId !== target.mediaId && film.externalId !== externalId) {
        const outcome = await correctMatch(film.mediaId, externalId, "movie");

        if ("problem" in outcome) {
          problems.push(outcome.problem);
        }
      }
    }

    setIsBusy(false);

    if (problems.length > 0) {
      failed(problems[0] ?? "");
    } else {
      worked(t("screens.adminArea.mergeTitles.mergedIntoName", { name: target.name }));
    }

    onMerged();
    onClose();
  };

  return (
    <Dialog
      label={t("screens.adminArea.mergeTitles.count.mergeFilms", { count: list.length })}
      open={films !== null}
      onOpenChange={(open) => {
        if (!open) {
          onClose();
        }
      }}
    >
      <DialogHeader compact close closeLabel={t("common.close")}>
        <DialogTitle>
          {t("screens.adminArea.mergeTitles.count.mergeFilms", { count: list.length })}
        </DialogTitle>
      </DialogHeader>
      <DialogContent>
        <div className="flex flex-col gap-3">
          <p className="font-body text-sm text-muted">
            {t("screens.adminArea.mergeTitles.keepWhichMatch")}
          </p>
          <ul className="flex flex-col gap-1">
            {list.map((film) => {
              const named =
                film.year === null ? film.name : `${film.name} (${film.year.toString()})`;

              return (
                <li key={film.mediaId}>
                  <Button
                    variant="ghost"
                    size="xs"
                    pressed={film.mediaId === chosen}
                    disabled={film.externalId === null}
                    onClick={() => {
                      setChosen(film.mediaId);
                    }}
                    morph={false}
                    className="flex h-auto w-full items-center justify-between gap-3 px-3 py-2 text-start whitespace-normal [&>.v-btn-text]:contents"
                  >
                    <span className="truncate text-sm">
                      {film.externalId === null
                        ? t("screens.adminArea.mergeTitles.unmatchedFilm", { name: named })
                        : named}
                    </span>
                    {film.externalId === null ? null : (
                      <Badge size="sm">
                        {[t("screens.adminArea.sourcedField.tmdb"), film.externalId].join(" ")}
                      </Badge>
                    )}
                  </Button>
                </li>
              );
            })}
          </ul>
        </div>
      </DialogContent>
      <DialogFooter
        dismiss={{ label: t("common.cancel"), onChoose: onClose }}
        confirm={{
          label: t("screens.adminArea.mergeTitles.count.mergeFilms", { count: list.length }),
          disabled: target?.externalId === null || target === undefined,
          loading: isBusy,
          onChoose: () => {
            void merge();
          },
        }}
      />
    </Dialog>
  );
};

MergeTitlesDialog.displayName = "MergeTitlesDialog";

export { MergeTitlesDialog };
