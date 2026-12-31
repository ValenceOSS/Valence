import { useQuery } from "@tanstack/react-query";
import { Card } from "@ValenceLabs/core/components/Card/Card";
import { Skeleton } from "@ValenceLabs/core/components/Skeleton/Skeleton";
import { artworkUrl } from "@ValenceClient/library/artworkUrl";
import { libraryQueries } from "@ValenceClient/query/libraryQueries";
import { usePlace } from "@ValenceScreens/navigation/usePlace";
import type { PluginMediaProps } from "@ValenceScreens/components/PluginSurface/components/PluginMedia/PluginMedia.types";

/**
 * A title from this library that a plugin pointed at, drawn as a labs Card with its poster, name
 * and year, opening its page when pressed. The plugin names only which title; what is shown is read
 * from the library here, so a plugin cannot dress one title up as another.
 *
 * @param mediaId - The title.
 */
const PluginMedia = ({ mediaId }: PluginMediaProps) => {
  const { go } = usePlace();
  const asked = useQuery(libraryQueries.detail(mediaId));

  if (asked.isPending) {
    return <Skeleton shape="card" className="aspect-[2/3] w-36" />;
  }

  const media = asked.data ?? null;

  if (media === null) {
    return null;
  }

  const title = media.metadata.seriesTitle ?? media.title;

  return (
    <Card
      look="plain"
      padding="none"
      label={title}
      className="w-36 gap-2 self-start"
      onPress={() => {
        go({ inspecting: media.id });
      }}
    >
      <img
        src={artworkUrl(media.id, "poster", { size: "small" })}
        alt=""
        loading="lazy"
        className="aspect-[2/3] w-full rounded-[calc(28px*var(--round))] bg-wash object-cover"
      />
      <span className="flex flex-col px-1">
        <span className="truncate text-sm font-medium text-text">{title}</span>
        {typeof media.year === "number" ? (
          <span className="text-xs text-muted">{media.year}</span>
        ) : null}
      </span>
    </Card>
  );
};

PluginMedia.displayName = "PluginMedia";

export { PluginMedia };
