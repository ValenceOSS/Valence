import { useState } from "react";
import { failed } from "@ValenceLabs/core/components/Toast/failed";
import { useQuery } from "@tanstack/react-query";
import { adminQueries } from "@ValenceClient/query/adminQueries";
import { editTitlesInParts } from "@ValenceClient/admin/editTitlesInParts";
import { Dialog } from "@ValenceLabs/core/components/Dialog/Dialog";
import { DialogContent } from "@ValenceLabs/core/components/DialogContent/DialogContent";
import { DialogFooter } from "@ValenceLabs/core/components/DialogFooter/DialogFooter";
import { DialogHeader } from "@ValenceLabs/core/components/DialogHeader/DialogHeader";
import { DialogTitle } from "@ValenceLabs/core/components/DialogTitle/DialogTitle";
import { TagsField } from "@ValenceScreens/components/TagsField/TagsField";
import type { AddTagsDialogProps } from "@ValenceScreens/components/AdminArea/components/MediaPanel/components/AddTagsDialog/AddTagsDialog.types";
import { t } from "@ValenceI18n/t";

/**
 * Adds tags to every title chosen at once, keeping the tags each already has, offering the tags in
 * use in the library as they are typed, and saving it as one change that is undone in one step.
 *
 * @param targets - The titles chosen, or nothing while it is closed.
 * @param libraryId - Their library, for suggesting its tags.
 * @param onClose - Closes it.
 * @param onDone - Told the change made, once saved.
 */
const AddTagsDialog = ({ targets, libraryId, onClose, onDone }: AddTagsDialogProps) => {
  const [tags, setTags] = useState<readonly string[]>([]);
  const [isSaving, setIsSaving] = useState(false);
  const suggestions = useQuery({
    ...adminQueries.titleValues("tags", libraryId),
    enabled: targets !== null,
  });
  const count = targets?.length ?? 0;

  /**
   * Closes it, forgetting what was typed.
   */
  const close = () => {
    setTags([]);
    onClose();
  };

  return (
    <Dialog
      label={t("screens.adminArea.addTagsDialog.count.addTagsToTitles", { count })}
      open={targets !== null}
      onOpenChange={(open) => {
        if (!open) {
          close();
        }
      }}
      holdsOutsideClicks={tags.length > 0}
    >
      <DialogHeader close closeLabel={t("common.close")}>
        <DialogTitle>
          {t("screens.adminArea.addTagsDialog.count.addTagsToTitles", { count })}
        </DialogTitle>
      </DialogHeader>

      <DialogContent>
        <TagsField
          label={t("screens.adminArea.titleDetails.tags")}
          values={tags}
          onValuesChange={setTags}
          {...(suggestions.data === undefined ? {} : { suggestions: suggestions.data.values })}
        />
      </DialogContent>

      <DialogFooter
        dismiss={{ label: t("common.cancel"), onChoose: close }}
        confirm={{
          label: t("common.add"),
          disabled: tags.length === 0,
          loading: isSaving,
          onChoose: () => {
            if (targets === null) {
              return;
            }

            setIsSaving(true);

            void editTitlesInParts(targets, { add: { tags: [...tags] } })
              .then((outcome) => {
                onDone(outcome);
                close();
              })
              .catch((error: Error) => {
                failed(error.message);
              })
              .finally(() => {
                setIsSaving(false);
              });
          },
        }}
      />
    </Dialog>
  );
};

AddTagsDialog.displayName = "AddTagsDialog";

export { AddTagsDialog };
