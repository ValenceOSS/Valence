import { useState } from "react";
import { cn } from "@ValenceLabs/core/functions/cn";
import type {
  BackdropLook,
  MusicBackdropProps,
} from "@ValenceScreens/components/MusicBackdrop/MusicBackdrop.types";

const LOOKS: Readonly<Record<BackdropLook, string>> = {
  sharp: "object-[center_25%]",
  behind: "object-[center_25%] scale-105 blur-[3px] brightness-[0.45] saturate-[0.85]",
  melted: "scale-125 blur-3xl brightness-50",
};

/**
 * The picture across the head of something to listen to: seen as it is where it is the subject's own
 * photograph, dimmed and softened where it stands behind something else, such as an artist behind
 * their album's cover, and melted into a dim colour where it is a square cover too small to fill
 * the width, so a pale one does not take the words laid over it. A picture that will not load
 * simply is not there.
 *
 * @param src - Where the picture is, or nothing where there is none.
 * @param look - Whether it is seen as it is, stands behind, or is melted into colour.
 */
const MusicBackdrop = ({ src, look = "melted" }: MusicBackdropProps) => {
  const [hasFailed, setHasFailed] = useState<string | null>(null);

  if (src === null || hasFailed === src) {
    return null;
  }

  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
      <img
        src={src}
        alt=""
        draggable={false}
        className={cn("size-full object-cover", LOOKS[look])}
        onError={() => {
          setHasFailed(src);
        }}
      />
    </div>
  );
};

MusicBackdrop.displayName = "MusicBackdrop";

export { MusicBackdrop };
