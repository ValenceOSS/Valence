import { useState } from "react";
import { useQueries, useQuery } from "@tanstack/react-query";
import { Checkbox } from "@ValenceLabs/core/components/Checkbox/Checkbox";
import { CheckboxGroup } from "@ValenceLabs/core/components/CheckboxGroup/CheckboxGroup";
import { Combobox } from "@ValenceLabs/core/components/Combobox/Combobox";
import { Dialog } from "@ValenceLabs/core/components/Dialog/Dialog";
import { DialogContent } from "@ValenceLabs/core/components/DialogContent/DialogContent";
import { DialogFooter } from "@ValenceLabs/core/components/DialogFooter/DialogFooter";
import { DialogHeader } from "@ValenceLabs/core/components/DialogHeader/DialogHeader";
import { DialogTitle } from "@ValenceLabs/core/components/DialogTitle/DialogTitle";
import { Field } from "@ValenceLabs/core/components/Field/Field";
import { Input } from "@ValenceLabs/core/components/Input/Input";
import { NumberField } from "@ValenceLabs/core/components/NumberField/NumberField";
import { Select } from "@ValenceLabs/core/components/Select/Select";
import { SelectItem } from "@ValenceLabs/core/components/SelectItem/SelectItem";
import { adminQueries } from "@ValenceClient/query/adminQueries";
import { collectionQueries } from "@ValenceClient/query/collectionQueries";
import { libraryQueries } from "@ValenceClient/query/libraryQueries";
import { profileQueries } from "@ValenceClient/query/profileQueries";
import { PRE_ROLL_KIDS, PRE_ROLL_POINTS } from "@ValenceContracts/schemas/PreRollRule";
import type { PreRollKids, PreRollRule } from "@ValenceContracts/schemas/PreRollRule";
import type { ComboboxOption } from "@ValenceLabs/core/components/Combobox/Combobox.types";
import { t } from "@ValenceI18n/t";
import { currentLanguage } from "@ValenceI18n/currentLanguage";
import type { PreRollClipDialogProps } from "@ValenceScreens/components/AdminArea/components/PreRollCard/components/PreRollClipDialog/PreRollClipDialog.types";

const WATCHABLE = new Set(["movies", "shows", "anime"]);

const MONTHS = Array.from({ length: 12 }, (_, index) => index + 1);

const POINT_LABELS = {
  beforeFilms: t("screens.adminArea.preRollCard.beforeFilms"),
  beforeFirstEpisode: t("screens.adminArea.preRollCard.beforeTheFirstEpisode"),
  betweenEpisodes: t("screens.adminArea.preRollCard.betweenEpisodes"),
  afterCredits: t("screens.adminArea.preRollCard.afterTheCredits"),
};

const KIDS_LABELS: Record<PreRollKids, string> = {
  any: t("common.everyone"),
  never: t("screens.adminArea.preRollCard.neverOnKidsProfiles"),
  only: t("screens.adminArea.preRollCard.onlyOnKidsProfiles"),
};

/**
 * Changes one clip's rule: what it is called, when it plays, before which titles, in which months,
 * for whom, and who may not skip it. A list left empty leaves that choice open to everything.
 *
 * @param clip - The clip being changed.
 * @param rule - The rule it follows now.
 * @param onClose - Closes the dialog.
 * @param onSave - Saves the rule, answering whether it did.
 */
