import { t } from "@ValenceI18n/t";
import { DropdownItem } from "@ValenceLabs/core/components/DropdownItem/DropdownItem";
import { Separator } from "@ValenceLabs/core/components/Separator/Separator";

const TitleMenu = () => (
  <>
    <DropdownItem>{t("common.markAsWatched")}</DropdownItem>
    <DropdownItem>{t("common.addToPlaylist")}</DropdownItem>
    <DropdownItem>{t("common.download")}</DropdownItem>
    <Separator inset="menu" />
    <DropdownItem>{t("screens.adminArea.mediaTitlePage.fixMatch")}</DropdownItem>
  </>
);
TitleMenu.displayName = "TitleMenu";

export { TitleMenu };
