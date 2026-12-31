import { useState } from "react";
import { FramedPicture } from "@ValenceLabs/core/components/FramedPicture/FramedPicture";
import { posterForAFile } from "@ValenceClient/downloads/keepingFiles";
import { artworkUrl } from "@ValenceClient/library/artworkUrl";
import type { DownloadPosterProps } from "@ValenceScreens/components/DownloadList/components/DownloadPoster/DownloadPoster.types";

const POSTER_ASPECT = 2 / 3;

/**
 * The poster at the start of a download's row: the one kept beside the file on this device where
 * there is one, so it shows offline too, and otherwise the server's, the programme's own for an
 * episode. Where neither can be read, an empty frame of the same size keeps the rows in line.
 *
 * @param downloadId - The download.
 * @param mediaId - The film or episode it is of.
 * @param isEpisode - Whether it is an episode, shown with its programme's poster.
 * @param hasKeptPoster - Whether this device kept a poster beside the file.
 */
const DownloadPoster = ({ downloadId, mediaId, isEpisode, hasKeptPoster }: DownloadPosterProps) => {
  const [isMissing, setIsMissing] = useState(false);
  const src = hasKeptPoster
    ? posterForAFile(downloadId)
    : artworkUrl(mediaId, "poster", { isOfTitle: isEpisode, size: "small" });

  return (
    <span className="w-10 shrink-0 overflow-hidden rounded-[calc(20px*var(--round))] bg-wash">
      {isMissing ? (
        <span className="block aspect-[2/3]" />
      ) : (
        <FramedPicture
          src={src}
          frame={null}
          aspect={POSTER_ASPECT}
          onError={() => {
            setIsMissing(true);
          }}
        />
      )}
    </span>
  );
};

DownloadPoster.displayName = "DownloadPoster";

export { DownloadPoster };
