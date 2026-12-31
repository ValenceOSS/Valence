import { Badge } from "@ValenceLabs/core/components/Badge/Badge";
import type { Film } from "@ValenceLabs/screens/media/Film.types";
import "@ValenceLabs/screens/media/media.css";

const TitleGenres = ({ film }: { film: Film }) => (
  <div className="mx-genres">
    {film.genres.map((g) => (
      <Badge key={g} size="md">
        {g}
      </Badge>
    ))}
  </div>
);
TitleGenres.displayName = "TitleGenres";

export { TitleGenres };
