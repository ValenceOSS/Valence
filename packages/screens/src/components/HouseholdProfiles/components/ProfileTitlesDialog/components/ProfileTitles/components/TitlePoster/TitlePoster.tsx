import { artworkUrl } from "@ValenceClient/library/artworkUrl";
import type { TitlePosterProps } from "@ValenceScreens/components/HouseholdProfiles/components/ProfileTitlesDialog/components/ProfileTitles/components/TitlePoster/TitlePoster.types";

/**
 * A film's or show's poster, small, beside its name in a list, or an empty card of the same shape
 * where it has none.
 *
 * @param mediaId - The film, or an episode standing for its show, or nothing where there is none.
 * @param isOfTitle - Whether the show's own poster is wanted rather than the episode's.
 */
const TitlePoster = ({ mediaId, isOfTitle }: TitlePosterProps) => (
  <span className="block aspect-[2/3] w-10 shrink-0 overflow-hidden rounded-md bg-wash">
    {mediaId === null ? null : (
      <img
        src={artworkUrl(mediaId, "poster", { isOfTitle, size: "small" })}
        alt=""
        loading="lazy"
        className="size-full object-cover"
      />
    )}
  </span>
);

TitlePoster.displayName = "TitlePoster";

export { TitlePoster };
