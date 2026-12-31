import { MoreHorizontal, RotateCcw } from "@keyline-icons/react";
import { t } from "@ValenceI18n/t";
import { Button } from "@ValenceLabs/core/components/Button/Button";
import { ButtonMenu } from "@ValenceLabs/core/components/ButtonMenu/ButtonMenu";
import type { Film } from "@ValenceLabs/screens/media/Film.types";
import { PlayButton } from "@ValenceLabs/screens/media/PlayButton";
import { TitleBadges } from "@ValenceLabs/screens/media/TitleBadges";
import { TitleGenres } from "@ValenceLabs/screens/media/TitleGenres";
import { TitleMenu } from "@ValenceLabs/screens/media/TitleMenu";
import { TitleMeta } from "@ValenceLabs/screens/media/TitleMeta";
import "@ValenceLabs/screens/media/media.css";

const TitleDetails = ({ film }: { film: Film }) => (
  <div className="mx-preview">
    <h3 className="mx-preview-title">{film.title}</h3>
    <TitleMeta film={film} />
    <TitleBadges film={film} />
    <p className="mx-synopsis" data-clamp="">
      {film.synopsis}
    </p>
    <TitleGenres film={film} />
    <div className="mx-preview-actions">
      <PlayButton film={film} />
      {film.position === undefined ? null : (
        <Button size="lg" icon={RotateCcw} label={t("tv.filmPage.playFromTheBeginning")} />
      )}
      <Button size="lg" icon={MoreHorizontal} label={t("common.more")}>
        <ButtonMenu>
          <TitleMenu />
        </ButtonMenu>
      </Button>
    </div>
  </div>
);
TitleDetails.displayName = "TitleDetails";

export { TitleDetails };
