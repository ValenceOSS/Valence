import { SegmentedRow } from "@ValenceUI/SegmentedRow";
import { FormField } from "@ValenceUI/FormField";
import { SETUP_LINK_LIFETIMES } from "@ValenceContracts/schemas/SetupLink";
import { t } from "@ValenceI18n/t";
import type { LifetimeChoiceProps } from "@ValenceScreens/components/LifetimeChoice/LifetimeChoice.types";

/**
 * Lets an administrator choose how long a setup link works for: a day, a week or a month.
 *
 * @param value - The lifetime chosen.
 * @param onChoose - Told when another is chosen.
 * @param isLabelHidden - Whether it goes without its label, where a row already names it.
 */
const LifetimeChoice = ({ value, onChoose, isLabelHidden = false }: LifetimeChoiceProps) => {
  const choice = (
    <SegmentedRow
      label={t("common.linkWorksFor")}
      size="sm"
      value={String(value)}
      items={SETUP_LINK_LIFETIMES.map((days) => ({
        id: String(days),
        label: t("common.count.days", { count: days }),
      }))}
      onSelect={(id) => {
        const chosen = SETUP_LINK_LIFETIMES.find((days) => String(days) === id);

        if (chosen !== undefined) {
          onChoose(chosen);
        }
      }}
    />
  );

  return isLabelHidden ? choice : <FormField label={t("common.linkWorksFor")}>{choice}</FormField>;
};

LifetimeChoice.displayName = "LifetimeChoice";

export { LifetimeChoice };
