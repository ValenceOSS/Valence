import { AgeRating } from "@ValenceLabs/core/components/AgeRating/AgeRating";
import { Badge } from "@ValenceLabs/core/components/Badge/Badge";
import type { Film } from "@ValenceLabs/screens/media/Film.types";
import "@ValenceLabs/screens/media/media.css";

const TitleBadges = ({ film, size = "sm" }: { film: Film; size?: "sm" | "md" | undefined }) => (
  <div className="mx-badges">
    <AgeRating rating={film.rating} size={size === "sm" ? "md" : "lg"} />
    {film.quality.map((q) => (
      <Badge key={q} tone="outline" size={size}>
        {q}
      </Badge>
    ))}
  </div>
);
TitleBadges.displayName = "TitleBadges";

export { TitleBadges };
