import { useQuery } from "@tanstack/react-query";
import { Link } from "@ValenceLabs/core/components/Link/Link";
import { Spinner } from "@ValenceLabs/core/components/Spinner/Spinner";
import { musicQueries } from "@ValenceClient/query/musicQueries";
import { MUSIC_LANES } from "@ValenceScreens/music/musicLanes";
import type { ArtistStoryProps } from "@ValenceScreens/components/MusicPage/components/ArtistView/components/ArtistStory/ArtistStory.types";
import { t } from "@ValenceI18n/t";

/**
 * What an artist's page says about them beyond their songs: who they are, in full, from the
 * Wikipedia article they are linked to, with a spinner while it is being found.
 *
 * Nothing is drawn where nothing was found, so a page for an artist nobody has written about looks
 * as it always did.
 *
 * @param artistId - The artist.
 * @param name - What they are called.
 */
const ArtistStory = ({ artistId, name }: ArtistStoryProps) => {
  const story = useQuery(musicQueries.artistStory(artistId));

  if (story.isPending) {
    return (
      <div className={`flex justify-center py-6 ${MUSIC_LANES.tracks}`}>
        <Spinner label={t("common.aboutName", { name })} />
      </div>
    );
  }

  if (story.data === undefined || story.data.bio === null) {
    return null;
  }

  const { bio, sourceUrl } = story.data;

  return (
    <section
      aria-label={t("common.aboutName", { name })}
      className={`flex flex-col gap-3 ${MUSIC_LANES.tracks}`}
    >
      <h2 className="px-3 text-lg font-semibold tracking-tight text-text">{t("common.about")}</h2>
      <div className="flex max-w-3xl flex-col gap-2 px-3">
        <p className="whitespace-pre-line font-body text-[0.9375rem] leading-relaxed text-muted">
          {bio}
        </p>
        {sourceUrl === null ? null : (
          <Link href={sourceUrl} look="muted" className="w-fit font-body text-xs">
            {t("common.fromWikipedia")}
          </Link>
        )}
      </div>
    </section>
  );
};

ArtistStory.displayName = "ArtistStory";

export { ArtistStory };
