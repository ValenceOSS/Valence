import { t } from "@ValenceI18n/t";
import { Link } from "@ValenceLabs/core/components/Link/Link";
import { Progress } from "@ValenceLabs/core/components/Progress/Progress";
import type { Film } from "@ValenceLabs/screens/media/Film.types";
import { opener } from "@ValenceLabs/screens/media/opener";
import "@ValenceLabs/screens/media/media.css";

type StillTileProps = { film: Film; onOpen?: ((film: Film) => void) | undefined };

const StillTile = ({ film, onOpen }: StillTileProps) => (
  <Link
    look="bare"
    className="mx-tile"
    href={film.href}
    aria-label={
      film.left === undefined
        ? film.title
        : t("phone.theVideoRemote.aRemoteChoice.labelValue", {
            label: film.title,
            value: film.left,
          })
    }
    onClick={opener(film, onOpen)}
  >
    <span className="mx-still" data-rest="">
      <img src={film.backdrop} alt="" loading="lazy" />
      {film.watched === undefined ? null : (
        <span className="mx-still-progress">
          <Progress label={t("common.watched")} value={film.watched} thin full />
        </span>
      )}
    </span>
    <span className="mx-tile-text" aria-hidden="true">
      <b>{film.title}</b>
      <span>{film.left}</span>
    </span>
  </Link>
);
StillTile.displayName = "StillTile";

export { StillTile };
