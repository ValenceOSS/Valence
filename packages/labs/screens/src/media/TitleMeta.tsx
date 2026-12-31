import { Star } from "@keyline-icons/react/fill";
import type { Film } from "@ValenceLabs/screens/media/Film.types";
import "@ValenceLabs/screens/media/media.css";

const TitleMeta = ({ film }: { film: Film }) => (
  <p className="mx-meta">
    <Star className="mx-meta-star" aria-hidden="true" />
    <span>{film.score.toFixed(1)}</span>
    <span aria-hidden="true">·</span>
    <span>{film.year}</span>
    <span aria-hidden="true">·</span>
    <span>{film.runtime}</span>
    <span aria-hidden="true">·</span>
    <span>{film.size}</span>
  </p>
);
TitleMeta.displayName = "TitleMeta";

export { TitleMeta };
