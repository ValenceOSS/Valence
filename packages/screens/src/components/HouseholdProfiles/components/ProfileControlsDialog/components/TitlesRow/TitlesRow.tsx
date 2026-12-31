import { ListRow } from "@ValenceLabs/core/components/ListRow/ListRow";
import { ChevronRight as ChevronRightIcon } from "@keyline-icons/react";
import { Button } from "@ValenceLabs/core/components/Button/Button";
import { Icon } from "@ValenceLabs/core/components/Icon/Icon";
import { t } from "@ValenceI18n/t";
import type { TitlesRowProps } from "@ValenceScreens/components/HouseholdProfiles/components/ProfileControlsDialog/components/TitlesRow/TitlesRow.types";

/**
 * A row of the parental controls that opens a page of their own: the blocked titles or the allowed
 * ones, with how many there are at its end, quieter until it is pointed at, and an arrow saying it
 * goes further in.
 *
 * @param title - Which titles the page holds.
 * @param count - How many there are, or nothing while they are being read.
 * @param onOpen - Told to open the page.
 */
const TitlesRow = ({ title, count, onOpen }: TitlesRowProps) => {
  const counted = count === null ? null : t("common.count.titles", { count });

  return (
    <ListRow title={title} inline>
      <Button
        variant="ghost"
        size="sm"
        tooltip={false}
        aria-label={counted === null ? title : `${title}, ${counted}`}
        onClick={onOpen}
      >
        {counted}
        <Icon of={ChevronRightIcon} size={16} />
      </Button>
    </ListRow>
  );
};

TitlesRow.displayName = "TitlesRow";

export { TitlesRow };