const PreRollClipDialog = ({ clip, rule, onClose, onSave }: PreRollClipDialogProps) => {
  const [draft, setDraft] = useState(rule);
  const [isSaving, setIsSaving] = useState(false);
  const libraries = (useQuery(libraryQueries.all()).data ?? []).filter((library) =>
    WATCHABLE.has(library.kind),
  );
  const facets = useQuery(libraryQueries.facets()).data;
  const collections = useQuery(collectionQueries.all()).data ?? [];
  const titles =
    useQuery(
      libraryQueries.across(
        libraries.map((library) => library.id),
        { showsOnce: true },
      ),
    ).data ?? [];
  const accounts = useQuery(adminQueries.accounts()).data ?? [];
  const profileLists = useQueries({
    queries: accounts.map((account) => profileQueries.list(account.id)),
  });

  const change = (next: Partial<PreRollRule>) => {
    setDraft((was) => ({ ...was, ...next }));
  };

  const films: ComboboxOption[] = [];
  const shows: ComboboxOption[] = [];

  for (const title of titles) {
    if (title.seriesId === null) {
      films.push({ value: title.id, label: title.title });
    } else {
      shows.push({ value: title.seriesId, label: title.seriesTitle ?? title.title });
    }
  }

  const accountOptions = accounts.map((account) => ({ value: account.id, label: account.name }));
  const profileOptions = accounts.flatMap((account, index) =>
    (profileLists[index]?.data?.profiles ?? []).map((profile) => ({
      value: profile.id,
      label: profile.name,
      detail: account.name,
    })),
  );
  const monthName = new Intl.DateTimeFormat(currentLanguage(), { month: "long" });

  const chosenOf = (
    label: string,
    options: ComboboxOption[],
    values: string[],
    onValueChange: (next: string[]) => void,
    placeholder: string,
  ) => (
    <Field label={label}>
      <Combobox
        multiple
        aria-label={label}
        options={options}
        value={values}
        placeholder={placeholder}
        emptyText={t("common.nothingMatchesThat")}
        onValueChange={onValueChange}
      />
    </Field>
  );

  const everyTitle = t("common.any");
  const everyone = t("common.everyone");
  const nobody = t("common.none");
  const title = rule.name === "" ? clip.name : rule.name;

  return (
    <Dialog
      label={title}
      open
      onOpenChange={(open) => {
        if (!open) {
          onClose();
        }
      }}
    >
      <DialogHeader>
        <DialogTitle>{title}</DialogTitle>
      </DialogHeader>

      <DialogContent>
        <div className="flex flex-col gap-5">
          <Field label={t("common.name")}>
            <Input
              value={draft.name}
              placeholder={clip.name}
              onValueChange={(name) => {
                change({ name });
              }}
            />
          </Field>

          <CheckboxGroup
            label={t("screens.adminArea.preRollCard.whenItPlays")}
            value={draft.points}
            onValueChange={(next) => {
              change({ points: PRE_ROLL_POINTS.filter((point) => next.includes(point)) });
            }}
          >
            {PRE_ROLL_POINTS.map((point) => (
              <Checkbox key={point} name={point} value={point} label={POINT_LABELS[point]} />
            ))}
          </CheckboxGroup>

          <NumberField
            label={t("screens.adminArea.preRollCard.placeInTheOrder")}
            value={draft.position}
            min={0}
            max={999}
            onValueChange={(position) => {
              change({ position });
            }}
          />

          {chosenOf(
            t("common.libraries"),
            libraries.map((library) => ({ value: library.id, label: library.name })),
            draft.libraryIds,
            (libraryIds) => {
              change({ libraryIds });
            },
            everyTitle,
          )}
          {chosenOf(
            t("common.genres"),
            (facets?.genres ?? []).map((genre) => ({ value: genre, label: genre })),
            draft.genres,
            (genres) => {
              change({ genres });
            },
            everyTitle,
          )}
          {chosenOf(
            t("common.collections"),
            collections.map((collection) => ({ value: collection.id, label: collection.name })),
            draft.collectionIds,
            (collectionIds) => {
              change({ collectionIds });
            },
            everyTitle,
          )}
          {chosenOf(
            t("common.films"),
            films,
            draft.mediaItemIds,
            (mediaItemIds) => {
              change({ mediaItemIds });
            },
            everyTitle,
          )}
          {chosenOf(
            t("common.shows"),
            shows,
            draft.seriesIds,
            (seriesIds) => {
              change({ seriesIds });
            },
            everyTitle,
          )}

          <CheckboxGroup
            label={t("screens.adminArea.preRollCard.onlyInTheseMonths")}
            look="grid"
            value={draft.months.map(String)}
            onValueChange={(next) => {
              change({ months: MONTHS.filter((month) => next.includes(String(month))) });
            }}
          >
            {MONTHS.map((month) => (
              <Checkbox
                key={month}
                name={String(month)}
                value={String(month)}
                label={monthName.format(new Date(2001, month - 1, 1))}
              />
            ))}
          </CheckboxGroup>

          {chosenOf(
            t("common.accounts"),
            accountOptions,
            draft.accountIds,
            (accountIds) => {
              change({ accountIds });
            },
            everyone,
          )}
          {chosenOf(
            t("common.profiles"),
            profileOptions,
            draft.profileIds,
            (profileIds) => {
              change({ profileIds });
            },
            everyone,
          )}

          <Field label={t("screens.adminArea.preRollCard.kidsProfiles")}>
            <Select
              aria-label={t("screens.adminArea.preRollCard.kidsProfiles")}
              value={draft.kids}
              onValueChange={(next) => {
                change({ kids: PRE_ROLL_KIDS.find((one) => one === next) ?? "any" });
              }}
            >
              {PRE_ROLL_KIDS.map((kids) => (
                <SelectItem key={kids} value={kids}>
                  {KIDS_LABELS[kids]}
                </SelectItem>
              ))}
            </Select>
          </Field>

          {chosenOf(
            t("screens.adminArea.preRollCard.accountsThatCannotSkip"),
            accountOptions,
            draft.unskippableAccountIds,
            (unskippableAccountIds) => {
              change({ unskippableAccountIds });
            },
            nobody,
          )}
          {chosenOf(
            t("screens.adminArea.preRollCard.profilesThatCannotSkip"),
            profileOptions,
            draft.unskippableProfileIds,
            (unskippableProfileIds) => {
              change({ unskippableProfileIds });
            },
            nobody,
          )}
        </div>
      </DialogContent>

      <DialogFooter
        dismiss={{ label: t("common.cancel"), onChoose: onClose }}
        confirm={{
          label: t("common.save"),
          loading: isSaving,
          onChoose: () => {
            setIsSaving(true);
            void onSave(draft).then((isSaved) => {
              setIsSaving(false);

              if (isSaved) {
                onClose();
              }
            });
          },
        }}
      />
    </Dialog>
  );
};

PreRollClipDialog.displayName = "PreRollClipDialog";

export { PreRollClipDialog };
