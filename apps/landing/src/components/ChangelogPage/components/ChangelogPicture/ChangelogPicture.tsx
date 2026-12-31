import { useState } from "react";
import type { ChangelogPictureProps } from "@ValenceLanding/components/ChangelogPage/components/ChangelogPicture/ChangelogPicture.types";

/**
 * A picture of what changed, on a soft rounded surface without a frame, and left
 * out altogether where it cannot be read rather than leaving a broken frame behind.
 *
 * @param picture - Where it is and what it shows.
 * @param isEager - Whether it is the first thing on the page, and so worth fetching at once.
 */
const ChangelogPicture = ({ picture, isEager = false }: ChangelogPictureProps) => {
  const [isMissing, setIsMissing] = useState(false);

  if (isMissing) {
    return null;
  }

  return (
    <figure className="overflow-hidden rounded-xl bg-surface-raised">
      <img
        src={picture.src}
        alt={picture.alt}
        loading={isEager ? "eager" : "lazy"}
        className="block w-full"
        onError={() => {
          setIsMissing(true);
        }}
      />
    </figure>
  );
};

ChangelogPicture.displayName = "ChangelogPicture";

export { ChangelogPicture };
