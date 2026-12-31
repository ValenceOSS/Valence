import {
  Bell,
  Compass,
  Dice5,
  Download,
  Film,
  Headphones,
  Home,
  Maximize2,
  Search,
  Tv,
} from "@keyline-icons/react";
import {
  Compass as CompassFill,
  Film as FilmFill,
  Headphones as HeadphonesFill,
  Home as HomeFill,
  Tv as TvFill,
} from "@keyline-icons/react/fill";
import { useState } from "react";
import { t } from "@ValenceI18n/t";
import { Button } from "@ValenceLabs/core/components/Button/Button";
import { TabNav } from "@ValenceLabs/core/components/TabNav/TabNav";
import { TooltipGroup } from "@ValenceLabs/core/components/TooltipGroup/TooltipGroup";
import type { Profile } from "@ValenceLabs/screens/media/Profile.types";
import "@ValenceLabs/screens/media/media.css";

type AppHeaderProps = {
  place: string;
  href: string;
  profile: Profile;
  downloading: number;
  unread: number;
};

const AppHeader = ({ place, href, profile, downloading, unread }: AppHeaderProps) => {
  const [at, setAt] = useState(place);
  const places = [
    { value: "home", label: t("common.home"), href, icon: Home, activeIcon: HomeFill },
    { value: "shows", label: t("common.shows"), href, icon: Tv, activeIcon: TvFill },
    { value: "films", label: t("common.films"), href, icon: Film, activeIcon: FilmFill },
    {
      value: "audio",
      label: t("common.audio"),
      href,
      icon: Headphones,
      activeIcon: HeadphonesFill,
    },
    {
      value: "discover",
      label: t("common.discover"),
      href,
      icon: Compass,
      activeIcon: CompassFill,
    },
  ];
  return (
    <header className="mx-header">
      <span className="mx-brand">{t("common.valence")}</span>
      <TabNav
        label={t("common.places")}
        items={places}
        value={at}
        onNavigate={setAt}
        className="mx-places"
      />
      <div className="mx-header-end">
        <TooltipGroup side="bottom">
          <div className="mx-dock" role="toolbar" aria-label={t("labsScreens.quickActions")}>
            <Button
              variant="ghost"
              shape="pill"
              icon={Download}
              label={t("common.downloads")}
              count={downloading}
              countLabel={t("common.count.downloading", { count: downloading })}
            />
            <Button
              variant="ghost"
              shape="pill"
              icon={Search}
              label={t("common.search")}
              shortcut="/"
            />
            <Button variant="ghost" shape="pill" icon={Dice5} label={t("labsScreens.surpriseMe")} />
            <Button
              variant="ghost"
              shape="pill"
              icon={Maximize2}
              label={t("screens.readerChrome.fillTheScreen")}
            />
            <Button
              variant="ghost"
              shape="pill"
              icon={Bell}
              label={t("common.notifications")}
              count={unread}
              countMax={9}
              countLabel={t("desktop.main.showTheUnreadCount.countUnread", { count: unread })}
            />
          </div>
        </TooltipGroup>
        <Button shape="pill" avatar={profile}>
          {profile.name}
        </Button>
      </div>
    </header>
  );
};
AppHeader.displayName = "AppHeader";

export { AppHeader };
