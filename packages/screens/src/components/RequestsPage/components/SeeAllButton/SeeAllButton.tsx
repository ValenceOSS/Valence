import { Button } from "@ValenceLabs/core/components/Button/Button";
import type { SeeAllButtonProps } from "@ValenceScreens/components/RequestsPage/components/SeeAllButton/SeeAllButton.types";
import { t } from "@ValenceI18n/t";

/**
 * The button beside a shelf's title that shows the whole list the shelf was taken from.
 *
 * @param of - What the shelf holds, read out with it.
 * @param onOpen - Told it was pressed.
 */
const SeeAllButton = ({ of, onOpen }: SeeAllButtonProps) => (
  <Button
    variant="ghost"
    size="sm"
    {...(of === undefined
      ? {}
      : {
          "aria-label": t("screens.requestsPage.titleShelf.seeAllOfTitle", {
            title: of.toLowerCase(),
          }),
        })}
    onClick={onOpen}
  >
    {t("common.seeAll")}
  </Button>
);
SeeAllButton.displayName = "SeeAllButton";

export { SeeAllButton };
