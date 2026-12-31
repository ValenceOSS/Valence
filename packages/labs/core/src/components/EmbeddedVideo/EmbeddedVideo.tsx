import { cn } from "@ValenceLabs/core/functions/cn";
import type { EmbeddedVideoProps } from "@ValenceLabs/core/components/EmbeddedVideo/EmbeddedVideo.types";

/**
 * The one place an `<iframe>` is written: a picture Valence does not hold, played by somebody
 * else's player inside somebody else's page, such as a channel that is a web page. Sandboxed to
 * what a video player needs: it may run its own scripts and go full screen, and it may not reach
 * back into the page that framed it.
 *
 * @param label - What is playing, for anybody who cannot see it.
 * @param src - The address to frame.
 * @param className - Extra classes for the caller's own layout.
 */
const EmbeddedVideo = ({ label, src, className }: EmbeddedVideoProps) => (
  <iframe
    title={label}
    src={src}
    loading="lazy"
    referrerPolicy="strict-origin"
    sandbox="allow-scripts allow-same-origin allow-presentation"
    allow="accelerometer; encrypted-media; gyroscope; picture-in-picture; fullscreen"
    allowFullScreen
    className={cn("aspect-video w-full border-0 bg-void", className)}
  />
);
EmbeddedVideo.displayName = "EmbeddedVideo";

export { EmbeddedVideo };
