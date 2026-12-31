import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ErrorState } from "@ValenceLabs/core/components/ErrorState/ErrorState";
import { Dialog } from "@ValenceLabs/core/components/Dialog/Dialog";
import { DialogContent } from "@ValenceLabs/core/components/DialogContent/DialogContent";
import { DialogFooter } from "@ValenceLabs/core/components/DialogFooter/DialogFooter";
import { DialogHeader } from "@ValenceLabs/core/components/DialogHeader/DialogHeader";
import { DialogTitle } from "@ValenceLabs/core/components/DialogTitle/DialogTitle";
import { Form } from "@ValenceLabs/core/components/Form/Form";

import { Spinner } from "@ValenceLabs/core/components/Spinner/Spinner";
import { changeLiveSource } from "@ValenceClient/live/changeLiveSource";
import { describeXtreamAccount } from "@ValenceClient/live/describeXtreamAccount";
import { readXtreamSourceCategories } from "@ValenceClient/live/readXtreamSourceCategories";
import { liveQueries } from "@ValenceClient/query/liveQueries";
import { XtreamCategoryPicker } from "@ValenceScreens/components/AdminArea/components/LiveTvPanel/components/XtreamCategoryPicker/XtreamCategoryPicker";
import { tellOutcome } from "@ValenceScreens/admin/tellOutcome";
import { failureOfRefusal } from "@ValenceScreens/admin/failureOf";
import { t } from "@ValenceI18n/t";
import type { XtreamCategoriesDialogProps } from "@ValenceScreens/components/AdminArea/components/LiveTvPanel/components/XtreamCategoriesDialog/XtreamCategoriesDialog.types";

/**
 * Changes which of an Xtream provider's categories a source brings in, from the provider's list as
 * it stands now, with the ones the source keeps ticked. A source that kept every channel starts with
 * every category ticked. Saving reads the source again with the new choice.
 *
 * @param source - The source, or nothing while the dialog is lowered.
 * @param onClose - Told to lower it.
 * @param onChanged - Told once the choice is saved.
 */
const XtreamCategoriesDialog = ({ source, onClose, onChanged }: XtreamCategoriesDialogProps) => {
  const [shownFor, setShownFor] = useState<string | null>(null);
  const [chosen, setChosen] = useState<ReadonlySet<string>>(new Set());
  const [problem, setProblem] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const read = useQuery({
    queryKey: [...liveQueries.key, "xtreamCategories", source?.id ?? ""],
    queryFn: async () => {
      const sent = await readXtreamSourceCategories(source?.id ?? "");

      if (sent.refusal !== null || sent.value === null) {
        throw new Error(failureOfRefusal(sent.refusal) ?? t("common.thatCouldNotBeRead"));
      }

      return sent.value;
    },
    enabled: source !== null,
    staleTime: 0,
    retry: false,
  });

  if (source !== null && read.data !== undefined && shownFor !== source.id) {
    setShownFor(source.id);
    setChosen(new Set(read.data.chosen ?? read.data.categories.map((category) => category.id)));
    setProblem(null);
  }

  const close = () => {
    setShownFor(null);
    setProblem(null);
    onClose();
  };

  const save = () => {
    if (source === null || read.data === undefined) {
      return;
    }

    if (chosen.size === 0) {
      setProblem(t("screens.adminArea.liveTvPanel.chooseAtLeastOneCategory"));

      return;
    }

    setIsSaving(true);
    setProblem(null);

    void changeLiveSource(source.id, { categoryIds: [...chosen] })
      .then((sent) => {
        if (sent.refusal !== null) {
          setProblem(failureOfRefusal(sent.refusal));

          return;
        }

        if (
          tellOutcome(
            t("screens.adminArea.liveTvPanel.readNameCountChannels", {
              name: sent.value?.name ?? source.name,
              count: String(sent.value?.channelCount ?? 0),
            }),
            null,
          )
        ) {
          onChanged();
          close();
        }
      })
      .finally(() => {
        setIsSaving(false);
      });
  };

  return (
    <Dialog
      label={t("screens.adminArea.liveTvPanel.chooseCategories")}
      open={source !== null}
      onOpenChange={(open) => {
        if (!open) {
          close();
        }
      }}
    >
      <DialogHeader compact close closeLabel={t("common.close")}>
        <DialogTitle>{t("screens.adminArea.liveTvPanel.chooseCategories")}</DialogTitle>
      </DialogHeader>

      <Form
        aria-label={t("screens.adminArea.liveTvPanel.chooseCategories")}
        onSubmit={(event) => {
          event.preventDefault();
          save();
        }}
        className="flex min-h-0 max-w-none flex-1 flex-col"
      >
        <DialogContent>
          {read.isError ? (
            <ErrorState
              size="compact"
              title={t("common.thatCouldNotBeRead")}
              detail={read.error.message}
              tryAgainLabel={t("common.tryAgain")}
              tryingAgain={read.isFetching}
              onTryAgain={() => {
                void read.refetch();
              }}
            />
          ) : read.data === undefined ? (
            <Spinner center="area" size="sm" label={t("common.reading")} />
          ) : (
            <div className="flex flex-col gap-4">
              <p className="text-xs text-muted">{describeXtreamAccount(read.data.account)}</p>
              <XtreamCategoryPicker
                categories={read.data.categories}
                chosen={chosen}
                onChange={(next) => {
                  setChosen(next);
                  setProblem(null);
                }}
                isDisabled={isSaving}
              />
              {problem === null ? null : (
                <p role="alert" className="text-sm text-error">
                  {problem}
                </p>
              )}
            </div>
          )}
        </DialogContent>

        <DialogFooter
          dismiss={{ label: t("common.cancel"), onChoose: close }}
          confirm={{
            label: t("common.save"),
            submit: true,
            loading: isSaving,
            disabled: read.data === undefined,
          }}
        />
      </Form>
    </Dialog>
  );
};

XtreamCategoriesDialog.displayName = "XtreamCategoriesDialog";

export { XtreamCategoriesDialog };
