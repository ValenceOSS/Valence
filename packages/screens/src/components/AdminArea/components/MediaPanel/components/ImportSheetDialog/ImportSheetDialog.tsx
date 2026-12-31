import { useState } from "react";
import { failed } from "@ValenceLabs/core/components/Toast/failed";
import { worked } from "@ValenceLabs/core/components/Toast/worked";
import { useQueryClient } from "@tanstack/react-query";
import { Dialog } from "@ValenceLabs/core/components/Dialog/Dialog";
import { DialogContent } from "@ValenceLabs/core/components/DialogContent/DialogContent";
import { DialogFooter } from "@ValenceLabs/core/components/DialogFooter/DialogFooter";
import { DialogHeader } from "@ValenceLabs/core/components/DialogHeader/DialogHeader";
import { DialogTitle } from "@ValenceLabs/core/components/DialogTitle/DialogTitle";
import { FileInput } from "@ValenceLabs/core/components/FileInput/FileInput";
import { Spinner } from "@ValenceLabs/core/components/Spinner/Spinner";
import { rowsOfCsv } from "@ValenceCore/functions/rowsOfCsv";
import { fetchTitlePage } from "@ValenceClient/admin/fetchTitlePage";
import { editTitleMetadata } from "@ValenceClient/admin/fetchTitleMetadata";
import { adminQueries } from "@ValenceClient/query/adminQueries";
import { labelOfField } from "@ValenceScreens/components/AdminArea/components/MediaPanel/components/MediaTitlePage/components/TitleDetails/labelOfField";
import { changesOfSheet } from "@ValenceScreens/components/AdminArea/components/MediaPanel/changesOfSheet";
import type { SheetChange } from "@ValenceScreens/components/AdminArea/components/MediaPanel/changesOfSheet";
import type { TitleRow } from "@ValenceContracts/schemas/TitleList";
import type { ImportSheetDialogProps } from "@ValenceScreens/components/AdminArea/components/MediaPanel/components/ImportSheetDialog/ImportSheetDialog.types";
import { t } from "@ValenceI18n/t";

const PAGE = 500;

/**
 * Brings back a spreadsheet exported from the media list and edited elsewhere: reads it, finds each
 * row's title, and shows what would change before anything does, then changes each title in turn.
 *
 * @param libraryId - The library, or nothing while it is closed.
 * @param onClose - Closes it.
 */
const ImportSheetDialog = ({ libraryId, onClose }: ImportSheetDialogProps) => {
  const cache = useQueryClient();
  const [read, setRead] = useState<{ changes: SheetChange[]; unfound: number } | null>(null);
  const [isReading, setIsReading] = useState(false);
  const [sent, setSent] = useState<number | null>(null);

  const readSheet = async (file: File) => {
    if (libraryId === null) {
      return;
    }

    setIsReading(true);

    try {
      const titles: TitleRow[] = [];
      let after: string | undefined;

      do {
        const page = await fetchTitlePage(
          { libraryId, sort: "title", isDescending: false, search: "", show: "all", filters: [] },
          after,
        );

        titles.push(...page.titles);
        after = page.next ?? undefined;
      } while (after !== undefined && titles.length < PAGE * 100);

      setRead(changesOfSheet(rowsOfCsv(await file.text()), titles));
    } catch (error) {
      failed(error instanceof Error ? error.message : String(error));
    } finally {
      setIsReading(false);
    }
  };

  const close = () => {
    setRead(null);
    setSent(null);
    onClose();
  };

  const apply = async () => {
    const changes = read?.changes ?? [];
    let changed = 0;

    setSent(0);

    for (const [at, change] of changes.entries()) {
      const answer = await editTitleMetadata(change.row.lead.id, "title", { set: change.set });

      if (answer.kind === "saved") {
        changed += 1;
      }

      setSent(at + 1);
    }

    await cache.invalidateQueries({ queryKey: adminQueries.key });
    worked(t("screens.adminArea.importSheet.count.changedTitles", { count: changed }));
    close();
  };

  const changes = read?.changes ?? [];
  const kindOf = (row: TitleRow) => (row.kind === "show" ? "show" : "film");

  return (
    <Dialog
      label={t("screens.adminArea.importSheet.importASpreadsheet")}
      open={libraryId !== null}
      onOpenChange={(open) => {
        if (!open) {
          close();
        }
      }}
      size="stage"
      holdsOutsideClicks={read !== null}
    >
      <DialogHeader close closeLabel={t("common.close")}>
        <DialogTitle>{t("screens.adminArea.importSheet.importASpreadsheet")}</DialogTitle>
      </DialogHeader>
      <DialogContent>
        <div className="flex flex-col gap-4">
          <p className="font-body text-sm text-muted">
            {t("screens.adminArea.importSheet.bringBackAnEditedExport")}
          </p>
          {read === null ? (
            isReading ? (
              <Spinner size="sm" label={t("screens.adminArea.importSheet.readingIt")} />
            ) : (
              <div>
                <FileInput
                  aria-label={t("screens.adminArea.importSheet.chooseTheFile")}
                  accept=".csv,text/csv"
                  variant="secondary"
                  size="sm"
                  value={[]}
                  onFilesChange={(files) => {
                    const file = files[0];

                    if (file !== undefined) {
                      void readSheet(file);
                    }
                  }}
                >
                  {t("screens.adminArea.importSheet.chooseTheFile")}
                </FileInput>
              </div>
            )
          ) : (
            <>
              {read.unfound === 0 ? null : (
                <p className="font-body text-sm text-muted">
                  {t("screens.adminArea.importSheet.count.rowsNotFound", { count: read.unfound })}
                </p>
              )}
              {changes.length === 0 ? (
                <p className="font-body text-sm text-text">
                  {t("screens.adminArea.importSheet.nothingToChange")}
                </p>
              ) : (
                <ul className="flex flex-col divide-y divide-line">
                  {changes.map((change) => (
                    <li key={change.row.id} className="flex flex-col gap-0.5 py-2">
                      <span className="font-body text-sm font-medium text-text">
                        {change.row.name}
                      </span>
                      {Object.entries(change.set).map(([field, value]) => (
                        <span key={field} className="font-body text-xs text-muted">
                          {t("screens.adminArea.titleHistory.fieldChanged", {
                            field: labelOfField(
                              field === "title"
                                ? "title"
                                : field === "sortTitle"
                                  ? "sortTitle"
                                  : field === "releaseDate"
                                    ? "releaseDate"
                                    : "genres",
                              kindOf(change.row),
                            ),
                            change:
                              value === null
                                ? t("screens.adminArea.sourcedField.nothing")
                                : Array.isArray(value)
                                  ? value.join(", ")
                                  : value,
                          })}
                        </span>
                      ))}
                    </li>
                  ))}
                </ul>
              )}
            </>
          )}
        </div>
      </DialogContent>
      <DialogFooter
        lead={
          sent === null ? null : (
            <span className="text-sm text-muted">
              {t("screens.adminArea.importSheet.changedSentOfCount", {
                sent: sent.toLocaleString(),
                count: changes.length.toLocaleString(),
              })}
            </span>
          )
        }
        dismiss={{ label: t("common.cancel"), onChoose: close }}
        {...(changes.length === 0
          ? {}
          : {
              confirm: {
                label: t("screens.adminArea.importSheet.count.changesTitles", {
                  count: changes.length,
                }),
                onChoose: () => {
                  void apply();
                },
                loading: sent !== null,
              },
            })}
      />
    </Dialog>
  );
};

ImportSheetDialog.displayName = "ImportSheetDialog";

export { ImportSheetDialog };
