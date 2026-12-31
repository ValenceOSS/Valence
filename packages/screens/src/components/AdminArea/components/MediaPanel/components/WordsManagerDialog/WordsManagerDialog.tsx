import { X as XIcon } from "@keyline-icons/react/fill";
import { failed } from "@ValenceLabs/core/components/Toast/failed";
import { worked } from "@ValenceLabs/core/components/Toast/worked";
import { Button } from "@ValenceLabs/core/components/Button/Button";
import { Checkbox } from "@ValenceLabs/core/components/Checkbox/Checkbox";
import { fetchWordRules } from "@ValenceClient/admin/fetchWordRules";
import { saveWordRules } from "@ValenceClient/admin/saveWordRules";
import type { WordRule } from "@ValenceContracts/schemas/WordRule";
import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Dialog } from "@ValenceLabs/core/components/Dialog/Dialog";
import { DialogContent } from "@ValenceLabs/core/components/DialogContent/DialogContent";
import { DialogFooter } from "@ValenceLabs/core/components/DialogFooter/DialogFooter";
import { DialogHeader } from "@ValenceLabs/core/components/DialogHeader/DialogHeader";
import { DialogTitle } from "@ValenceLabs/core/components/DialogTitle/DialogTitle";
import { Toggle } from "@ValenceLabs/core/components/Toggle/Toggle";
import { ToggleGroup } from "@ValenceLabs/core/components/ToggleGroup/ToggleGroup";
import { Spinner } from "@ValenceLabs/core/components/Spinner/Spinner";
import { adminQueries } from "@ValenceClient/query/adminQueries";
import { editTitlesInParts } from "@ValenceClient/admin/editTitlesInParts";
import { fetchTitleKeys } from "@ValenceClient/admin/fetchTitleKeys";
import { undoTitlesInParts } from "@ValenceClient/admin/undoTitlesInParts";
import { AlertDialog } from "@ValenceLabs/core/components/AlertDialog/AlertDialog";
import { WordRow } from "@ValenceScreens/components/AdminArea/components/MediaPanel/components/WordsManagerDialog/components/WordRow/WordRow";
import type { WordsManagerDialogProps } from "@ValenceScreens/components/AdminArea/components/MediaPanel/components/WordsManagerDialog/WordsManagerDialog.types";
import { t } from "@ValenceI18n/t";

const KINDS = [
  { id: "genres", label: t("common.genres"), filter: "genre" },
  { id: "tags", label: t("screens.adminArea.titleDetails.tags"), filter: "tag" },
] as const;

/**
 * Renames and removes a library's genres and tags on every title that carries them, so a library
 * read from several catalogues can be tidied in one place: renaming one to a name already in use
 * merges the two, and either can be kept as a rule every later scan follows. Removing asks first, and each change is one change set, undone from the message
 * that follows or from a title's history.
 *
 * @param libraryId - The library, or nothing while it is closed.
 * @param onClose - Closes it.
 */
