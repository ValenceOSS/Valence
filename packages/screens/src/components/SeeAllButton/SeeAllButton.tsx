import { Button } from "@ValenceLabs/core/components/Button/Button";
import { useMusicNavigation } from "@ValenceScreens/music/useMusicNavigation";
import { t } from "@ValenceI18n/t";
import type { SeeAllButtonProps } from "@ValenceScreens/components/SeeAllButton/SeeAllButton.types";

/**
 * The quiet "See all" beside a shelf's heading, opening the page that holds every one of what the
 * shelf shows a few of.
 *
 * @param what - What the shelf holds, read out with the button.
 * @param view - The page that holds them all.
 */
const SeeAllButton = ({ what, view }: SeeAllButtonProps) => {
  const { open } = useMusicNavigation();

  return (
    <Button
      variant="link"
      size="sm"
      aria-label={t("screens.musicPage.musicHome.seeAllWhat", { what })}
      tooltip={false}
      onClick={() => {
        open(view);
      }}
    >
      {t("common.seeAll")}
    </Button>
  );
};

SeeAllButton.displayName = "SeeAllButton";

export { SeeAllButton };
