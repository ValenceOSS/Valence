import { artworkUrl } from "@ValenceClient/library/artworkUrl";
import { useState } from "react";
import { View } from "react-native";
import { ARemotePicture } from "@ValenceMobile/components/ARemotePicture/ARemotePicture";
import { Words } from "@ValenceMobile/components/Words/Words";
import { onThisServer } from "@ValenceMobile/platform/onThisServer";
import { useArtworkSize } from "@ValenceMobile/hooks/useArtworkSize";
import type { ATitleLogoProps } from "@ValenceMobile/components/ATitleLogo/ATitleLogo.types";

/**
 * A title's name as its own lettering, where it has some, and as words where it has none or the
 * lettering will not load.
 *
 * Drawn as wide as the lettering is for its height, so it sits against the left edge the way the
 * web draws it rather than centred in a box of its own. Until it has loaded and said how wide it
 * is, it takes the widest it may. The library's own lettering is asked for narrowed to the widest
 * it may be drawn, rather than whole.
 *
 * @param mediaId - Whose lettering to draw, or nothing where there is none.
 * @param uri - Where the lettering is, for something the library does not hold, in place of
 *   whose it is.
 * @param title - The name, for anybody who cannot see it and for when there is no lettering.
 * @param high - How tall to draw it.
 * @param widest - The widest it may be.
 * @param isOnArtwork - Whether it is drawn over a picture rather than the page.
 * @param isCentred - Whether the title, where it is written out for want of a logo, is centred, as
 *   on a title's page, rather than set from the left, as in the featured row.
 */
const ATitleLogo = ({
  mediaId,
  uri,
  title,
  high,
  widest,
  isOnArtwork = false,
  isCentred = true,
}: ATitleLogoProps) => {
  const [wide, setWide] = useState<number | null>(null);
  const [missing, setMissing] = useState<string | null>(null);
  const size = useArtworkSize(widest);
  const lettering =
    uri ??
    (mediaId === null || size === null
      ? null
      : onThisServer(artworkUrl(mediaId, "logo", size === "whole" ? {} : { size })));

  if ((uri ?? null) === null && mediaId !== null && size === null) {
    return <View style={{ height: high, width: widest }} />;
  }

  if (lettering === null || missing === lettering) {
    return (
      <Words
        size="title"
        lines={2}
        isCentred={isCentred}
        {...(isOnArtwork ? { tone: "onArtwork" } : {})}
      >
        {title}
      </Words>
    );
  }

  return (
    <ARemotePicture
      style={{ height: high, width: Math.min(wide ?? widest, widest) }}
      fit="contain"
      uri={lettering}
      label={title}
      onLoad={({ width, height }) => {
        if (height > 0) {
          setWide((width / height) * high);
        }
      }}
      onMissing={() => {
        setMissing(lettering);
      }}
    />
  );
};

ATitleLogo.displayName = "ATitleLogo";

export { ATitleLogo };