const WordsManagerDialog = ({ libraryId, onClose }: WordsManagerDialogProps) => {
  const cache = useQueryClient();
  const [kind, setKind] = useState<(typeof KINDS)[number]>(KINDS[0]);
  const [busy, setBusy] = useState<string | null>(null);
  const [removing, setRemoving] = useState<{ word: string; count: number } | null>(null);
  const [isForLater, setIsForLater] = useState(true);
  const rules = useQuery({
    queryKey: ["word-rules", libraryId],
    queryFn: () => fetchWordRules(libraryId ?? ""),
    enabled: libraryId !== null,
  });
  const held = rules.data ?? [];

  /**
   * Keeps a new list of the library's rules, saying where it could not.
   *
   * @param next - Every rule.
   */
  const keepRules = async (next: readonly WordRule[]) => {
    if (libraryId === null) {
      return;
    }

    const problem = await saveWordRules(libraryId, next);

    if (problem !== null) {
      failed(problem.problem);
    }

    await cache.invalidateQueries({ queryKey: ["word-rules", libraryId] });
  };
  const words = useQuery({
    ...adminQueries.titleValues(kind.id, libraryId ?? undefined),
    enabled: libraryId !== null,
  });

  /**
   * Replaces a word with another, or takes it off, on every title of the library that carries it.
   *
   * @param word - The genre or tag.
   * @param next - What it is to be, or nothing to take it off.
   */
  const change = async (word: string, next: string) => {
    if (libraryId === null) {
      return;
    }

    setBusy(word);

    try {
      const keys = await fetchTitleKeys({
        libraryId,
        sort: "title",
        isDescending: false,
        search: "",
        show: "all",
        filters: [`${kind.filter}:${word}`],
      });
      const outcome = await editTitlesInParts(
        keys.titles.map((title) => ({ mediaId: title.leadId, scope: "title" as const })),
        { replace: { field: kind.id, find: word, with: next, matchCase: false } },
        "titles",
      );
      const titles = t("common.count.titles", { count: outcome.changed.length });

      if (kind.id === "genres" && isForLater) {
        await keepRules([
          ...held.filter((rule) => rule.find.toLocaleLowerCase() !== word.toLocaleLowerCase()),
          { field: "genres", find: word, replace: next },
        ]);
      }

      await cache.invalidateQueries({ queryKey: adminQueries.key });
      worked(
        next === ""
          ? t("screens.adminArea.wordsManager.wordRemovedFromTitles", { word, titles })
          : t("screens.adminArea.wordsManager.wordRenamedToNextOnTitles", { word, next, titles }),
        {
          id: `words-${outcome.changeSetId}`,
          action: {
            label: t("common.undo"),
            onPress: () => {
              void undoTitlesInParts(outcome.changeSetId, outcome.changed)
                .then(async () => cache.invalidateQueries({ queryKey: adminQueries.key }))
                .catch((error: Error) => {
                  failed(error.message);
                });
            },
          },
        },
      );
    } catch (error) {
      failed(error instanceof Error ? error.message : String(error));
    } finally {
      setBusy(null);
    }
  };

  const values = words.data?.values ?? [];

  return (
    <Dialog
      label={t("screens.adminArea.wordsManager.genresAndTags")}
      open={libraryId !== null}
      onOpenChange={(open) => {
        if (!open) {
          onClose();
        }
      }}
    >
      <DialogHeader
        compact
        close
        closeLabel={t("common.close")}
        below={
          <ToggleGroup
            label={t("screens.adminArea.wordsManager.genresAndTags")}
            size="sm"
            value={kind.id}
            onValueChange={(next) => {
              setKind(KINDS.find((one) => one.id === next) ?? KINDS[0]);
            }}
          >
            {KINDS.map((one) => (
              <Toggle key={one.id} value={one.id}>
                {one.label}
              </Toggle>
            ))}
          </ToggleGroup>
        }
      >
        <DialogTitle>{t("screens.adminArea.wordsManager.genresAndTags")}</DialogTitle>
      </DialogHeader>

      <DialogContent>
        <div className="flex flex-col gap-3">
          <p className="font-body text-sm text-muted">
            {t("screens.adminArea.wordsManager.renameOrMergeAcrossTheLibrary")}
          </p>
          {words.isPending ? (
            <Spinner center="area" size="sm" label={t("common.loading")} />
          ) : values.length === 0 ? (
            <p className="font-body text-sm text-muted">
              {t("screens.adminArea.wordsManager.noneInThisLibrary")}
            </p>
          ) : (
            <ul className="flex flex-col divide-y divide-line">
              {kind.id === "genres" ? (
                <li className="pb-2">
                  <Checkbox
                    label={t("screens.adminArea.wordsManager.alsoForLaterScans")}
                    checked={isForLater}
                    onCheckedChange={setIsForLater}
                    className="text-sm"
                  />
                </li>
              ) : null}
              {values.map((one) => (
                <WordRow
                  key={`${kind.id}:${one.value}`}
                  word={one.value}
                  count={one.count}
                  isBusy={busy === one.value}
                  onRename={(next) => {
                    void change(one.value, next);
                  }}
                  onRemove={() => {
                    setRemoving({ word: one.value, count: one.count });
                  }}
                />
              ))}
            </ul>
          )}
        </div>
      </DialogContent>

      {kind.id === "genres" && held.length > 0 ? (
        <DialogContent>
          <div className="flex flex-col gap-2 border-t border-line">
            <h3 className="font-body text-sm font-medium text-text">
              {t("screens.adminArea.wordsManager.rulesForLaterScans")}
            </h3>
            <ul className="flex flex-col gap-1">
              {held.map((rule) => (
                <li key={rule.find} className="flex items-center justify-between gap-2">
                  <span className="font-body text-sm text-muted">
                    {rule.replace === ""
                      ? t("screens.adminArea.wordsManager.findIsTakenOut", { find: rule.find })
                      : t("screens.adminArea.wordsManager.findBecomesReplace", {
                          find: rule.find,
                          replace: rule.replace,
                        })}
                  </span>
                  <Button
                    variant="ghost"
                    size="sm"
                    label={t("screens.adminArea.wordsManager.forgetTheRuleFor", {
                      find: rule.find,
                    })}
                    onClick={() => {
                      void keepRules(held.filter((one) => one !== rule));
                    }}
                    icon={XIcon}
                  ></Button>
                </li>
              ))}
            </ul>
          </div>
        </DialogContent>
      ) : null}

      <DialogFooter dismiss={{ label: t("common.cancel"), onChoose: onClose }} />

      <AlertDialog
        title={t("screens.adminArea.wordsManager.removeWordQuestion", {
          word: removing?.word ?? "",
          titles: t("common.count.titles", { count: removing?.count ?? 0 }),
        })}
        detail={t("screens.adminArea.wordsManager.itIsTakenOffEveryTitle")}
        confirmLabel={t("screens.adminArea.wordsManager.remove")}
        destructive
        open={removing !== null}
        onOpenChange={(open) => {
          if (!open) {
            setRemoving(null);
          }
        }}
        onConfirm={() => {
          if (removing !== null) {
            void change(removing.word, "");
          }

          setRemoving(null);
        }}
      />
    </Dialog>
  );
};

WordsManagerDialog.displayName = "WordsManagerDialog";

export { WordsManagerDialog };
